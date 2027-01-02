export const categories = [
  "reading",
  "listening",
  "readingDuration",
  "listeningDuration",
  "pages",
  "progress",
  "completion",
  "streaks",
  "goals",
  "metadata",
  "shelf",
  "status",
  "reviews",
  "ratings",
  "favourites",
  "challenges",
  "highlights",
  "annotations",
  "notes",
  "journal",
  "voice",
];
export const metrics = [
  "reading",
  "listening",
  "total",
  "pages",
  "books",
  "streak",
];
export const periods = ["day", "week", "month", "year"];
export const uuid = (x: unknown) =>
  typeof x === "string" &&
  /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(x);
export function check(ok: unknown, reason = "invalid_payload"): asserts ok {
  if (!ok) throw new Error(reason);
}
export type Obj = Record<string, unknown>;
export function keys(o: unknown, fields: string): asserts o is Obj {
  check(
    o &&
      typeof o === "object" &&
      !Array.isArray(o) &&
      Object.keys(o).every(
        (k) => k.length > 0 && fields.split(" ").includes(k),
      ),
  );
}
const date = (x: unknown): x is string =>
  typeof x === "string" &&
  /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{3})?Z$/.test(x) &&
  Number.isFinite(Date.parse(x)) &&
  new Date(x).toISOString() === x.replace(/(\d\d:\d\d:\d\d)Z$/, "$1.000Z");
const int = (x: unknown, max = 2147483647): x is number =>
  typeof x === "number" && Number.isInteger(x) && x >= 0 && x <= max;
