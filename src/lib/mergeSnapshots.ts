/** JSON snapshot merge. Conflicts are reported; callers must not upload a conflicted result. */
export interface SnapshotMerge {
  value: unknown;
  conflicts: string[];
}
const missing = Symbol('missing');
type Missing = typeof missing;
const object = (v: unknown): v is Record<string, unknown> =>
  v !== null && typeof v === 'object' && !Array.isArray(v);
function equal(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((v, i) => equal(v, b[i]));
  if (object(a) && object(b)) {
    const keys = Object.keys(a);
    return keys.length === Object.keys(b).length && keys.every(k => Object.prototype.hasOwnProperty.call(b, k) && equal(a[k], b[k]));
  }
  return false;
}
function keyed(v: unknown): v is Array<Record<string, unknown> & { id: string }> {
  return Array.isArray(v) && v.every(x => object(x) && typeof x.id === 'string') &&
    new Set(v.map(x => x.id)).size === v.length;
}
export function mergeSnapshots(base: unknown, local: unknown, remote: unknown): SnapshotMerge {
  const conflicts: string[] = [];
  const child = (path: string, key: string) => path + '/' + key.replace(/~/g, '~0').replace(/\//g, '~1');
  const read = (o: Record<string, unknown>, k: string) => Object.prototype.hasOwnProperty.call(o, k) ? o[k] : missing;
  function merge(b: unknown, l: unknown, r: unknown, path: string): unknown | Missing {
    // Visit history is append-only; independent first visits must merge even without a base map.
    if ((path === '/dailyVisits' || path === '/settings/dailyVisits') && object(l) && object(r) &&
        Object.entries(l).concat(Object.entries(r)).every(([k,v]) => /^\d{4}-\d{2}-\d{2}$/.test(k) && v === true)) {
      return {...l,...r};
    }
    if (equal(l, r)) return l;
    if (equal(b, l)) return r;
    if (equal(b, r)) return l;
    if (object(b) && object(l) && object(r)) {
      const entries: Array<[string, unknown]> = [];
      for (const k of new Set([...Object.keys(b), ...Object.keys(l), ...Object.keys(r)])) {
        const v = merge(read(b,k), read(l,k), read(r,k), child(path,k));
        if (v !== missing) entries.push([k,v]);
      }
      return Object.fromEntries(entries);
    }
    if (keyed(b) && keyed(l) && keyed(r)) {
      const bm = new Map(b.map(x => [x.id,x]));
      const lm = new Map(l.map(x => [x.id,x]));
      const rm = new Map(r.map(x => [x.id,x]));
      // Preserve explicit reordering only when it is unambiguous.
      const common = b.map(x => x.id).filter(id => lm.has(id) && rm.has(id));
      const ls = l.map(x => x.id).filter(id => common.includes(id));
      const rs = r.map(x => x.id).filter(id => common.includes(id));
      if (!equal(ls,rs) && !equal(ls,common) && !equal(rs,common)) conflicts.push(path + '/@order');
      const order = !equal(ls,common) ? l : r;
      const ids = new Set([...order.map(x=>x.id), ...l.map(x=>x.id), ...r.map(x=>x.id)]);
      const out: unknown[] = [];
      for (const id of ids) {
        const v = merge(bm.get(id) ?? missing, lm.get(id) ?? missing, rm.get(id) ?? missing, child(path,id));
        if (v !== missing) out.push(v);
      }
      return out;
    }
    conflicts.push(path || '/');
    return l;
  }
  return { value: merge(base, local, remote, ''), conflicts };
}
