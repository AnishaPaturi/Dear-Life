"use client";
import { ReactNode, useEffect, useState } from "react";
import { uid, usePersisted } from "@/lib/db";

export type Instance<T> = { id: string; name: string; createdAt: string; data: T };
type Store<T> = { instances: Instance<T>[]; active: string };
/** Reusable-instance engine: every tracker can be duplicated with "+" while earlier instances (and their history) are preserved. */
export function InstanceTracker<T>({ storeKey, label, make, children }: { storeKey: string; label: string; make: () => T; children: (inst: Instance<T>, set: (u: (d: T) => T) => void) => ReactNode }) {
  const [store, setStore, ready] = usePersisted<Store<T>>(`trk:${storeKey}`, { instances: [], active: "" });
  const [renaming, setRenaming] = useState(false);
  const fresh = (n: number): Instance<T> => ({ id: uid(), name: `${label} ${n}`, createdAt: new Date().toISOString(), data: make() });
  useEffect(() => { if (ready && !store.instances.length) { const f = fresh(1); setStore({ instances: [f], active: f.id }); } }); // eslint-disable-line react-hooks/exhaustive-deps
  if (!ready || !store.instances.length) return <p className="saved">opening the page…</p>;
  const instances = store.instances;
  const cur = instances.find(i => i.id === store.active) ?? instances[0];
  const setData = (u: (d: T) => T) => setStore(s => ({ ...s, instances: s.instances.map(i => (i.id === cur.id ? { ...i, data: u(i.data) } : i)) }));
  return (
    <div>
      <div className="tabs" role="tablist" aria-label={`${label} instances`}>
        {instances.map(i => <button key={i.id} role="tab" aria-pressed={i.id === cur.id} onClick={() => setStore(s => ({ ...s, active: i.id }))}>{i.name}</button>)}
        <button className="plus" aria-label={`Start a new ${label}`} title={`New ${label}`} onClick={() => { const f = fresh(instances.length + 1); setStore(s => ({ instances: [...s.instances, f], active: f.id })); }}>+</button>
        <button onClick={() => setRenaming(r => !r)}>{renaming ? "done" : "rename"}</button>
      </div>
      {renaming && <label className="field"><span>Name</span><input type="text" value={cur.name} onChange={e => setStore(s => ({ ...s, instances: s.instances.map(i => (i.id === cur.id ? { ...i, name: e.target.value } : i)) }))} /></label>}
      <p className="saved" style={{ margin: "0 0 8px" }}>started {new Date(cur.createdAt).toLocaleDateString()}</p>
      {children(cur, setData)}
    </div>
  );
}
