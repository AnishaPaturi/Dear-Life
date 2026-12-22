"use client";
import {
  createContext,
  useContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import {
  type Activity,
  type Mapping,
  type Slice,
  day,
  shift,
  range,
  project,
  totals,
  contribution,
} from "@/lib/book-activity";
import {
  categories,
  metrics,
  periods,
} from "@/supabase/functions/booklynn/contract";
import specs from "@/lib/planner-fields.json";

type Prefs = {
  planner: boolean;
  widget: boolean;
  journal: boolean;
  mappings: Mapping[];
};
type Snapshot = {
  zone: string;
  permissions: string[];
  prefs: Prefs;
  history: number;
  records: Activity[];
  link: null | {
    id: string;
    account: string;
    linked: string;
    synced: string;
    attempted: string;
    pending: number;
    exported: number;
    finished: boolean;
  };
  counts: Record<string, number>;
  log: {
    eid: string;
    updated: string;
    state: string;
    reason: string;
    attempts: number;
  }[];
};
const defaults: Prefs = {
  planner: true,
  widget: true,
  journal: false,
  mappings: [],
};
const fmt = (v: number) => String(+v.toFixed(1));
const nice = (s: string) =>
  s.replace(/([A-Z])/g, " $1").replace(/^./, (x) => x.toUpperCase());
const Reading = createContext<{
  state?: Snapshot;
  rows: Slice[];
  error: string;
  busy: boolean;
  today: string;
  run: (op: string, body?: object) => Promise<any>;
}>({ rows: [], error: "", busy: false, today: "", run: async () => {} });
export const useReading = () => useContext(Reading);

export function ReadingProvider({
  owner,
  children,
}: {
  owner: string;
  children: ReactNode;
}) {
  const [state, set] = useState<Snapshot>(),
    [error, fail] = useState(""),
    [busy, wait] = useState(false);
  const version = useRef(0);
  const run = useCallback(
    async (op: string, body: object = {}) => {
      const ticket = ++version.current;
      if (op !== "snapshot") wait(true);
      const api = async (action: string, p: object) => {
        const session = (await supabase!.auth.getSession()).data.session;
        if (!session || session.user.id !== owner)
          throw Error("Sign in again.");
        const response = await fetch(
          process.env.NEXT_PUBLIC_SUPABASE_URL +
            "/functions/v1/booklynn/v1/" +
            action,
          {
            method: "POST",
            cache: "no-store",
            headers: {
              Authorization: "Bearer " + session.access_token,
              "Content-Type": "application/json",
            },
            body: JSON.stringify(p),
            signal: AbortSignal.timeout(15000),
          },
        );
        if (!response.ok)
          throw Error(
            response.status === 429
              ? "Please wait a minute before trying again."
              : "Check your connection and Booklynn setup, then retry.",
          );
        return response.json();
      };
      try {
        const result = op === "snapshot" ? {} : await api(op, body);
        const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
        const data: Snapshot = await api("snapshot", { zone });
        let chunk = data.records;
        while (chunk.length === 200 && ticket === version.current) {
          const { account, kind, rid } = chunk[199];
          chunk = (
            await api("snapshot", { zone, cursor: { account, kind, rid } })
          ).records;
          data.records.push(...chunk);
        }
        if (ticket === version.current) {
          data.prefs = { ...defaults, ...data.prefs };
          set(data);
          fail("");
          return result;
        }
      } catch (e) {
        if (ticket === version.current)
          fail(e instanceof Error ? e.message : "Unable to refresh activity.");
      } finally {
        if (ticket === version.current) wait(false);
      }
    },
    [owner],
  );
  useEffect(() => {
    const refresh = () => {
      if (!document.hidden && !busy) void run("snapshot");
    };
    refresh();
    const timer = setInterval(refresh, state?.link ? 45000 : 15000);
    window.addEventListener("focus", refresh);
    window.addEventListener("online", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("online", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [run, busy, !!state?.link]);
  const rows = useMemo(
    () => (state ? project(state.records, state.zone) : []),
    [state],
  );
  return (
    <Reading.Provider
      value={{
        state,
        rows,
        error,
        busy,
        run,
        today: state ? day(Date.now(), state.zone) : "",
      }}
    >
      {children}
    </Reading.Provider>
  );
}
function When({ value }: { value: string }) {
  const { state } = useReading();
  return (
    <>
      {value
        ? new Date(value).toLocaleString(undefined, { timeZone: state?.zone })
        : "Never"}
    </>
  );
}
function Summary({
  rows,
  from,
  to,
  detail = false,
}: {
  rows: Slice[];
  from: string;
  to: string;
  detail?: boolean;
}) {
  const t = totals(rows, from, to);
  return (
    <>
      <div className="bl-stats">
        {Object.entries({
          Reading: t.reading,
          Listening: t.listening,
          Total: t.total,
          Pages: t.pages,
          Finished: t.books,
        }).map(([k, v], i) => (
          <span key={k}>
            <b>
              {fmt(v)}
              {i < 3 ? " min" : ""}
            </b>
            {k}
          </span>
        ))}
      </div>
      {detail && (
        <p>
          Average read {fmt(t.average)} min · Active {t.days} of{" "}
          {Math.round((Date.parse(to) - Date.parse(from)) / 86400000) + 1} days
          ·{" "}
          {t.total
            ? fmt((100 * t.reading) / t.total) +
              "% reading · " +
              fmt((100 * t.listening) / t.total) +
              "% listening"
            : "No recorded minutes"}
        </p>
      )}
    </>
  );
}
function Targets({ at }: { at: string }) {
  const { state, rows } = useReading();
  if (!state) return null;
  const maps = state.prefs.mappings;
  const goals = state.records.filter((r) => r.kind === "goal");
  const finished = maps.filter(
    (m) => contribution(rows, at, m) >= m.target,
  ).length;
  return (
    <>
      {maps.length > 0 && (
        <p>
          Dear, Life targets met · {finished}/{maps.length} (
          {fmt((100 * finished) / maps.length)}%)
        </p>
      )}
      {maps.map((m, i) => {
        const v = contribution(rows, at, m);
        return (
          <div key={i}>
            {v >= m.target ? "✓ " : ""}
            {m.name} · {fmt(v)}/{m.target} {m.metric} per {m.period}{" "}
            <progress max={m.target} value={v} />
            {m.slot && <small> {m.slot}</small>}
          </div>
        );
      })}
      {goals.map((g) => (
        <p key={g.account + g.rid}>
          Booklynn · {g.data.metric} {g.data.target} per {g.data.period}{" "}
          {g.data.achieved ? "✓" : "in progress"}
        </p>
      ))}
    </>
  );
}
export function ReadingWidget() {
  const { state, rows, today, error } = useReading();
  const recent = state?.records
    .filter((x) =>
      [
        "reading",
        "listening",
        "readingProgress",
        "audioProgress",
        "status",
      ].includes(x.kind),
    )
    .sort((a, b) => b.occurred.localeCompare(a.occurred))
    .find(
      (x) =>
        x.data.title &&
        (!x.data.status || x.data.status === "reading") &&
        !rows.some(
          (y) =>
            y.kind === "completion" &&
            y.account === x.account &&
            x.data.bookId === y.data.bookId &&
            y.start > Date.parse(x.occurred),
        ),
    );
  const last = rows.find((x) => x.kind === "completion");
  const week = range(today || "2000-01-01", "week");
  return (
    <aside className="bl-card bl-widget">
      <Link href="/journal/booklynn">Settings → Connected Apps → Booklynn</Link>
      {error && (
        <p role="alert">Refresh failed · showing last available data</p>
      )}
      {!state && !error && <p>Loading reading activity…</p>}
      {state && !state.link && (
        <p>Disconnected · Connect to import reading activity.</p>
      )}
      {state?.prefs.widget && (state.link || rows.length > 0) && (
        <>
          <h2>Reading today</h2>
          <Link
            href={`/journal/year/${today.slice(0, 4)}/daily-life?date=${today}`}
          >
            Open today’s planner
          </Link>
          <Summary rows={rows} from={today} to={today} />
          {!rows.length && <p>No sessions yet.</p>}
          <p>
            {totals(rows, today, today).streak} day streak ·{" "}
            {fmt(totals(rows, week[0], today).total)} min this week
          </p>
          {recent && <p>In progress · {recent.data.title}</p>}
          {last && <p>Finished · {last.data.title || "Book"}</p>}
          <Targets at={today} />
          <p>
            Last sync · <When value={state.link?.synced || ""} />
          </p>
          <Link href="/journal/booklynn#activity">See reading activity →</Link>
        </>
      )}
    </aside>
  );
}
function Entries({ list }: { list: Slice[] }) {
  const { state } = useReading();
  return (
    <>
      {list.map((x) => (
        <article key={x.account + x.rid + x.kind + x.day} className="bl-entry">
          {x.data.cover && (
            <img
              referrerPolicy="no-referrer"
              loading="lazy"
              src={x.data.cover}
              alt=""
              width={44}
            />
          )}
          <div>
            <b>
              {x.kind === "completion"
                ? "✓ Finished"
                : x.kind === "reading"
                  ? "📖 Read"
                  : "🎧 Listened"}{" "}
              · {x.data.title || "Book"}
            </b>
            {x.data.author && " — " + x.data.author}
            <br />
            {x.day} ·{" "}
            {new Date(x.start).toLocaleTimeString(undefined, {
              timeZone: state?.zone,
              hour: "numeric",
              minute: "2-digit",
            })}
            {x.data.activeSeconds != null &&
              " · " + fmt(x.seconds / 60) + " min"}
            {x.data.pages != null && " · " + x.pages + " pages"}
            {x.data.progress != null && " · " + x.data.progress + "%"} ·
            Booklynn
          </div>
        </article>
      ))}
    </>
  );
}
export function ReadingPeriod({
  from,
  to,
  goals = false,
}: {
  from: string;
  to: string;
  goals?: boolean;
}) {
  const { state, rows, today } = useReading();
  const [filter, F] = useState(""),
    [selected, S] = useState("");
  if (!state || (!goals && !state.prefs.planner)) return null;
  const list = rows.filter(
    (x) => x.day >= from && x.day <= to && (!filter || x.kind === filter),
  );
  if (!state.link && !list.length && !state.prefs.mappings.length) return null;
  const key = selected || (today >= from && today <= to ? today : from);
  return (
    <section className="bl-card">
      <h3>Booklynn · {goals ? "Goals" : "Recorded activity"}</h3>
      {!goals && (
        <>
          <Filters value={filter} change={F} />
          <Summary rows={list} from={from} to={to} />
          {from !== to && (
            <div className="bl-days">
              {Array.from(new Set(list.map((x) => x.day))).map((d) => (
                <button
                  key={d}
                  aria-pressed={d === selected}
                  onClick={() => S(selected === d ? "" : d)}
                >
                  {d}
                </button>
              ))}
            </div>
          )}
          <Entries
            list={
              selected
                ? list.filter((x) => x.day === selected)
                : list.slice(0, 30)
            }
          />
        </>
      )}
      <Targets at={key} />
      <Link href="/journal/booklynn">Manage habits and goals →</Link>
    </section>
  );
}
function Filters({
  value,
  change,
}: {
  value: string;
  change: (v: string) => void;
}) {
  return (
    <select
      aria-label="Activity type"
      value={value}
      onChange={(e) => change(e.target.value)}
    >
      <option value="">All activity</option>
      <option value="reading">Reading</option>
      <option value="listening">Listening</option>
      <option value="completion">Books finished</option>
    </select>
  );
}
export function Reflections({ general = false }: { general?: boolean }) {
  const { state, run } = useReading();
  if (!state || (general && !state.prefs.journal)) return null;
  const notes = state.records.filter((x) =>
    [
      "note",
      "illustratedReview",
      "review",
      "highlight",
      "annotation",
      "reflection",
      "voice",
    ].includes(x.kind),
  );
  if (!notes.length) return null;
  return (
    <section className="bl-card">
      <h3>Booklynn · Private reflections</h3>
      {notes.map((x) => (
        <article key={x.account + x.kind + x.rid}>
          <b>
            {x.kind === "illustratedReview"
              ? "❦ Illustrated review"
              : nice(x.kind)}
            {x.data.title && " · " + x.data.title}
          </b>{" "}
          <When value={x.occurred} />
          <p
            style={
              x.kind === "illustratedReview"
                ? {
                    whiteSpace: "pre-wrap",
                    borderInlineStart: "3px solid #b08467",
                    paddingInlineStart: "1em",
                  }
                : undefined
            }
          >
            {x.data.text || x.data.label}{" "}
            {x.kind === "voice" && x.data.seconds + " seconds"}
          </p>
          <button
            onClick={() => {
              if (confirm("Remove this import and hide future edits here?"))
                void run("hide", {
                  account: x.account,
                  kind: x.kind,
                  recordId: x.rid,
                });
            }}
          >
            Remove from Dear, Life
          </button>
        </article>
      ))}
    </section>
  );
}
function Settings({
  s,
  message,
  M,
}: {
  s: Snapshot;
  message: string;
  M: (value: string) => void;
}) {
  const { run, busy } = useReading();
  const [permissions, P] = useState(s.permissions),
    [prefs, F] = useState(s.prefs),
    [zone, Z] = useState(s.zone),
    [history, H] = useState(s.history);

  const slots = specs.goals.fields
    .filter((f) => f.kind === "check")
    .map((f) => f.label);
  function edit(i: number, changes: Partial<Mapping>) {
    F({
      ...prefs,
      mappings: prefs.mappings.map((m, j) =>
        j === i ? { ...m, ...changes } : m,
      ),
    });
  }
  return (
    <form
      onChange={() => M("Unsaved changes")}
      onSubmit={async (e) => {
        e.preventDefault();
        M("");
        if (await run("settings", { zone, history, permissions, prefs }))
          M("Saved");
      }}
    >
      <h3>What to bring over</h3>
      <label>
        Start with{" "}
        <select value={history} onChange={(e) => H(+e.target.value)}>
          {[1, 7, 30, 90, 0].map((v) => (
            <option key={v} value={v}>
              {v === 1 ? "Today" : v ? "Last " + v + " days" : "All history"}
            </option>
          ))}
        </select>
      </label>
      <label>
        {" "}
        Time zone{" "}
        <select value={zone} onChange={(e) => Z(e.target.value)}>
          {Array.from(
            new Set([s.zone, "UTC", ...Intl.supportedValuesOf("timeZone")]),
          ).map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </label>
      <p>
        Turning off a permission stops new imports. Previously shared records
        remain until removed.
      </p>
      <div className="bl-options">
        {categories.map((c) => (
          <label key={c}>
            <input
              type="checkbox"
              checked={permissions.includes(c)}
              onChange={(e) =>
                P(
                  e.target.checked
                    ? [...permissions, c]
                    : permissions.filter((x) => x !== c),
                )
              }
            />
            {nice(c)}
          </label>
        ))}
      </div>
      {(["planner", "widget", "journal"] as const).map((k, i) => (
        <label key={k}>
          <input
            type="checkbox"
            checked={prefs[k]}
            onChange={(e) => F({ ...prefs, [k]: e.target.checked })}
          />
          {
            [
              "Show in planner",
              "Show dashboard totals",
              "Show private imports in Notes",
            ][i]
          }
        </label>
      ))}
      <h3>Habits & goals</h3>
      <p>
        Reading, listening and total targets use minutes. Streaks use days.
        Choose total to count both formats. Mappings apply to the same planner
        slot each year.
      </p>
      {prefs.mappings.map((m, i) => (
        <fieldset key={i}>
          <legend>Target {i + 1}</legend>
          <input
            required
            aria-label="Target name"
            maxLength={80}
            value={m.name}
            onChange={(e) => edit(i, { name: e.target.value })}
          />
          <input
            aria-label="Target amount"
            type="number"
            min="1"
            max="1000000"
            required
            value={m.target || ""}
            onChange={(e) => edit(i, { target: +e.target.value })}
          />
          <select
            aria-label="Measure"
            value={m.metric}
            onChange={(e) => edit(i, { metric: e.target.value })}
          >
            {metrics.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
          <select
            aria-label="Period"
            value={m.period}
            onChange={(e) => edit(i, { period: e.target.value })}
          >
            {periods.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
          <select
            aria-label="Planner mapping"
            value={m.slot}
            onChange={(e) => edit(i, { slot: e.target.value })}
          >
            <option value="">Dedicated target</option>
            {m.period === "day" &&
              [
                "Annual habit tracker",
                "Monthly habit tracker",
                "Weekly habits",
              ].map((x) => <option key={x}>{x}</option>)}
            {slots.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={() =>
              F({
                ...prefs,
                mappings: prefs.mappings.filter((_, j) => i !== j),
              })
            }
          >
            Remove
          </button>
        </fieldset>
      ))}
      <button
        type="button"
        disabled={prefs.mappings.length >= 32}
        onClick={() =>
          F({
            ...prefs,
            mappings: [
              ...prefs.mappings,
              {
                metric: "reading",
                name: "Daily reading",
                period: "day",
                slot: "",
                target: 30,
              },
            ],
          })
        }
      >
        Add reading habit or goal
      </button>
      <button disabled={busy}>Save settings</button>
      <span role="status">{message}</span>
    </form>
  );
}
function ActivityScreen() {
  const { state: s, rows, today } = useReading();
  const [period, T] = useState("day"),
    [from, A] = useState(today),
    [to, B] = useState(today),
    [filter, F] = useState("");
  const [a, b] = period === "custom" ? [from, to] : range(today, period);
  const list = rows.filter(
    (x) => (!filter || x.kind === filter) && x.day >= a && x.day <= b,
  );
  return (
    <section id="activity" className="bl-card">
      <h2>Reading activity</h2>
      <select
        aria-label="Date range"
        value={period}
        onChange={(e) => T(e.target.value)}
      >
        {["Today", "This week", "This month", "This year", "Custom"].map(
          (x, i) => (
            <option key={x} value={periods[i] || "custom"}>
              {x}
            </option>
          ),
        )}
      </select>
      {period === "custom" && (
        <>
          <input
            type="date"
            aria-label="From"
            value={a}
            onChange={(e) => A(e.target.value)}
          />
          <input
            type="date"
            aria-label="Through"
            value={b}
            onChange={(e) => B(e.target.value)}
          />
        </>
      )}
      <Filters value={filter} change={F} />
      {!a || !b || a > b ? (
        <p>Choose a valid range.</p>
      ) : (
        <>
          <Summary rows={list} from={a} to={b} detail />
          <p>Streak · {totals(rows, a, b > today ? today : b).streak} days</p>
          <Targets at={b > today ? today : b} />
          {!list.length && <p>No activity here yet.</p>}
          <Entries list={list} />
          {s?.records
            .filter(
              (x) =>
                [
                  "milestone",
                  "challenge",
                  "streak",
                  "pages",
                  "rating",
                  "favourite",
                  "readingProgress",
                  "audioProgress",
                  "status",
                ].includes(x.kind) &&
                day(Date.parse(x.occurred), s.zone) >= a &&
                day(Date.parse(x.occurred), s.zone) <= b &&
                !filter,
            )
            .map((x) => (
              <p key={x.account + x.kind + x.rid}>
                <When value={x.occurred} /> · {nice(x.kind)} · {x.data.title}{" "}
                {String(
                  x.data.label ??
                    x.data.progress ??
                    x.data.pages ??
                    x.data.days ??
                    x.data.rating ??
                    x.data.favourite ??
                    x.data.status,
                )}
              </p>
            ))}
        </>
      )}
    </section>
  );
}
export function Connected() {
  const [message, M] = useState("");
  const { state: s, run, busy, error } = useReading();
  const [pair, C] = useState<{ code: string; expires: string }>(),
    [notice, N] = useState("");
  const link = s?.link;
  useEffect(() => {
    if (link) C(undefined);
    if (!pair) return;
    const timer = setTimeout(
      () => C(undefined),
      Math.max(0, Date.parse(pair.expires) - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [link, pair]);
  return (
    <main className="bl-page">
      <section className="bl-card">
        <p>Settings / Connected Apps</p>
        <h1>Booklynn</h1>
        {error && (
          <div role="alert">
            {error}{" "}
            <button onClick={() => run("snapshot")}>Retry refresh</button>
          </div>
        )}
        {!s && !error && <p>Loading connection…</p>}
        {s && (
          <>
            <h2>{link ? "Connected" : "Disconnected"}</h2>
            {link ? (
              <>
                <p>
                  Booklynn account · {link.account}
                  <br />
                  Connected <When value={link.linked} />
                  <br />
                  Last attempt <When value={link.attempted} />
                  <br />
                  Last successful sync <When value={link.synced} />
                </p>
                <p>
                  Processed {s.counts?.processed || 0} · Pending{" "}
                  {link.pending ?? "unknown"} · Retryable{" "}
                  {s.counts?.retryable || 0} · Rejected{" "}
                  {s.counts?.rejected || 0}
                </p>
                <p>
                  History · {link.finished ? "Complete" : "Awaiting exporter"} ·{" "}
                  {link.exported} exported
                </p>
                <button
                  disabled={busy}
                  onClick={async () => {
                    if (await run("sync"))
                      N(
                        "Request queued for Booklynn. Refreshing automatically.",
                      );
                  }}
                >
                  Synchronize Now
                </button>
                <button
                  disabled={busy}
                  onClick={async () => {
                    if (
                      confirm("Disconnect and keep your imported activity?") &&
                      (await run("disconnect", { delete: false }))
                    )
                      N("Disconnected. Imports retained.");
                  }}
                >
                  Disconnect and retain
                </button>
              </>
            ) : (
              <>
                <p>
                  Save your history and sharing preferences first. Enter the
                  single-use code in Booklynn → Connected Apps → Dear, Life.
                </p>
                <button
                  disabled={busy}
                  onClick={async () => C(await run("code"))}
                >
                  {pair ? "Replace pairing code" : "Connect Booklynn"}
                </button>
                {pair && (
                  <p>
                    <strong data-testid="pair-code">{pair.code}</strong> ·
                    Expires <When value={pair.expires} />
                  </p>
                )}
              </>
            )}
            {(link || s.records.length > 0) && (
              <button
                disabled={busy}
                onClick={async () => {
                  if (
                    confirm(
                      "Delete all imported Booklynn activity from Dear, Life and disconnect? Manual records stay.",
                    ) &&
                    (await run("disconnect", { delete: true }))
                  )
                    N("Disconnected. Imported records removed.");
                }}
              >
                Disconnect and delete imports
              </button>
            )}
            <p role="status">{notice}</p>
            <details>
              <summary>Sync history & help</summary>
              <p>
                Confirm both apps are online, verify the linked account and
                sharing permissions, then request a sync. For an expired code,
                generate a new one. Pairing requires a compatible Booklynn
                version.
              </p>
              <a href="booklynn://widget?homeWidget=1">Open Booklynn</a> · If
              the app doesn’t open, launch it manually.
              {s.log?.map((x) => (
                <p key={x.eid}>
                  <When value={x.updated} /> · {x.state} {x.reason} ·{" "}
                  {x.attempts} attempts · {x.eid}
                </p>
              ))}
            </details>
            <Settings
              message={message}
              M={M}
              key={JSON.stringify([s.permissions, s.zone, s.history, s.prefs])}
              s={s}
            />
          </>
        )}
      </section>
      {s && (
        <>
          <ActivityScreen />
          <Reflections />
        </>
      )}
    </main>
  );
}
