/**
 * One pointer grammar, two parsers: `splitPath` (src/core.ts, which
 * applyOps and dom-ops use) and `_delta_split_path` (001a, which delta_apply
 * uses) are run against the same vectors, so they cannot drift apart again.
 * Round 1 found the plpgsql one unescaped nothing, took slashless paths and
 * collapsed `//x`. The vectors are the package's (`@blueshed/delta/testing`),
 * for another parser (eta's) to run.
 */
import { describe, test, expect, beforeAll, afterAll, beforeEach } from "bun:test";
import type { Pool } from "@blueshed/delta/postgres";
import { splitPath, joinPath } from "@blueshed/delta/core";
import { createDocListener, docTypeFromDef, defineDoc } from "../../src/postgres";
import { createWs } from "@blueshed/delta/server";
import { setLogLevel } from "@blueshed/delta/logger";
import { newPool, applyFramework, applyItemsFixture, resetState } from "./setup";
import { mockClient, sendAndAwait, pointerVectors } from "@blueshed/delta/testing";

setLogLevel("silent");

let pool: Pool;

beforeAll(async () => {
  pool = await newPool();
  await applyFramework(pool);
  await applyItemsFixture(pool);
});

afterAll(async () => {
  await pool.end();
});

const plpgsql = async (path: string): Promise<string[] | null> => {
  try {
    return (await pool.query("SELECT _delta_split_path($1) AS parts", [path])).rows[0].parts;
  } catch (err: any) {
    expect(err.code).toBe("22023");
    return null;
  }
};
const core = (path: string): string[] | null => {
  try { return splitPath(path); } catch { return null; }
};

describe("one pointer grammar", () => {
  for (const { pointer: path, segments } of pointerVectors) {
    test(`${JSON.stringify(path)} → ${JSON.stringify(segments)} in core and in plpgsql`, async () => {
      expect(core(path)).toEqual(segments);
      expect(await plpgsql(path)).toEqual(segments);
    });
  }

  test("_delta_build_path escapes as joinPath does", async () => {
    const { rows } = await pool.query("SELECT _delta_build_path('a/b', 'c~d') AS p, _delta_build_path('x~y') AS q");
    expect(rows[0].p).toBe(joinPath("a/b", "c~d"));
    expect(rows[0].q).toBe(joinPath("x~y"));
  });
});

describe("delta_apply on the wire", () => {
  let ws: ReturnType<typeof createWs>;
  let listener: Awaited<ReturnType<typeof createDocListener>>;

  beforeEach(async () => {
    await resetState(pool);
    ws = createWs();
    ws.setServer({ publish() {} });
    listener = await createDocListener(ws, pool, { types: [docTypeFromDef(defineDoc("items:", { root: "items", include: [] }), pool)] });
  });

  const delta = async (ops: any[]) => {
    const c = mockClient();
    await sendAndAwait(ws, c, { action: "open", doc: "items:" });   // a connection writes only what it has opened
    const r = await sendAndAwait(ws, c, { action: "delta", doc: "items:", ops });
    await listener.destroy();
    return r;
  };

  test("a path without a leading slash is a 400 that says so", async () => {
    const r = await delta([{ op: "remove", path: "items" }]);
    expect(r.error.code).toBe(400);
    expect(r.error.message).toContain('Invalid JSON Pointer "items"');
  });

  test("a row id that is not a number is a 400 that says to add to /coll/-", async () => {
    const r = await delta([{ op: "add", path: "/items/6f1c-uuid", value: { name: "x" } }]);
    expect(r.error.code).toBe(400);
    expect(r.error.message).toContain("add to /items/- and read the id from the echo");
  });

  test("//items is not /items: the empty first segment names no collection, in SQLite's words", async () => {
    const r = await delta([{ op: "add", path: "//items/-", value: { name: "x" } }]);
    expect(r.error).toEqual({ code: 400, message: "//items/-: Empty path" });
    expect(Number((await pool.query("SELECT count(*) AS n FROM items")).rows[0].n)).toBe(0);
  });
});
