// Read-only access to Beanville's PUBLIC endpoints (the same ones xrplhome.io calls without signing in).
// No logins, no wallet auth, no writes. Every response is cached on the phone to keep request volume low.
import RNAsyncStorage from '@react-native-async-storage/async-storage';
import { IS_XAPP } from './xapp';

// Persistence for the public-feed cache:
//   * Inside Xaman (IS_XAPP): memory only. Xaman asks xApps not to use localStorage/cookies for user data; the language
//     pick is the only stored preference and lives in Xaman's userstore (see src/i18n + src/xapp.ts).
//   * Outside Xaman (native app and a normal browser): AsyncStorage (localStorage on web) under `bv:` keys.
const NOSTORE = { getItem: async (_k: string) => null as string | null, setItem: async (_k: string, _v: string) => {} };
const AsyncStorage = IS_XAPP ? NOSTORE : RNAsyncStorage;
const persistFeed = (key: string, val: string) => { if (!IS_XAPP) AsyncStorage.setItem(key, val).catch(() => {}); };

export const LAB = 'https://us-central1-dood-rewards-16760.cloudfunctions.net/labApi';
// EXPO_PUBLIC_API_BASE lets the web preview point at a local proxy (the API only allows CORS from xrplhome.io).
export const API = process.env.EXPO_PUBLIC_API_BASE || `${LAB}/api`;
// Preview-only: EXPO_PUBLIC_API_SNAPSHOT=1 reads bundled JSON snapshots (./snapshot/bean_xxx.json) instead of the live API, because the live API only
// allows CORS from xrplhome.io. The package for xrplhome.io is built WITHOUT this and talks to the live public API.
const SNAPSHOT = process.env.EXPO_PUBLIC_API_SNAPSHOT === '1';
const feedUrl = (path: string) => (SNAPSHOT ? `./snapshot/${('bean' + path.replace(/^\/bean/, '')).replace(/[^\w.-]+/g, '_')}.json` : `${API}${path}`);
export const SITE = 'https://xrplhome.io';

// Real xrplhome.io pages (each one checked to exist; unknown paths 404 on the site). Bean Buddy never does anything
// with money or a wallet itself: every action opens one of these in the browser.
export const PAGES = {
  mint: { label: 'Mint', icon: '🫘', url: `${SITE}/bean-machine/` },
  play: { label: 'Play (Midway)', icon: '🎰', url: `${SITE}/bean-machine/casino-hub.html` },
  vote: { label: 'Vote in the Parade', icon: '🎺', url: `${SITE}/bean-machine/field-day.html#paradeCard` },
  hour: { label: 'Field Day Hour', icon: '🎪', url: `${SITE}/bean-machine/field-day.html#hourCard` },
  shop: { label: 'Trait Shop', icon: '🛍️', url: `${SITE}/bean-machine/shop.html` },
  workbench: { label: 'Workbench (swap & dress)', icon: '🛠️', url: `${SITE}/bean-machine/workbench.html` },
  sweeps: { label: 'Bean Sweeps', icon: '🎟️', url: `${SITE}/bean-machine/census.html#v=sweeps` },
  townHall: { label: 'Town Hall', icon: '🏛️', url: `${SITE}/bean-machine/town-hall.html` },
  auctions: { label: 'Auctions (XRPL Home art)', icon: '🔨', url: `${SITE}/auctions.html` },
} as const;
export type PageKey = keyof typeof PAGES;
/** Link a feed item's `go` value (e.g. "field-day.html#paradeCard") to the real site page. */
export const goUrl = (go?: string | null) => (go ? `${SITE}/bean-machine/${go.replace(/^\//, '')}` : undefined);

export const CHRIS_HOME_ID = '00181B58D1D398529A7DFB1A5730F555D4287B0A354A680C57C1BD1A06363380';

const MIN = 60_000;
export const TTL = { short: 5 * MIN, medium: 15 * MIN, long: 6 * 60 * MIN };
// Never re-hit the same endpoint more often than this, even on pull-to-refresh.
const MIN_GAP = 60_000;

type Entry = { at: number; data: any };
const mem = new Map<string, Entry>();
const inflight = new Map<string, Promise<any>>();

async function readCache(key: string): Promise<Entry | null> {
  if (mem.has(key)) return mem.get(key)!;
  try {
    const raw = await AsyncStorage.getItem('bv:' + key);
    if (raw) { const e = JSON.parse(raw) as Entry; mem.set(key, e); return e; }
  } catch {}
  return null;
}

export async function get<T = any>(path: string, ttl = TTL.medium, force = false): Promise<T> {
  const cached = await readCache(path);
  const age = cached ? Date.now() - cached.at : Infinity;
  if (cached && (age < ttl && !force || age < MIN_GAP)) return cached.data;
  if (inflight.has(path)) return inflight.get(path)!;
  const p = (async () => {
    try {
      const ctl = new AbortController();
      const t = setTimeout(() => ctl.abort(), 25_000);
      const res = await fetch(feedUrl(path), { signal: ctl.signal, headers: { Accept: 'application/json' } });
      clearTimeout(t);
      const j = await res.json();
      if (!res.ok || j.ok === false) throw new Error(j.message || `HTTP ${res.status}`);
      const e = { at: Date.now(), data: j };
      mem.set(path, e);
      persistFeed('bv:' + path, JSON.stringify(e));
      return j;
    } catch (err) {
      if (cached) return cached.data; // stale is better than nothing
      throw err;
    } finally { inflight.delete(path); }
  })();
  inflight.set(path, p);
  return p;
}

export function cachedAt(path: string): number | null { return mem.get(path)?.at ?? null; }

export const ipfs = (uri?: string | null) =>
  uri && uri.startsWith('ipfs://') ? `${LAB}/api/lab/ipfs/${uri.slice(7).replace(/^ipfs\//, '')}` : uri || undefined;
export const shopArt = (itemId: string) => `${LAB}/api/bean/shop/art/${encodeURIComponent(itemId)}`;
export const traitPic = (hash: string) => `${SITE}/bean-machine/img/traits/${hash}.webp`;
export const yardArt = (p?: string | null) => (p ? `${LAB}/api${p}` : undefined);
export const nftLink = (id: string) => `https://livenet.xrpl.org/nft/${id}`;

// ---------- types (only the fields we use) ----------
export type BeanLite = { nftokenId: string; number: number; imageUri?: string; family: string; name: string; named?: boolean; sealBroken?: boolean };
export type CensusBean = BeanLite & { look: number[]; score: number; rank: number; bornScore: number; bornRank: number };
export type Trait = { id: string; slot: string; name: string; tier: string; live?: number; closet?: number; roasted?: number; retired?: number | boolean; pool?: string };
export type Slot = { id: string; label: string; required?: boolean };
export type Family = { id: string; name: string; motto?: string };
