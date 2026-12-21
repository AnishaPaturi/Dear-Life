import { local, id } from "./local.mjs";
import { chromium, expect } from "@playwright/test";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { setTimeout as wait } from "node:timers/promises";
const db = await local();
const base = "http://localhost:3111";
const server = spawn(
  process.execPath,
  ["node_modules/next/dist/bin/next", "start", "-p", "3111", "-H", "127.0.0.1"],
  { stdio: "inherit" },
);
let browser;
try {
  for (let i = 0; i < 50; i++) {
    try {
      if ((await fetch(base)).ok) break;
    } catch {}
    await wait(250);
  }
  browser = await chromium.launch({ channel: "chrome" });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    serviceWorkers: "block",
    timezoneId: "UTC",
  });
  const p = await context.newPage();
  p.setDefaultTimeout(12000);
  p.on("pageerror", (e) => console.error("Page error", e.message));
  await p.addInitScript(
    (user) =>
      localStorage.setItem(
        "sb-localhost-auth-token",
        JSON.stringify({
          access_token: "owner",
          token_type: "bearer",
          refresh_token: "local-session",
          expires_at: Math.floor(Date.now() / 1000) + 3600,
          user: { id: user },
        }),
      ),
    db.user,
  );
  await p.route("**/rest/v1/**", (r) => r.fulfill({ json: null }));
  let offline = false;
  await p.route("**/functions/v1/booklynn/**", async (route) => {
    const req = route.request();
    if (offline)
      return route.fulfill({ status: 503, json: { error: "unavailable" } });
    const res = await db.handle(
      new Request(req.url(), {
        method: req.method(),
        headers: req.headers(),
        body: req.postData(),
      }),
    );
    await route.fulfill({ status: res.status, json: await res.json() });
  });
  const btn = (name) => p.getByRole("button", { name, exact: true });
  const view = async () => {
    await p.goto(base + "/journal/booklynn");
    await expect(btn("Connect Booklynn")).toBeVisible({ timeout: 12000 });
  };
  await view();
  await btn("Add reading habit or goal").click();
  const saved = p.waitForResponse((r) => r.url().endsWith("/settings"));
  await btn("Save settings").click();
  expect((await saved).ok()).toBeTruthy();
  await expect(p.getByText("Saved", { exact: true })).toBeVisible();
  await p.reload();
  await expect(p.getByLabel("Target name")).toHaveValue("Daily reading");
  await btn("Connect Booklynn").click();
  const code = await p.getByTestId("pair-code").textContent();
  const account = db.account;
  const { connectionId } = await db.call("pair", { account, code }, "rail");
  expect(connectionId).toBeTruthy();
  const focus = () =>
    p.evaluate(() => window.dispatchEvent(new Event("focus")));
  await focus();
  await expect(btn("Synchronize Now")).toBeVisible();
  await expect(p.getByText("No activity here yet.")).toBeVisible();
  const now = Date.now();
  // Use a complete UTC day if running shortly after midnight.
  const date = new Date(now - 3600000).toISOString().slice(0, 10);
  const bookId = id();
  const event = (type, minutes) => ({
    type: type + ".session.completed",
    account,
    connectionId,
    revision: 1,
    eventId: id(),
    source: "booklynn",
    version: 1,
    recordId: id(),
    createdAt: new Date().toISOString(),
    occurredAt: date + "T00:00:00Z",
    payload: {
      bookId,
      title: "Browser test novel",
      end: date + "T00:" + minutes + ":00Z",
      activeSeconds: minutes * 60,
    },
  });
  const reading = event("reading", 35),
    listening = event("listening", 20);
  const send = async (...events) =>
    (await db.call("events", { events }, "rail")).results;
  expect((await send(reading))[0].state).toBe("processed");
  await p.goto(
    base + "/journal/year/" + date.slice(0, 4) + "/daily-life?date=" + date,
  );
  await expect(p.getByText(/Read · Browser test novel/)).toBeVisible({
    timeout: 12000,
  });
  await expect(p.getByText(/✓ Daily reading/)).toBeVisible();
  await p.goto(base + "/journal");
  const widget = p.locator(".bl-widget");
  if (new Date().toISOString().startsWith(date)) {
    await expect(
      widget.getByText("35 min", { exact: true }).first(),
    ).toBeVisible();
    await send(listening);
    await send(reading, listening);
    await focus();
    await expect(widget.getByText("55 min", { exact: true })).toBeVisible();
    await p.reload();
    await expect(widget.getByText("55 min", { exact: true })).toBeVisible();
    await send({
      ...reading,
      type: "reading.session.corrected",
      eventId: id(),
      revision: 2,
      payload: { ...reading.payload, activeSeconds: 1200 },
    });
    await p.evaluate(() =>
      document.dispatchEvent(new Event("visibilitychange")),
    );
    await expect(widget.getByText("40 min", { exact: true })).toBeVisible();
    await expect(widget.getByText(/✓ Daily reading/)).toHaveCount(0);
  }
  await p.goto(base + "/journal/booklynn");
  await expect(btn("Synchronize Now")).toBeVisible();
  for (const width of [360, 390, 768, 1440]) {
    await p.setViewportSize({ width, height: 844 });
    expect(
      await p.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width + 1);
  }
  offline = true;
  await focus();
  await expect(btn("Retry refresh")).toBeVisible();
  offline = false;
  await btn("Retry refresh").click();
  await expect(btn("Retry refresh")).toHaveCount(0);
  p.once("dialog", (dialog) => dialog.accept());
  await btn("Disconnect and retain").click();
  await expect(btn("Connect Booklynn")).toBeVisible();
  expect((await send(reading))[0].error).toBe("revoked");
  console.log("Browser flow passed", date);
} finally {
  await browser?.close();
  server.kill();
  await db.close();
}
