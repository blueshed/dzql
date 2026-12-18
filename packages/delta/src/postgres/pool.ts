import { SQL } from "bun";
import { EventEmitter } from "node:events";

export interface PoolConfig {
  connectionString?: string;
  max?: number;
  ssl?: Bun.SQL.PostgresOrMySQLOptions["ssl"];
  application_name?: string;
  statement_timeout?: number;
  options?: string;
}

type Result = { rows: any[]; rowCount: number };

async function run(db: SQL, text: string, params?: unknown[]): Promise<Result> {
  try {
    // Framework migrations contain multiple statements. Use the simple protocol
    // only for parameter-free SQL. Keep all application values bound.
    const result = params?.length
      ? await db.unsafe(text, params.map(v => v && typeof v === "object" && !Array.isArray(v)
          && !(v instanceof Date) && !ArrayBuffer.isView(v) ? JSON.stringify(v) : v))
      : await db.unsafe(text).simple();
    const rows = Array.isArray(result[0]) ? result.at(-1) : result;
    return { rows: Array.from(rows ?? []), rowCount: rows?.count ?? 0 };
  } catch (error) {
    // Delta maps SQLSTATE to document refusals. Bun exposes it as errno.
    if (error instanceof SQL.PostgresError) {
      Object.assign(error, { code: error.errno });
    }
    throw error;
  }
}

export class PoolClient extends EventEmitter {
  private subscriptions: SQL.ListenSubscription[] = [];
  private released = false;
  constructor(private db: Bun.ReservedSQL, private notifications: SQL, private dedicated?: SQL) {
    super();
  }

  async query(text: string, params?: unknown[]): Promise<Result> {
    if (this.released) throw new Error("Released Postgres session");
    const listen = /^LISTEN\s+(?:"((?:[^"]|"")+)"|(\w+));?$/i.exec(text.trim());
    if (listen) {
      const channel = listen[1]?.replaceAll('""', '"') ?? listen[2]!;
      let initial = true;
      this.subscriptions.push(await this.notifications.listen(channel,
        payload => this.emit("notification", { channel, payload }),
        () => {
          if (!initial) this.emit("resubscribe");
          initial = false;
        }));
    } else if (/^UNLISTEN\s+\*;?$/i.test(text.trim())) {
      await this.unsubscribe();
    } else return run(this.db, text, params);
    return { rows: [], rowCount: 0 };
  }

  private async unsubscribe() {
    await Promise.all(this.subscriptions.splice(0).map(s => s.unlisten()));
  }

  release(error?: Error | boolean) {
    if (this.released) return;
    this.released = true;
    void this.unsubscribe().catch(() => {});
    if (error) void this.db.close({ timeout: 0 });
    else this.db.release();
    if (this.dedicated) void this.dedicated.close({ timeout: 0 });
  }
}

/** Bun owns pooling and notification delivery. A document holder needs its
 * own session lifecycle because its advisory lock ends with that session. */
export class Pool extends EventEmitter {
  private db: SQL;
  private notifications: SQL;
  private closing = false;
  constructor(readonly options: PoolConfig = {}) {
    super();
    this.db = this.open(err => { if (!this.closing && err && this.listenerCount("error")) this.emit("error", err); });
    // Bun calls onclose even when the last subscription is removed. Keep
    // that lifecycle separate from the holder lock and ordinary pooled queries.
    this.notifications = this.open(() => {}, 1);
  }

  private open(onclose: (err: Error | null) => void, max = this.options.max ?? 10) {
    const { connectionString, ssl, options, application_name, statement_timeout } = this.options;
    return new SQL({
      url: connectionString ?? process.env.DATABASE_URL,
      // Delta binds JSON as text. Prepared JSONB parameters would encode it twice.
      prepare: false,
      adapter: "postgres", max, ssl, onclose, idleTimeout: 0, maxLifetime: 0,
      connection: {
        ...(options && { options }),
        ...(application_name && { application_name }),
        ...(statement_timeout !== undefined && { statement_timeout: String(statement_timeout) }),
      },
    });
  }

  query<T = any>(text: string, params?: unknown[]): Promise<{rows: T[]; rowCount: number}> { return run(this.db, text, params); }
  async connect(): Promise<PoolClient> {
    return new PoolClient(await this.db.reserve(), this.notifications);
  }
  async connectListener(): Promise<PoolClient> {
    let client: PoolClient | undefined;
    const db = this.open(err => {
      if (err && client?.listenerCount("error")) client.emit("error", err);
    }, 1);
    try {
      client = new PoolClient(await db.reserve(), this.notifications, db);
      return client;
    } catch (error) {
      await db.close({ timeout: 0 });
      throw error;
    }
  }
  async end() {
    this.closing = true;
    await Promise.all([this.notifications.close(), this.db.close()]);
  }
}
