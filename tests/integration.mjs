import { local, id } from "./local.mjs";
import assert from "node:assert/strict";
import { project, totals, contribution, day } from "../lib/book-activity.ts";
const { sql, user, account, call, close } = await local();
try {
  const snapshot = () => call("snapshot", { zone: "UTC" });
  const rail = (op, data) => call(op, data, "rail");
  const s = await snapshot();
  assert.equal(s.zone, "UTC");
  assert.equal(s.link, null);
  const prefs = {
    planner: true,
    widget: true,
    journal: false,
    mappings: [
      { metric: "reading", target: 30, name: "Read", slot: "", period: "day" },
    ],
  };
  await call("settings", {
    zone: "UTC",
    history: 0,
    permissions: s.permissions,
    prefs,
  });
  assert.equal(
    (await call("snapshot", { zone: "UTC" }, "invalid")).error,
    "unauthorized",
  );
  assert.equal(
    (await rail("pair", { account, code: "abc" })).error,
    "invalid_code",
  );
  const first = await call("code");
  await sql("update dl_books.settings set expires=now()-interval '1 second'");
  assert.equal(
    (await rail("pair", { account, code: first.code })).error,
    "invalid_code",
  );
  const { code } = await call("code");
  const links = await Promise.all(
    [1, 2].map(() => rail("pair", { account, code })),
  );
  assert.equal(links.filter((x) => x.connectionId).length, 1);
  const link = {
    connectionId: links.find((x) => x.connectionId).connectionId,
    account,
  };
  const nonce = id();
  assert.equal((await call("status", link, "bad")).error, "invalid_signature");
  assert.equal(
    (await call("status", link, "rail", id(), 0)).error,
    "invalid_signature",
  );
  assert.equal(
    (await call("status", link, "rail", nonce)).connectionId,
    link.connectionId,
  );
  assert.equal((await call("status", link, "rail", nonce)).error, "replay");
  assert.equal(
    (await rail("status", { ...link, account: id() })).error,
    "revoked",
  );
  await sql(
    "insert into public.journal_records values($1,'manual','true')",
    user,
  );
  const date = "2025-03-09",
    bookId = id();
  const session = {
    ...link,
    version: 1,
    source: "booklynn",
    eventId: id(),
    recordId: id(),
    revision: 1,
    type: "reading.session.completed",
    occurredAt: date + "T07:00:00Z",
    createdAt: date + "T07:40:00Z",
    payload: {
      bookId,
      title: "Local test",
      activeSeconds: 2100,
      end: date + "T07:35:00Z",
      pages: 30,
    },
  };
  const listen = {
    ...session,
    eventId: id(),
    recordId: id(),
    type: "listening.session.completed",
    payload: { bookId, activeSeconds: 1200, end: date + "T07:20:00Z" },
  };
  const send = async (...events) => (await rail("events", { events })).results;
  const rows = async () => project((await snapshot()).records, "UTC");
  assert.deepEqual(
    (await send(session, listen, { ...session, version: 2 })).map(
      (x) => x.status,
    ),
    [200, 200, 422],
  );
  assert.equal((await send(session, listen))[0].state, "duplicate");
  assert.equal(
    (await send({ ...session, revision: 2 }))[0].error,
    "id_conflict",
  );
  assert.equal(
    (await call("snapshot", { zone: "UTC" }, "other")).records.length,
    0,
  );
  const t = totals(await rows(), date, date);
  assert.deepEqual(
    [t.reading, t.listening, t.total, t.pages],
    [35, 20, 55, 30],
  );
  assert.ok(contribution(await rows(), date, prefs.mappings[0]) >= 30);
  const correction = {
    ...session,
    type: "reading.session.corrected",
    revision: 2,
    eventId: id(),
    payload: { ...session.payload, activeSeconds: 1200 },
  };
  await sql(
    "create function break_write() returns trigger language plpgsql as $$begin raise exception 'test';end$$;create trigger fail before update on dl_books.records for each row execute function break_write()",
  );
  assert.equal((await send(correction))[0].error, "write_failed");
  assert.equal(totals(await rows(), date, date).reading, 35);
  await sql("drop trigger fail on dl_books.records");
  assert.equal((await send(correction))[0].state, "processed");
  assert.equal((await send({ ...session, eventId: id() }))[0].state, "stale");
  assert.equal(contribution(await rows(), date, prefs.mappings[0]), 20);
  const night = {
    ...session,
    eventId: id(),
    recordId: id(),
    occurredAt: date + "T23:50:00Z",
    createdAt: "2025-03-10T00:10:00Z",
    payload: { bookId, activeSeconds: 600, end: "2025-03-10T00:10:00Z" },
  };
  await send(night);
  assert.equal(totals(await rows(), "2025-03-10", "2025-03-10").reading, 5);
  assert.equal(day(Date.parse(night.occurredAt), "Asia/Kolkata"), "2025-03-10");
  assert.equal(
    (
      await send({
        ...session,
        type: "note.upserted",
        eventId: id(),
        payload: { bookId, text: "private" },
      })
    )[0].error,
    "permission_denied",
  );
  assert.equal(
    (
      await send({
        ...session,
        eventId: id(),
        payload: { ...session.payload, path: "file:///x" },
      })
    )[0].status,
    400,
  );
  await send({
    ...session,
    eventId: id(),
    revision: 3,
    type: "reading.session.deleted",
    payload: {},
  });
  assert.equal(totals(await rows(), date, date).reading, 5);
  await call("disconnect", { delete: false });
  assert.equal((await send(listen))[0].error, "revoked");
  assert.equal((await rows()).length, 3);
  const again = await rail("pair", {
    account,
    code: (await call("code")).code,
  });
  assert.ok(again.connectionId !== link.connectionId);
  assert.equal(
    (await send({ ...listen, connectionId: again.connectionId }))[0].state,
    "stale",
  );
  await call("disconnect", { delete: true });
  assert.equal((await rows()).length, 0);
  assert.equal(
    (await sql("select * from journal_records where record_key='manual'"))
      .rowCount,
    1,
  );
  assert.equal(
    (
      await sql(
        "select has_function_privilege('authenticated','public.dl_books_api(text,jsonb)','execute') ok",
      )
    ).rows[0].ok,
    false,
  );
  const cfg = { zone: "UTC", history: 1, prefs, permissions: s.permissions };
  await call("settings", cfg);
  const current = await rail("pair", {
    account,
    code: (await call("code")).code,
  });
  const conn = { account, connectionId: current.connectionId };
  const replay = { ...session, ...conn, eventId: id() };
  assert.equal((await send(replay))[0].error, "outside_history");
  await call("sync");
  const requestId = (await rail("status", conn)).requestId;
  assert.notEqual(requestId, current.requestId);
  assert.equal(
    (
      await rail("report", {
        ...conn,
        requestId: current.requestId,
        pending: 0,
        exported: 0,
        finished: true,
      })
    ).error,
    "obsolete_request",
  );
  assert.deepEqual(
    await rail("report", {
      ...conn,
      requestId,
      pending: 0,
      exported: 0,
      finished: true,
    }),
    {},
  );
  assert.equal((await snapshot()).link.finished, true);
  assert.deepEqual(
    await call("settings", {
      ...cfg,
      history: 0,
      permissions: [...s.permissions, "notes", "reviews"],
    }),
    {},
  );
  const note = {
    ...replay,
    eventId: id(),
    type: "note.upserted",
    payload: { bookId, text: "Explicit consent" },
  };
  assert.equal((await send(note))[0].state, "processed");
  const illustrated = {
    ...note,
    eventId: id(),
    recordId: id(),
    type: "illustratedReview.upserted",
  };
  assert.equal((await send(illustrated))[0].state, "processed");
  const removal = {
    ...illustrated,
    eventId: id(),
    type: "illustratedReview.deleted",
    revision: 2,
    payload: {},
  };
  assert.equal(
    (await send({ ...removal, payload: illustrated.payload }))[0].status,
    400,
  );
  assert.equal((await send(removal))[0].state, "processed");
  assert.equal((await send(removal))[0].state, "duplicate");
  assert.equal(
    (await send({ ...illustrated, eventId: id() }))[0].state,
    "stale",
  );
  assert.equal((await snapshot()).records.length, 1);
  await call("hide", { account, recordId: note.recordId, kind: "note" });
  await send({ ...note, eventId: id(), revision: 2 });
  assert.equal((await snapshot()).records.length, 0);
  assert.deepEqual(await call("settings", { ...cfg, history: 0 }), {});
  assert.equal(
    (await send({ ...note, eventId: id(), revision: 3 }))[0].error,
    "permission_denied",
  );
  const completion = {
    ...replay,
    eventId: id(),
    recordId: bookId,
    type: "book.completed",
    payload: { bookId, completed: true },
  };
  await send(completion);
  assert.equal(totals(await rows(), date, date).books, 1);
  await send({
    ...completion,
    eventId: id(),
    revision: 2,
    payload: { bookId, completed: false },
  });
  assert.equal(totals(await rows(), date, date).books, 0);
  assert.equal(
    (await call("settings", { ...cfg, permissions: ["bogus"] })).error,
    "invalid_payload",
  );
  const dst = project(
    [
      {
        account,
        rid: id(),
        kind: "reading",
        occurred: "2025-03-09T04:30:00Z",
        data: {
          final: true,
          end: "2025-03-09T07:30:00Z",
          activeSeconds: 5400,
          pages: 19,
        },
      },
    ],
    "America/New_York",
  );
  assert.deepEqual(
    dst.map((x) => x.seconds),
    [4500, 900],
  );
  assert.equal(
    dst.reduce((n, x) => n + x.pages, 0),
    19,
  );
  await rail("revoke", conn);
  assert.equal((await rail("status", conn)).error, "revoked");
  for (let i = 0; i < 5; i++) assert.ok((await call("code", {}, "other")).code);
  assert.equal((await call("code", {}, "other")).error, "rate_limit");
  console.log("Integration checks passed");
} finally {
  await close();
}
