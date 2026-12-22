import { handler } from "./handler.ts";
const env = (k: string) => {
  const v = Deno.env.get(k);
  if (!v) throw Error("Missing " + k);
  return v;
};
const url = env("SUPABASE_URL"),
  key = env("SUPABASE_SERVICE_ROLE_KEY");
Deno.serve(
  handler({
    origins: (
      Deno.env.get("DL_ORIGINS") ?? "https://dear-life-five.vercel.app"
    ).split(","),
    // User endpoints still verify Supabase Auth. No sender is trusted until configured.
    secrets: JSON.parse(Deno.env.get("BOOKLYNN_KEYS") ?? "{}"),
    async user(Authorization) {
      const r = await fetch(url + "/auth/v1/user", {
        headers: { apikey: key, Authorization },
      });
      if (!r.ok) throw Error(r.status >= 500 ? "unavailable" : "unauthorized");
      return (await r.json()).id;
    },
    async rpc(op, p) {
      const r = await fetch(url + "/rest/v1/rpc/dl_books_api", {
        method: "POST",
        headers: {
          apikey: key,
          Authorization: "Bearer " + key,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ op, p }),
      });
      if (!r.ok) {
        console.error("Booklynn RPC", op, r.status);
        throw Error("unavailable");
      }
      return r.json();
    },
  }),
);
