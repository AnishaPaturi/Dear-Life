import { get, set, del } from "idb-keyval";
import { CoverConfig, DEFAULT_COVER } from "./cover-config";
const KEY = "cover:v1";
// IndexedDB is the offline source of truth; cloud sync (PostgreSQL) plugs in behind this interface in a later stage.
export async function loadCover(): Promise<CoverConfig> {
  try { return (await get<CoverConfig>(KEY)) ?? DEFAULT_COVER; } catch { return DEFAULT_COVER; }
}
export async function saveCover(c: CoverConfig) { try { await set(KEY, c); } catch { /* quota/private mode */ } }
export async function resetCover() { try { await del(KEY); } catch {} return DEFAULT_COVER; }
