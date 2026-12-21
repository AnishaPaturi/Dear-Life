"use client";
import { ReadingPeriod, useReading } from "@/components/Reading";
import { contribution, shift, range } from "@/lib/book-activity";
import { useState, useEffect } from "react";
import { useJournalYear } from "@/lib/journal-year";
import { usePersisted } from "@/lib/db";
import specs from "@/lib/planner-fields.json";
type Field = {
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: string;
  month?: number;
  bookDate?: string;
};
type Values = Record<string, string | boolean>;
const months = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const day = (y: number, i: number) => new Date(Date.UTC(y, 0, i + 1));
const fmt = (d: Date) =>
  d.toLocaleDateString("en-GB", {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
export function IllustratedPlanner({ slug }: { slug: string }) {
  const year = useJournalYear();
  const [period, setPeriod] = useState(0);
  useEffect(() => {
    setPeriod(() => {
      if (typeof window === "undefined" || slug !== "daily-life") return 0;
      const date = new URLSearchParams(window.location.search).get("date");
      return date &&
        date.startsWith(year + "-") &&
        /^\d{4}-\d\d-\d\d$/.test(date) &&
        Number.isFinite(Date.parse(date))
        ? Math.max(
            0,
            Math.min(
              364 + (day(year, 365).getUTCFullYear() === year ? 1 : 0),
              (Date.parse(date) - Date.UTC(year, 0, 1)) / 86400000,
            ),
          )
        : 0;
    });
  }, [year, slug]);
  const days = (Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / 86400000;
  const count =
    slug === "quarterly"
      ? 4
      : slug === "monthly"
        ? 12
        : slug === "weekly"
          ? Math.ceil((days + ((day(year, 0).getUTCDay() + 6) % 7)) / 7)
          : slug === "daily-life"
            ? days
            : 1;
  const label = (i: number) =>
    slug === "quarterly"
      ? `Q${i + 1} · ${months[i * 3]}–${months[i * 3 + 2]}`
      : slug === "monthly"
        ? months[i]
        : slug === "weekly"
          ? `Week ${i + 1} · ${fmt(day(year, Math.max(0, i * 7 - ((day(year, 0).getUTCDay() + 6) % 7))))}`
          : slug === "daily-life"
            ? fmt(day(year, i))
            : String(year);
  return (
    <>
      <div className="planner-period">
        <button disabled={period === 0} onClick={() => setPeriod((p) => p - 1)}>
          ←
        </button>
        <select
          aria-label="Select planner period"
          value={period}
          onChange={(e) => setPeriod(Number(e.target.value))}
        >
          {Array.from({ length: count }, (_, i) => (
            <option key={i} value={i}>
              {label(i)}
            </option>
          ))}
        </select>
        <button
          disabled={period === count - 1}
          onClick={() => setPeriod((p) => p + 1)}
        >
          →
        </button>
      </div>
      <PlannerPage
        key={`${year}:${slug}:${period}`}
        {...{ slug, year, period }}
        periodLabel={label(period)}
      />
    </>
  );
}
function PlannerPage({
  slug,
  year,
  period,
  periodLabel,
}: {
  slug: string;
  year: number;
  period: number;
  periodLabel: string;
}) {
  const spec = specs[slug as keyof typeof specs] as {
    ratio: number;
    fields: Field[];
  };
  const [values, set, ready] = usePersisted<Values>(
    `planner:v1:${slug}:${period}`,
    {},
  );
  const [active, setActive] = useState<Field | null>(null);
  const [draft, setDraft] = useState("");
  const [notice, setNotice] = useState("");
  const put = (k: string, v: string | boolean) =>
    set((old) => ({ ...old, [k]: v }));
  const open = (f: Field) => {
    setDraft(String(values[f.label] ?? ""));
    setActive(f);
  };
  const staticText = (f: Field) =>
    f.kind === "year"
      ? String(year)
      : f.kind === "period"
        ? periodLabel
        : f.kind === "quartermonth"
          ? months[period * 3 + (f.month ?? 0)]
          : f.kind === "weekday"
            ? day(year, period).toLocaleDateString("en-GB", {
                weekday: "long",
                timeZone: "UTC",
              })
            : f.kind === "dates"
              ? slug === "quarterly"
                ? `${fmt(new Date(Date.UTC(year, period * 3, 1)))} – ${fmt(new Date(Date.UTC(year, period * 3 + 3, 0)))}`
                : fmt(day(year, period))
              : null;
  const { state, rows, today } = useReading();
  const base = year + "-01-01";
  const first =
    slug === "weekly"
      ? shift(base, period * 7 - ((day(year, 0).getUTCDay() + 6) % 7))
      : slug === "monthly"
        ? year + "-" + String(period + 1).padStart(2, "0") + "-01"
        : slug === "daily-life"
          ? shift(base, period)
          : base;
  const last = range(
    first,
    slug === "monthly"
      ? "month"
      : slug === "weekly"
        ? "week"
        : slug === "daily-life"
          ? "day"
          : "year",
  )[1];
  const marked = new Set(state?.prefs.planner ? rows.map((x) => x.day) : []);
  const met = (slot: string, date: string) =>
    !!state?.prefs.mappings.some(
      (m) => m.slot === slot && contribution(rows, date, m) >= m.target,
    );
  const goal = (slot: string) =>
    slug === "goals" &&
    met(slot, today >= base && today <= last ? today : last);
  const habit = (label: string, i: number) =>
    shift(first, i) <= last &&
    met(slug === "monthly" ? "Monthly habit tracker" : label, shift(first, i));
  const calendar = (m: number, small: boolean) => {
    const start = new Date(Date.UTC(year, m, 1)).getUTCDay(),
      length = new Date(Date.UTC(year, m + 1, 0)).getUTCDate();
    return (
      <div className={"planner-calendar " + (small ? "mini" : "")}>
        <strong>{months[m]}</strong>
        <div className="planner-calendar-grid">
          {["S", "M", "T", "W", "T", "F", "S"].map((s, i) => (
            <span key={"h" + i}>{s}</span>
          ))}
          {Array.from({ length: 42 }, (_, i) => {
            const d = i - start + 1;
            return d > 0 && d <= length ? (
              <button
                key={i}
                className={
                  marked.has(
                    new Date(Date.UTC(year, m, d)).toISOString().slice(0, 10),
                  )
                    ? "bl-mark"
                    : ""
                }
                disabled={!ready}
                onClick={() =>
                  open({
                    label: `${months[m]} ${d} notes`,
                    bookDate: new Date(Date.UTC(year, m, d))
                      .toISOString()
                      .slice(0, 10),
                    kind: "area",
                    x: 0,
                    y: 0,
                    w: 0,
                    h: 0,
                  })
                }
              >
                {d}
                {values[`${months[m]} ${d} notes`] ? <b>•</b> : null}
              </button>
            ) : (
              <span key={i} />
            );
          })}
        </div>
      </div>
    );
  };
  return (
    <>
      <ReadingPeriod
        key={first}
        from={first}
        to={last}
        goals={slug === "goals"}
      />
      <div className="illustrated-planner" style={{ aspectRatio: spec.ratio }}>
        <img
          src={`/art/planners/${slug}.webp`}
          alt={`${slug} illustrated journal template`}
          draggable={false}
        />
        {spec.fields.map((f, i) => {
          const style = {
            left: `${f.x}%`,
            top: `${f.y}%`,
            width: `${f.w}%`,
            height: `${f.h}%`,
          };
          const fixed = staticText(f);
          return (
            <div key={i} className="planner-overlay" style={style}>
              {fixed !== null ? (
                <span className="planner-fixed">{fixed}</span>
              ) : f.kind === "calendar" ? (
                calendar(
                  f.month === -1 ? period : (f.month ?? 0),
                  slug === "annual",
                )
              ) : f.kind === "check" ? (
                <button
                  className={
                    "planner-check " +
                    (values[f.label] || goal(f.label) ? "checked" : "")
                  }
                  aria-label={
                    f.label + (goal(f.label) ? " · Booklynn target met" : "")
                  }
                  aria-pressed={!!values[f.label] || goal(f.label)}
                  disabled={!ready}
                  onClick={() => put(f.label, !values[f.label])}
                >
                  {values[f.label] ? "✓" : ""}
                </button>
              ) : (
                <button
                  className={
                    "planner-write " + (values[f.label] ? "filled" : "")
                  }
                  aria-label={`Edit ${f.label}`}
                  disabled={!ready}
                  onClick={() => open(f)}
                >
                  {typeof values[f.label] === "string" ? values[f.label] : ""}
                </button>
              )}
            </div>
          );
        })}
      </div>
      <div className="planner-period">
        <button
          disabled={!ready}
          onClick={() => setNotice("Changes queued for local saving ♡")}
        >
          Save page
        </button>
        <span role="status">
          {notice ||
            (!ready ? "Loading…" : "Changes save automatically on this device")}
        </span>
      </div>
      {active && (
        <div
          className="planner-modal"
          role="dialog"
          aria-modal="true"
          aria-label={active.label}
        >
          <div className="planner-editor">
            <h2>{active.label}</h2>
            {active.bookDate && marked.has(active.bookDate) && (
              <ReadingPeriod
                key={active.bookDate}
                from={active.bookDate}
                to={active.bookDate}
              />
            )}
            {["habits", "water", "moods", "mood", "meals"].includes(
              active.kind,
            ) ? (
              <>
                <textarea
                  aria-label="Tracker notes or habit names"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  rows={3}
                />
                <div className="planner-tracker">
                  {Array.from(
                    {
                      length:
                        active.kind === "water"
                          ? slug === "daily-life"
                            ? 42
                            : 7
                          : active.kind === "mood"
                            ? 5
                            : active.kind === "moods"
                              ? new Date(
                                  Date.UTC(year, period + 1, 0),
                                ).getUTCDate()
                              : active.kind === "meals"
                                ? 7
                                : slug === "annual"
                                  ? 366
                                  : slug === "quarterly"
                                    ? 92
                                    : slug === "monthly"
                                      ? 31
                                      : 35,
                    },
                    (_, i) =>
                      active.kind === "meals" ? (
                        <input
                          key={i}
                          aria-label={`Meal day ${i + 1}`}
                          value={String(values[`${active.label}:${i}`] ?? "")}
                          onChange={(e) =>
                            put(`${active.label}:${i}`, e.target.value)
                          }
                        />
                      ) : (
                        <button
                          key={i}
                          title={
                            active.kind === "habits" && habit(active.label, i)
                              ? "Booklynn target met"
                              : undefined
                          }
                          aria-pressed={
                            (active.kind === "habits" &&
                              habit(active.label, i)) ||
                            !!values[`${active.label}:${i}`]
                          }
                          onClick={() =>
                            put(
                              `${active.label}:${i}`,
                              !values[`${active.label}:${i}`],
                            )
                          }
                        >
                          {values[`${active.label}:${i}`]
                            ? "♥"
                            : active.kind === "habits" && habit(active.label, i)
                              ? "✓"
                              : i + 1}
                        </button>
                      ),
                  )}
                </div>
              </>
            ) : active.kind === "number" ? (
              <input
                type="number"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
              />
            ) : (
              <textarea
                autoFocus
                rows={8}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                aria-label={active.label}
              />
            )}
            <div className="planner-period">
              <button onClick={() => setActive(null)}>Close</button>
              <button
                onClick={() => {
                  put(active.label, draft);
                  setActive(null);
                }}
              >
                Save ♡
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
