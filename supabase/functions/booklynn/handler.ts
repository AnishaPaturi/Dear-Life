import {
  check,
  event,
  keys,
  preferences,
  uuid,
  zone,
  type Obj,
} from "./contract.ts";
const enc = new TextEncoder();
const hex = (b: ArrayBuffer) =>
  Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, "0")).join(
    "",
  );
const sha = async (s: string) =>
  hex(await crypto.subtle.digest("SHA-256", enc.encode(s)));
const canonical = (v: unknown): string =>
  Array.isArray(v)
    ? "[" + v.map(canonical).join(",") + "]"
    : v && typeof v === "object"
      ? "{" +
        Object.keys(v)
          .sort()
          .map((k) => JSON.stringify(k) + ":" + canonical((v as Obj)[k]))
          .join(",") +
        "}"
      : JSON.stringify(v);
const errors: Record<string, number> = {
  invalid_payload: 400,
  unsupported_version: 422,
  invalid_code: 400,
  invalid_signature: 401,
  unauthorized: 401,
  permission_denied: 403,
  revoked: 403,
  outside_history: 403,
  already_linked: 409,
  replay: 409,
  obsolete_request: 409,
  id_conflict: 409,
  future_event: 422,
  rate_limit: 429,
  write_failed: 503,
  too_large: 413,
  unavailable: 503,
};
const failure = (e: unknown) =>
  e instanceof Error && Object.hasOwn(errors, e.message)
    ? e.message
    : "unavailable";