function safe(x: unknown, max = 240) {
  return (
    typeof x === "string" &&
    x.trim().length > 0 &&
    x.length <= max &&
    [...x].every((ch) => ch.charCodeAt(0) >= 32 || "\n\r\t".includes(ch)) &&
    !/(?:content:|file:|data:|https?:|bearer\s|[a-z]:[\\/]|(?:^|\s)\/|\\|[a-z0-9+/_=-]{100,})/i.test(
      x,
    )
  );
}
export function preferences(p: Obj) {
  keys(p, "zone history permissions prefs");
  check(
    typeof p.history === "number" &&
      [0, 1, 7, 30, 90].includes(p.history) &&
      Array.isArray(p.permissions) &&
      p.permissions.length <= categories.length &&
      p.permissions.every((x: string) => categories.includes(x)),
  );
  zone(p.zone);
  const f = p.prefs;
  keys(f, "planner widget journal mappings");
  for (const k of ["planner", "widget", "journal"])
    check(typeof f[k] === "boolean");
  check(Array.isArray(f.mappings) && f.mappings.length <= 32);
  for (const m of f.mappings) {
    keys(m, "name metric period target slot");
    check(
      safe(m.name, 80) &&
        typeof m.metric === "string" &&
        typeof m.period === "string" &&
        metrics.includes(m.metric) &&
        periods.includes(m.period) &&
        int(m.target, 1000000) &&
        m.target > 0 &&
        typeof m.slot === "string" &&
        m.slot.length < 120,
    );
  }
}
export function zone(z: unknown) {
  check(
    typeof z === "string" && /^[A-Za-z_+-]+(?:\/[A-Za-z0-9_+-]+)*$/.test(z),
  );
  try {
    new Intl.DateTimeFormat("en", { timeZone: z });
  } catch {
    check(false);
  }
}
// kind, permission, allowed fields, mandatory fields
const rules: Record<string, string[]> = {
  "reading.progress.updated": [
    "readingProgress",
    "progress",
    "progress",
    "progress",
  ],
  "audiobook.progress.updated": [
    "audioProgress",
    "progress",
    "progress",
    "progress",
  ],
  "pages.read.updated": ["pages", "pages", "pages", "pages"],
  "book.completed": ["completion", "completion", "completed", "completed"],
  "audiobook.completed": ["completion", "completion", "completed", "completed"],
  "book.added": ["book", "shelf", "", ""],
  "book.metadata.updated": ["book", "metadata", "", ""],
  "book.removed": ["book", "shelf", "", ""],
  "reading.status.changed": ["status", "status", "status", "status"],
  "favourite.changed": ["favourite", "favourites", "favourite", "favourite"],
  "goal.upserted": [
    "goal",
    "goals",
    "metric target period achieved",
    "metric target period",
  ],
  "goal.achieved": [
    "goal",
    "goals",
    "metric target period achieved",
    "metric target period achieved",
  ],
  "streak.updated": ["streak", "streaks", "days", "days"],
  "milestone.achieved": ["milestone", "streaks", "label", "label"],
  "challenge.upserted": ["challenge", "challenges", "label", "label"],
  "rating.upserted": ["rating", "ratings", "rating", "rating"],
  "illustratedReview.deleted": ["illustratedReview", "reviews", "", ""],
  "review.deleted": ["review", "reviews", "", ""],
  "voice.deleted": ["voice", "voice", "", ""],
  "highlight.deleted": ["highlight", "highlights", "", ""],
  "annotation.deleted": ["annotation", "annotations", "", ""],
  "note.deleted": ["note", "notes", "", ""],
  "reflection.deleted": ["reflection", "journal", "", ""],
  "illustratedReview.upserted": [
    "illustratedReview",
    "reviews",
    "text",
    "text",
  ],
  "review.upserted": ["review", "reviews", "text", "text"],
  "highlight.upserted": ["highlight", "highlights", "text", "text"],
  "annotation.upserted": ["annotation", "annotations", "text", "text"],
  "note.upserted": ["note", "notes", "text", "text"],
  "reflection.upserted": ["reflection", "journal", "text", "text"],
  "voice.metadata.upserted": [
    "voice",
    "voice",
    "label seconds",
    "label seconds",
  ],
};
export function event(b: Obj) {
  keys(
    b,
    "eventId type version source account connectionId recordId occurredAt createdAt revision payload",
  );
  check(b.version === 1, "unsupported_version");
  check(
    b.source === "booklynn" &&
      [b.account, b.connectionId, b.recordId, b.eventId].every(uuid) &&
      date(b.occurredAt) &&
      date(b.createdAt) &&
      Date.parse(b.createdAt) >= Date.parse(b.occurredAt) &&
      Date.parse(b.createdAt) <= Date.now() + 300000 &&
      typeof b.revision === "number" &&
      Number.isSafeInteger(b.revision) &&
      b.revision > 0,
  );
  const t = b.type,
    d = b.payload;
  check(typeof t === "string");
  const session =
    /^(reading|listening)\.session\.(started|updated|completed|corrected|deleted)$/.exec(
      t,
    );
  const removed = t.endsWith(".deleted") || t === "book.removed";
  check(session || Object.hasOwn(rules, t));
  const [kind, perm, optional, must] = session
    ? [session[1], session[1], "end activeSeconds pages progress", ""]
    : rules[t];
  const required = [perm];
  keys(d, removed ? "" : "bookId title author cover " + optional);
  if (!removed) {
    for (const field of must.split(" ").filter(Boolean))
      check(Object.hasOwn(d, field));
    if (!["streak", "milestone", "goal", "challenge"].includes(kind))
      check(uuid(d.bookId));
    if ("bookId" in d) check(uuid(d.bookId));
    if (
      [
        "book",
        "completion",
        "status",
        "favourite",
        "readingProgress",
        "audioProgress",
        "rating",
      ].includes(kind)
    )
      check(d.bookId === b.recordId);
    for (const f of ["title", "author", "label", "text"])
      if (f in d) check(safe(d[f], f === "text" ? 4000 : 240));
    if ("cover" in d) {
      check(typeof d.cover === "string");
      const cover = d.cover;
      const publicCover = /^https:\/\/covers\.openlibrary\.org\/b\/(isbn|id)\/[0-9X]{1,16}-[SML]\.jpg$/.test(cover);
      if (!publicCover) {
        check(cover.length <= 90000 && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(cover));
        const bytes = atob(cover.slice("data:image/jpeg;base64,".length));
        check(bytes.length >= 4 && bytes.charCodeAt(0) === 255 && bytes.charCodeAt(1) === 216 &&
          bytes.charCodeAt(2) === 255 && bytes.charCodeAt(bytes.length - 2) === 255 &&
          bytes.charCodeAt(bytes.length - 1) === 217);
      }
    }
    if ("title" in d || "author" in d || "cover" in d)
      required.push("metadata");
    if ("pages" in d) {
      check(int(d.pages, 100000) && kind !== "listening");
      required.push("pages");
    }
    if ("progress" in d) {
      check(
        typeof d.progress === "number" && d.progress >= 0 && d.progress <= 100,
      );
      required.push("progress");
    }
    for (const f of ["completed", "favourite", "achieved"])
      if (f in d) check(typeof d[f] === "boolean");
    for (const f of ["days", "seconds", "target"]) if (f in d) check(int(d[f]));
    if (kind === "goal")
      check(
        typeof d.metric === "string" &&
          typeof d.period === "string" &&
          int(d.target) &&
          d.target > 0 &&
          metrics.includes(d.metric) &&
          periods.includes(d.period),
      );
    if (kind === "status")
      check(
        typeof d.status === "string" &&
          ["reading", "finished", "paused", "planned", "abandoned"].includes(
            d.status,
          ),
      );
    if (kind === "rating")
      check(typeof d.rating === "number" && d.rating >= 0 && d.rating <= 5);
    if (session) {
      d.final = ["completed", "corrected"].includes(session[2]);
      if (d.final || "end" in d || "activeSeconds" in d) {
        check(date(d.end));
        const elapsed = (Date.parse(d.end) - Date.parse(b.occurredAt)) / 1000;
        check(
          date(d.end) &&
            Date.parse(d.end) <= Date.parse(b.createdAt) &&
            elapsed >= 0 &&
            elapsed <= 604800 &&
            Date.parse(d.end) <= Date.now() + 300000,
        );
        if ("activeSeconds" in d) {
          check(int(d.activeSeconds, Math.floor(elapsed)));
          required.push(kind + "Duration");
        }
      }
    }
  }
  return {
    account: b.account,
    connectionId: b.connectionId,
    eventId: b.eventId,
    recordId: b.recordId,
    occurredAt: b.occurredAt,
    revision: b.revision,
    kind,
    removed,
    data: d,
    required,
  };
}
