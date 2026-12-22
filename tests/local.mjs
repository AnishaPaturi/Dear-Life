import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import pg from "pg";
import { randomUUID as id, createHmac, createHash } from "node:crypto";
import { handler } from "../supabase/functions/booklynn/handler.ts";
export { id };
export async function local() {
  const dir = mkdtempSync(join(tmpdir(), "dl-integration-")),
    password = id(),
    port = 49152 + Math.floor(Math.random() * 10000);
  const run = (exe, ...args) =>
    execFileSync(join(process.env.PGBIN || "", exe), args, {
      stdio: "inherit",
    });
  const cluster = join(dir, "db");
  writeFileSync(join(dir, "pw"), password, { mode: 0o600 });
  run(
    "initdb",
    "-D",
    cluster,
    "-U",
    "postgres",
    "--auth=scram-sha-256",
    "--pwfile=" + join(dir, "pw"),
    "-E",
    "UTF8",
    "--locale=C",
  );
  run(
    "pg_ctl",
    "-D",
    cluster,
    "-l",
    join(dir, "log"),
    "-o",
    "-h 127.0.0.1 -p " + port,
    "-w",
    "start",
  );
  const pool = new pg.Pool({
    host: "127.0.0.1",
    port,
    database: "postgres",
    user: "postgres",
    password,
  });
  const sql = (q, ...args) => pool.query(q, args);
  async function close() {
    await pool.end();
    run("pg_ctl", "-D", cluster, "-m", "fast", "-w", "stop");
    rmSync(dir, { recursive: true });
  }
  const user = id(),
    other = id(),
    account = id(),
    secret = id();
  try {
    await sql(
      "create role anon; create role authenticated; create role service_role; create schema auth; create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql as $$select null::uuid$$;",
    );
    await sql("insert into auth.users values($1),($2)", user, other);
    for (const path of [
      "supabase/journal.sql",
      "supabase/migrations/202612210001_booklynn.sql",
    ])
      await sql(readFileSync(path, "utf8"));
  } catch (e) {
    await close();
    throw e;
  }
  const handle = handler({
    origins: ["http://localhost:3111"],
    secrets: { test: secret },
    user: async (t) =>
      t === "Bearer owner" ? user : t === "Bearer other" ? other : "",
    rpc: async (op, p) => {
      try {
        return (await sql("select public.dl_books_api($1,$2) res", op, p))
          .rows[0].res;
      } catch (e) {
        console.error(e.message, e.where);
        throw e;
      }
    },
  });
  async function call(
    op,
    data = {},
    auth = "owner",
    nonce = id(),
    ts = Math.floor(Date.now() / 1000),
  ) {
    const body = JSON.stringify(data),
      path = "/functions/v1/booklynn/v1/" + op;
    const headers = { "Content-Type": "application/json" };
    if (auth === "rail" || auth === "bad") {
      const content = [
        "POST",
        path,
        ts,
        nonce,
        createHash("sha256").update(body).digest("hex"),
      ].join("\n");
      Object.assign(headers, {
        "x-bl-timestamp": String(ts),
        "x-bl-key": "test",
        "x-bl-nonce": nonce,
        "x-bl-signature": createHmac("sha256", auth === "bad" ? id() : secret)
          .update(content)
          .digest("hex"),
      });
    } else headers.authorization = "Bearer " + auth;
    const response = await handle(
      new Request("http://localhost" + path, { method: "POST", headers, body }),
    );
    return await response.json();
  }
  return { sql, user, other, account, handle, call, close };
}
