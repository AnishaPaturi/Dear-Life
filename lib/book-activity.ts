export type Activity = {
  account: string;
  rid: string;
  kind: string;
  occurred: string;
  data: Record<string, any>;
};
export type Mapping = {
  name: string;
  metric: string;
  period: string;
  target: number;
  slot: string;
};
export type Slice = Activity & {
  day: string;
  seconds: number;
  pages: number;
  start: number;
};
const formatters = new Map<string, Intl.DateTimeFormat>();
export function day(ms: number, zone: string) {
  let f = formatters.get(zone);
  if (!f) {
    f = new Intl.DateTimeFormat("sv-SE", {
      timeZone: zone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
    formatters.set(zone, f);
  }
  return f.format(ms);
}
export function shift(key: string, offset: number) {
  return new Date(Date.parse(key) + offset * 86400000)
    .toISOString()
    .slice(0, 10);
}
export function range(key: string, period: string) {
  if (period === "year")
    return [key.slice(0, 4) + "-01-01", key.slice(0, 4) + "-12-31"];
  if (period === "month")
    return [
      key.slice(0, 7) + "-01",
      new Date(Date.UTC(+key.slice(0, 4), +key.slice(5, 7), 0))
        .toISOString()
        .slice(0, 10),
    ];
  if (period === "week") {
    const start = shift(key, -((new Date(key).getUTCDay() + 6) % 7));
    return [start, shift(start, 6)];
  }
  return [key, key];
}
export function project(records: Activity[], zone: string) {
  const rows: Slice[] = [];
  const books = new Map(
    records
      .filter((r) => r.kind === "book")
      .map((r) => [r.account + r.rid, r.data]),
  );
  for (const row of records) {
    const d = row.data;
    const session = ["reading", "listening"].includes(row.kind);
    if (session ? !d.final : !(row.kind === "completion" && d.completed))
      continue;
    const initial = Date.parse(row.occurred),
      end = session ? Date.parse(d.end) : initial;
    let start = initial;
    do {
      const key = day(start, zone);
      let stop = end;
      if (end > start && day(end - 1, zone) !== key) {
        let lo = start,
          hi = end;
        while (hi - lo > 1) {
          const mid = Math.floor((lo + hi) / 2);
          if (day(mid, zone) === key) lo = mid;
          else hi = mid;
        }
        stop = hi;
      }
      const portion = (n: number) =>
        end === initial
          ? n
          : Math.round((n * (stop - initial)) / (end - initial)) -
            Math.round((n * (start - initial)) / (end - initial));
      rows.push({
        ...row,
        data: { ...books.get(row.account + d.bookId), ...d },
        day: key,
        seconds: portion(d.activeSeconds || 0),
        pages: portion(d.pages || 0),
        start,
      });
      start = stop;
    } while (start < end);
  }
  return rows.sort((a, b) => b.start - a.start);
}
export function totals(rows: Slice[], from: string, to: string) {
  const list = rows.filter((x) => x.day >= from && x.day <= to);
  const time = (kind: string) =>
    list.reduce((n, x) => n + (x.kind === kind ? x.seconds : 0), 0) / 60;
  const reading = time("reading"),
    listening = time("listening");
  const active = new Set(
    rows.filter((x) => x.seconds || x.pages).map((x) => x.day),
  );
  let streak = 0;
  for (let d = to; active.has(d); d = shift(d, -1)) streak++;
  const count = new Set(
    list.filter((x) => x.kind === "reading").map((x) => x.account + x.rid),
  ).size;
  return {
    reading,
    listening,
    total: reading + listening,
    books: list.filter((x) => x.kind === "completion").length,
    pages: list.reduce((n, x) => n + x.pages, 0),
    streak,
    average: count ? reading / count : 0,
    days: new Set(list.filter((x) => x.seconds || x.pages).map((x) => x.day))
      .size,
  };
}
export function contribution(rows: Slice[], key: string, m: Mapping) {
  const [start, end] = range(key, m.period);
  const sums = totals(rows, start, m.metric === "streak" ? key : end);
  return sums[m.metric as keyof typeof sums] || 0;
}
