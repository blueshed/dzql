/**
 * Doc-type registry — single source of truth for how doc names are dispatched.
 *
 * Each doc type owns a prefix and the four lifecycle operations:
 *   - parse   — does this name belong to me? return ctx or null.
 *   - open    — load the doc at its current version.
 *   - apply   — apply delta ops and return the new version.
 *   - openAt  — optional snapshot-at-timestamp read.
 *
 * A document defined by `defineDoc` is made by `docTypeFromDef(def, pool)`; a
 * hand-written one exports its own `DocType`. Each is given
 * to a listener (`createDocListener(ws, pool, { types })`), which asks its own
 * types for every WS message -- no other place in the codebase interprets
 * doc-name prefixes.
 */
import type { Pool } from "./pool";
import type { DocDef } from "./schema";
import { splitPath, type DeltaOp } from "@blueshed/delta/core";
import { authless, ownerless, type DeltaAuth } from "@blueshed/delta/auth";
import { assertOnePrefix } from "@blueshed/delta/backend";
import { openAtFunction, openFunction } from "../compile/opens";
import { ownsFunction } from "../compile/owns";

/** What a path's owns asks on: the pool, or the connection a transaction holds (a walk's). */
type Queryable = { query(sql: string, params: unknown[]): Promise<{ rows: any[] }> };

/** Who is writing, for the ledger: the identity as the ledger has it, and the cursor undo walks. */
export type Writer = { who: string | null; cursor: string | null; undoable?: boolean; undoes?: number | null };

// ---------------------------------------------------------------------------
// DocType — the unified handler contract
// ---------------------------------------------------------------------------

/**
 * A document the listener answers for. `docTypeFromDef` makes one from a
 * `defineDoc`, which the database knows (compiled into its SQL by `generateSql`), so a write through
 * any document is told to it wherever it holds a row the write changed.
 * One written by hand is the app's own: the database cannot know what its
 * `open` reads, so it is told only its own writes -- those its `apply` logs
 * with `_delta_bump_and_notify(docName, ops)`. To hear other writes, make it
 * from a `defineDoc` (`docTypeFromDef`), or watch the collections with a
 * custom document (`defineCustomDoc`).
 */
export interface DocType<C = any, I = unknown> {
  /** Unique prefix this type owns (e.g. "venue:", "venue-at:"). */
  prefix: string;

  /** Parse the doc name into a context object, or null if it doesn't match. */
  parse(docName: string): C | null;

  /** Open the doc at its current version. `identity` is the authenticated
   *  identity produced by the `DeltaAuth` gate (undefined if auth disabled). */
  open(
    ctx: C,
    docName: string,
    msg?: any,
    identity?: I,
  ): Promise<{ result: any; version: number } | null>;

  /** Apply delta ops. Returns new version; ops may be omitted since broadcast
   *  happens via LISTEN/NOTIFY, but returning them keeps the contract honest.
   *  Given `by` (the listener keeps a ledger), the write is recorded with its
   *  inverse in the same transaction -- the framework's docs do; a custom type
   *  that ignores `by` is simply not on the ledger. */
  apply(
    ctx: C,
    docName: string,
    ops: DeltaOp[],
    identity?: I,
    by?: Writer,
    /** The columns the listener's schema declares, by collection (JSON), for `callAs`: a write by them (`_delta_cols`). */
    declared?: string,
  ): Promise<{ version: number; ops?: any[]; inverse?: any[]; entry?: number | null }>;

  /** Optional: snapshot read at a historical timestamp. Not every doc type
   *  supports this (e.g. venue-at: already embeds the timestamp in its name). */
  openAt?(
    ctx: C,
    docName: string,
    at: string,
    identity?: I,
  ): Promise<any | null>;

  /**
   * With an `auth` module: may `identity` open `docName`, write through it and
   * hear what is written to it? A document's name is its broadcast channel --
   * whoever has it open hears every write made through it, whatever RLS lets
   * them read -- so this is the check that keeps one identity's writes off
   * another's socket. The listener asks it before open, delta, open_at,
   * history, and an undo or redo of an entry written through the document;
   * false answers 404. It asks it again before it tells a socket of a change,
   * once per identity per change, and lets go of a socket it refuses -- so keep
   * it cheap (a name check, or a membership the app caches). With auth, a type needs it or `shared: true`:
   * `createDocListener` and its `register` refuse one with neither.
   */
  owns?(identity: I, docName: string, db?: Queryable): boolean | Promise<boolean>;

  /**
   * With an `auth` module: every identity that passes the gate may open every
   * document of this prefix and hear every write to it -- the author's word
   * for a type with no `owns`.
   */
  shared?: boolean;