type Services = {
  origins: string[];
  secrets: Record<string, string>;
  user: (token: string) => Promise<string>;
  rpc: (op: string, p: Obj) => Promise<Obj>;
};
export function handler(s: Services) {
  return async (req: Request) => {
    const origin = req.headers.get("origin") || "";
    const headers = new Headers({
      "Content-Type": "application/json",
      "Cache-Control": "private, no-store",
      Vary: "Origin",
    });
    const reply = (data: Obj, status = 200) =>
      new Response(JSON.stringify(data), { status, headers });
    if (origin) {
      if (!s.origins.includes(origin))
        return reply({ error: "forbidden" }, 403);
      headers.set("Access-Control-Allow-Origin", origin);
      headers.set(
        "Access-Control-Allow-Headers",
        "authorization, apikey, content-type, x-client-info",
      );
      headers.set("Access-Control-Allow-Methods", "POST, OPTIONS");
    }
    if (req.method === "OPTIONS") return reply({});
    if (req.method !== "POST") return reply({ error: "method" }, 405);
    const url = new URL(req.url);
    const match =
      /^\/(?:functions\/v1\/)?booklynn\/v1\/(code|snapshot|settings|sync|disconnect|hide|pair|status|events|report|revoke)$/.exec(
        url.pathname,
      );
    if (!match || url.search) return reply({ error: "route" }, 404);
    const op = match[1];
    try {
      check(
        req.headers.get("content-type")?.split(";")[0] === "application/json",
      );
      const reader = req.body?.getReader();
      check(reader);
      const buf = new Uint8Array(131072);
      let size = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        check(size + value.length <= buf.length, "too_large");
        buf.set(value, size);
        size += value.length;
      }
      const raw = new TextDecoder("utf-8", {
        fatal: true,
        ignoreBOM: true,
      }).decode(buf.subarray(0, size));
      const rpc = async (action: string, data: Obj) => {
        const result = await s.rpc(action, data);
        if (result.error) throw new Error(String(result.error));
        return result;
      };
      const server = ["pair", "status", "events", "report", "revoke"].includes(
        op,
      );
      let owner = "";
      if (server) {
        const h = (key: string) => req.headers.get("x-bl-" + key) || "";
        const ts = h("timestamp"),
          nonce = h("nonce"),
          key = h("key"),
          sig = h("signature");
        check(
          Object.hasOwn(s.secrets, key) &&
            s.secrets[key].length >= 32 &&
            uuid(nonce) &&
            /^\d{10}$/.test(ts) &&
            Math.abs(Date.now() / 1000 - Number(ts)) <= 300 &&
            /^[a-f0-9]{64}$/.test(sig),
          "invalid_signature",
        );
        const input = [
          "POST",
          "/functions/v1/booklynn/v1/" + op,
          ts,
          nonce,
          await sha(raw),
        ].join("\n");
        const secret = await crypto.subtle.importKey(
          "raw",
          enc.encode(s.secrets[key]),
          { name: "HMAC", hash: "SHA-256" },
          false,
          ["verify"],
        );
        check(
          await crypto.subtle.verify(
            "HMAC",
            secret,
            Uint8Array.from(sig.match(/../g)!, (x) => parseInt(x, 16)),
            enc.encode(input),
          ),
          "invalid_signature",
        );
        await rpc("guard", {
          nonce,
          bucket: "rail:" + key + ":" + op,
          limit: op === "pair" ? 30 : 600,
        });
      } else {
        const auth = req.headers.get("authorization") || "";
        check(auth.startsWith("Bearer "), "unauthorized");
        owner = await s.user(auth);
        check(uuid(owner), "unauthorized");
        await rpc("guard", {
          nonce: crypto.randomUUID(),
          bucket: owner + ":" + op,
          limit: op === "code" ? 5 : 120,
        });
      }
      let b: Obj;
      try {
        b = JSON.parse(raw);
      } catch {
        throw new Error("invalid_payload");
      }
      if (op === "events") {
        keys(b, "events");
        check(
          Array.isArray(b.events) &&
            b.events.length > 0 &&
            b.events.length <= 25,
        );
        const results = [];
        for (const item of b.events) {
          const eventId = uuid(item?.eventId) ? item.eventId : null;
          let row;
          try {
            const digest = await sha(canonical(item));
            const out = await rpc("event", { ...event(item), digest });
            row = { eventId, status: 200, state: out.state };
          } catch (e) {
            const error = failure(e);
            row = { eventId, status: errors[error], error };
          }
          console.info(
            JSON.stringify({
              ...row,
              connectionId: uuid(item?.connectionId) ? item.connectionId : null,
            }),
          );
          results.push(row);
        }
        return reply({ results });
      }
      if (op === "pair") {
        keys(b, "account code");
        check(
          uuid(b.account) &&
            typeof b.code === "string" &&
            /^[a-f0-9]{20}$/.test(b.code),
          "invalid_code",
        );
        return reply(
          await rpc(op, { account: b.account, hash: await sha(b.code) }),
        );
      }
      if (server) {
        keys(
          b,
          op === "report"
            ? "account connectionId requestId pending exported finished"
            : "account connectionId",
        );
        check(uuid(b.account) && uuid(b.connectionId));
        if (op === "report")
          check(
            uuid(b.requestId) &&
              typeof b.finished === "boolean" &&
              [b.pending, b.exported].every(
                (x) =>
                  typeof x === "number" &&
                  Number.isInteger(x) &&
                  x >= 0 &&
                  x <= 2147483647,
              ) &&
              (!b.finished || !b.pending),
          );
        return reply(await rpc(op === "revoke" ? "disconnect" : op, b));
      }
      if (op === "code") {
        keys(b, "");
        const code = hex(crypto.getRandomValues(new Uint8Array(10)).buffer);
        return reply({
          code,
          ...(await rpc(op, { owner, hash: await sha(code) })),
        });
      }
      if (op === "snapshot") {
        keys(b, "zone cursor");
        zone(b.zone);
        if ("cursor" in b) {
          keys(b.cursor, "account kind rid");
          check(
            uuid(b.cursor.account) &&
              uuid(b.cursor.rid) &&
              typeof b.cursor.kind === "string",
          );
        }
      } else if (op === "settings") preferences(b);
      else if (op === "hide") {
        keys(b, "account kind recordId");
        check(
          uuid(b.account) &&
            uuid(b.recordId) &&
            typeof b.kind === "string" &&
            [
              "illustratedReview",
              "review",
              "highlight",
              "annotation",
              "note",
              "reflection",
              "voice",
            ].includes(b.kind),
        );
      } else if (op === "disconnect") {
        keys(b, "delete");
        check(typeof b.delete === "boolean");
      } else keys(b, "");
      return reply(await rpc(op, { ...b, owner }));
    } catch (e) {
      const error = failure(e);
      return reply({ error }, errors[error]);
    }
  };
}
