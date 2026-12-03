// Small hooks for the public Beanville feeds (/parade, /fieldhour, /board, /midway, /arcade/*, /moved-away, /sets, /status).
// Same cached, rate-limited GET as everything else (src/api.ts). No auth, no writes.
import { useCallback, useEffect, useState } from 'react';
import { get, TTL } from './api';
import { t, dateTime } from './i18n';

export function useFeed<T = any>(path: string, ttl = TTL.short) {
  const [data, setData] = useState<T | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const load = useCallback(async (force = false) => {
    setBusy(true);
    try { setData(await get<T>(path, ttl, force)); setErr(null); } catch (e: any) { setErr(e?.message || t('err.reach')); }
    setBusy(false);
  }, [path, ttl]);
  useEffect(() => { load(); }, [load]);
  return { data, err, busy, reload: () => load(true) };
}

/** Re-renders every `ms` so countdowns tick. */
export function useNow(ms = 1000) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), ms); return () => clearInterval(t); }, [ms]);
  return now;
}

export function countdown(target: number, now = Date.now()) {
  let s = Math.max(0, Math.floor((target - now) / 1000));
  const d = Math.floor(s / 86400); s -= d * 86400;
  const h = Math.floor(s / 3600); s -= h * 3600;
  const m = Math.floor(s / 60); s -= m * 60;
  if (d > 0) return t('cd.dhm', { d, h, m });
  if (h > 0) return t('cd.hms', { h, m: String(m).padStart(2, '0'), s: String(s).padStart(2, '0') });
  return `${m}:${String(s).padStart(2, '0')}`;
}
export const when = (ms?: number | null) => (ms ? dateTime(ms) : '–');
export function ago(ms: number, now = Date.now()) {
  const m = Math.max(0, Math.floor((now - ms) / 60000));
  if (m < 1) return t('ago.now'); if (m < 60) return t('ago.min', { m });
  const h = Math.floor(m / 60); if (h < 48) return t('ago.h', { h });
  return t('ago.d', { d: Math.floor(h / 24) });
}

// ---- status helpers (rules: "BEANs minted" = /status revealed; "living BEANs" = /town beans) ----
export const mintOpen = (st: any) => !!st && st.enabled !== false && !(Array.isArray(st.paused) && st.paused.includes('mint'));
export const mintPriceXrp = (st: any) => (st && Number(st.priceDrops) > 0 ? String(Number(st.priceDrops) / 1e6) : null);