  /**
   * The definition a framework document was made from (`docTypeFromDef`): its
   * writer is answered only what it holds -- a write's, a walk's and its
   * history's ops and inverse (`showAnswer`).
   */
  def?: DocDef;
}

/**
 * A write's, a walk's or a history entry's ops and inverse as the document
 * `doc` (of `def`) shows them: ops of the collections it holds alone -- a
 * removal's cascade into one it does not include is left out -- and, where it
 * names its columns, those (`_delta_show_ops`, 001c; asked only then, which
 * framework SQL older than it cannot have). The ledger keeps them whole.
 */
export async function showAnswer<R extends { ops?: unknown; inverse?: unknown }>(q: Pick<Pool, "query">, doc: string, r: R, def: DocDef | undefined): Promise<R> {
  if (!r || !def) return r;
  const held = (ops: unknown) => Array.isArray(ops) ? ops.filter((op) => { const coll = splitPath(op.path)[0]!; return coll === def.root || def.include.includes(coll); }) : ops;
  const out = { ...r, ...(r.ops ? { ops: held(r.ops) } : {}), ...(r.inverse ? { inverse: held(r.inverse) } : {}) };
  if (!def.columns) return out;
  const { rows } = await q.query("SELECT _delta_show_ops($1, $2::jsonb) AS ops, _delta_show_ops($1, $3::jsonb) AS inverse", [doc, JSON.stringify(out.ops ?? null), JSON.stringify(out.inverse ?? null)]);
  return { ...out, ...(out.ops ? { ops: rows[0].ops } : {}), ...(out.inverse ? { inverse: rows[0].inverse } : {}) };
}

// ---------------------------------------------------------------------------
// A listener's types -- the longest prefix answers a name
// ---------------------------------------------------------------------------

/**
 * A listener's document types (`createDocListener`'s `types`), each server its
 * own. With `auth`, each says who owns it (`owns`, or `shared: true`); no two
 * have one prefix, nor one of `taken` (the listener's custom documents, todo
 * #76). `register` adds one later, replacing the type of its prefix: a module
 * run again (`bun --hot`) registers the latest code.
 */
export function docTypes(initial: DocType[], taken: string[], auth: boolean) {
  const types: DocType[] = [];
  assertOnePrefix([...initial.map((t) => t.prefix), ...taken]);
  function register(t: DocType): void {
    if (auth && !t.owns && !t.shared) throw ownerless(t.prefix, "createDocListener types");
    assertOnePrefix([t.prefix], (p) => taken.includes(p));
    const earlier = types.findIndex((e) => e.prefix === t.prefix);
    if (earlier >= 0) types.splice(earlier, 1);
    types.push(t);
    types.sort((a, b) => b.prefix.length - a.prefix.length);
  }
  initial.forEach(register);
  return {
    register,
    resolve(docName: string): { type: DocType; ctx: any } | null {
      for (const type of types) {
        const ctx = type.parse(docName);
        if (ctx !== null) return { type, ctx };
      }
      return null;
    },
  };
}

/**
 * The server itself, as the identity a listener hands its documents (`createDocListener`'s
 * `owner`, `openStore`'s `owner`): no person, every document its own, read and written as the
 * tables' owner -- `dzql.definer` raised for the call, past the policies the paths make, and no
 * `app.user_id`, so a write keeps every reach (`_delta_keeps_reach`). Never on a socket.
 */
export const OWNER: unique symbol = Symbol("dzql: the server itself");

/**
 * `SELECT fn(args) AS result` on `db`, as `identity` when the auth module
 * says how to name it (`asSqlArg`): `fn_as(user, args)`, which sets
 * `app.user_id` and calls `fn` in one round-trip (001f). As `OWNER`, `fn`
 * itself with `dzql.definer` raised for the call's transaction.
 */
export async function callAs<I>(db: { query(sql: string, params: unknown[]): Promise<{ rows: any[] }> }, fn: string, args: unknown[], auth?: DeltaAuth<I>, identity?: I | typeof OWNER, declared?: string): Promise<any> {
  const owner = identity === OWNER;
  const as = !owner && auth?.asSqlArg && identity !== undefined ? [String(auth.asSqlArg(identity as I))] : [];
  const all = [...as, ...args];
  const call = `${as.length ? `${fn}_as` : fn}(${all.map((_, i) => `$${i + 1}`).join(", ")})`;
  // set first, then the call, in its one statement's transaction: the columns this process
  // declares (`_delta_cols`, 001b), and as the owner, `dzql.definer`
  const set = [...(declared !== undefined ? [`set_config('delta.declared', $${all.length + 1}, true)`] : []), ...(owner ? ["set_config('dzql.definer', 'on', true)"] : [])];
  if (!set.length) return (await db.query(`SELECT ${call} AS result`, all)).rows[0]?.result;
  const { rows } = await db.query(`WITH d AS MATERIALIZED (SELECT ${set.join(", ")}) SELECT ${call} AS result FROM d`, declared !== undefined ? [...all, declared] : all);
  return rows[0]?.result;
}

// ---------------------------------------------------------------------------
// docTypeFromDef — lift a generic DocDef into a DocType
// ---------------------------------------------------------------------------

/**
 * A DocType for a document `defineDoc` defines: one per definition, so each
 * prefix answers for itself.
 *
 * When `opts.auth` is provided with `asSqlArg`, the hot path calls the
 * `delta_*_as(user_id, ...)` stored-function variants (see
 * `src/sql/001f-delta-as.sql`). Each op is ONE round-trip — the wrapper
 * runs `set_config('app.user_id', ..., true)` server-side inside the
 * SELECT's implicit transaction, then calls the base function. Compare
 * to the four RTTs `withAppAuth` takes (BEGIN / set_config / call / COMMIT).
 *
 * When auth is omitted, queries run on the bare pool with the base
 * `delta_*` functions.
 *
 * With `auth`, pass `owns(identity, docName)` -- who may open a document of
 * this prefix -- or `shared: true`; without either it throws. A document's
 * name is the channel its writes are broadcast on, so RLS alone does not keep
 * one identity's writes off another identity's socket.
 */
export function docTypeFromDef<I = unknown>(
  def: DocDef,
  pool: Pool,
  opts?: {
    auth?: DeltaAuth<I>;
    /** Who may open a document of this prefix (see `DocType.owns`). Required with `auth`, unless `shared`. */
    owns?: (identity: I, docName: string) => boolean | Promise<boolean>;
    /** Every identity that passes the gate may open every document of this prefix and hear every write to it. */
    shared?: boolean;
  },
): DocType<{}, I> {
  const auth = opts?.auth;
  // Default-deny: RLS filters what `open` reads, not what the document's
  // channel carries, so a name several identities may open would hand each of
  // them every row written through it. Say who owns it, or that it is shared.
  // A path in its definition says it (compiled, `dzql_owns__<slug>`)
  const path = def.owns !== undefined;
  if (auth && !path && !opts?.owns && !opts?.shared) throw ownerless(def.prefix, "docTypeFromDef");
  // owns or shared with no auth module would guard nothing: the listener asks them only with one
  if (!auth && (path || opts?.owns || opts?.shared)) throw authless(def.prefix, "docTypeFromDef");
  const owns = path
    ? async (identity: I, docName: string, db: Queryable = pool) => {
        const person = auth!.asSqlArg ? auth!.asSqlArg(identity) : (identity as any)?.id;
        return person != null && (await db.query(`SELECT ${ownsFunction(def.prefix)}($1, $2) AS ok`, [docName, person])).rows[0]?.ok === true;
      }
    : opts?.owns;

  // its reads, compiled for it by generateSql: a document generateSql did not compile has none, and
  // reading it fails on the missing function, by name (nothing registered by hand is read)
  const reads = { open: openFunction(def.prefix), openAt: openAtFunction(def.prefix) };

  return {
    prefix: def.prefix,
    ...(owns ? { owns } : {}),
    ...(opts?.shared ? { shared: true } : {}),
    def,

    parse(docName) {
      return docName.startsWith(def.prefix) ? {} : null;
    },

    async open(_ctx, docName, _msg, identity) {
      const doc = await callAs(pool, reads.open, [docName], auth, identity);
      if (!doc) return null;
      const version = doc._version ?? 0;
      delete doc._version;
      // Forward the version to the client as `_v` so it can detect a missed
      // broadcast (gap) and re-open to resync. The client strips `_v` before
      // it reaches `doc.data`. Number() keeps it consistent with the broadcast
      // `v` (which pg yields as a string from a BIGINT column).
      doc._v = Number(version);
      return { result: doc, version };
    },

    async apply(_ctx, docName, ops, identity, by, declared) {
      // on the ledger: delta_apply with its entry, in one transaction (001g)
      const result = by
        ? await callAs(pool, "delta_apply_logged", [docName, JSON.stringify(ops), by.who, by.cursor, by.undoable !== false, by.undoes ?? null], auth, identity, declared)
        : await callAs(pool, "delta_apply", [docName, JSON.stringify(ops)], auth, identity, declared);
      if (!result) throw new Error(`delta_apply returned no result for ${docName}`);
      return showAnswer(pool, docName, result, def);   // its writer is answered only what it holds
    },

    async openAt(_ctx, docName, at, identity) {
      return (await callAs(pool, reads.openAt, [docName, at], auth, identity)) ?? null;
    },
  };
}
