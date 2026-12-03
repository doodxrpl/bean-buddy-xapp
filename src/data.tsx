import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { get, SITE, TTL, traitPic, shopArt, CensusBean, BeanLite, Trait, Slot, Family } from './api';
import { t } from './i18n';

export type Look = { slot: Slot; trait: Trait | null }[];
type Data = {
  ready: boolean; error: string | null; at: number | null;
  slots: Slot[]; traits: Map<string, Trait>; families: Family[];
  beans: CensusBean[]; byId: Map<string, CensusBean>; living: number; ranked: number;
  totals: any; art: Record<string, string>;
  // Extra public feeds (load without blocking `ready`): /status (BEANs minted = revealed), /town (living BEANs), /odds (per-trait mint odds)
  status: any | null; townLiving: number | null; townById: Map<string, BeanLite>; mains: Map<string, string>; homeOfBean: Map<string, { id: string; name: string }>;
  oddsOf: (traitId: string) => number | null; blankOdds: (slotId: string) => number | null;
  lookOf: (b: CensusBean) => Look; traitImg: (id: string) => string | undefined;
  refresh: () => Promise<void>;
};
const Ctx = createContext<Data | null>(null);
export const useBeanville = () => useContext(Ctx)!;

async function fetchPrizeArt(): Promise<Record<string, string>> {
  try { const r = await fetch(`${SITE}/bean-machine/img/traits/prize-art.json`); return (await r.json()).art || {}; } catch { return {}; }
}

export function DataProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<any>({ ready: false, error: null });
  const load = useCallback(async (force = false) => {
    try {
      const [cb, census, catalog, library, prize] = await Promise.all([
        get('/bean/census/beans', TTL.short, force), get('/bean/census', TTL.short, force),
        get('/bean/catalog', TTL.long, force), get('/bean/library', TTL.long, force).catch(() => null), fetchPrizeArt(),
      ]);
      const traits = new Map<string, Trait>();
      for (const t of catalog.catalog.traits) traits.set(t.id, { ...t });
      for (const t of census.census.traits) traits.set(t.id, { ...(traits.get(t.id) || {}), ...t });
      const B = cb.beans;
      const list: CensusBean[] = B.list.map((b: any) => ({ ...b, name: b.name || `BEAN #${String(b.number).padStart(4, '0')}`, nftokenId: String(b.nftokenId).toUpperCase() }));
      setState({
        ready: true, error: null, at: Date.parse(B.at) || Date.now(),
        slotIds: B.slots as string[], traitIds: B.traits as string[],
        slots: census.census.slots as Slot[], traits, families: catalog.catalog.families,
        beans: list, byId: new Map(list.map((b) => [b.nftokenId, b])), living: B.living, ranked: B.ranked,
        totals: census.census.totals, art: { ...(prize || {}), ...((library && library.library.art) || {}) },
      });
    } catch (e: any) {
      setState((s: any) => ({ ...s, error: e?.message || t('err.beanville') }));
    }
  }, []);
  useEffect(() => { load(); }, [load]);
  const [extra, setExtra] = useState<{ status: any; town: any; odds: any }>({ status: null, town: null, odds: null });
  useEffect(() => {
    (async () => {
      const [st, tw, od] = await Promise.all([
        get('/bean/status', TTL.short).catch(() => null), get('/bean/town', TTL.medium).catch(() => null), get('/bean/odds', TTL.long).catch(() => null),
      ]);
      setExtra({ status: st, town: tw, odds: od?.odds || null });
    })();
  }, []);

  const value = useMemo<Data>(() => {
    const slotsById = new Map<string, Slot>((state.slots || []).map((s: Slot) => [s.id, s]));
    const mains = new Map<string, string>(); const homeOfBean = new Map<string, { id: string; name: string }>();
    for (const h of extra.town?.homes || []) {
      if (h.main?.nftokenId) mains.set(String(h.main.nftokenId).toUpperCase(), h.name);
      for (const b of [h.main, ...(h.others || [])]) if (b?.nftokenId) homeOfBean.set(String(b.nftokenId).toUpperCase(), { id: h.id, name: h.name });
    }
    const odds = extra.odds as Record<string, { none: number; traits: Record<string, number> }> | null;
    return {
      ...state,
      townById: new Map<string, BeanLite>((extra.town?.beans || []).map((b: any) => [String(b.nftokenId).toUpperCase(), b])),
      status: extra.status, townLiving: extra.town?.beans ? extra.town.beans.length : null, mains, homeOfBean,
      oddsOf: (tid: string) => { const sl = tid.split('-')[0]; const v = odds?.[sl]?.traits?.[tid]; return v == null ? null : v; },
      blankOdds: (sid: string) => odds?.[sid]?.none ?? null,
      slots: state.slots || [], traits: state.traits || new Map(), families: state.families || [],
      beans: state.beans || [], byId: state.byId || new Map(), art: state.art || {},
      lookOf: (b: CensusBean) => (state.slotIds || []).map((sid: string, i: number) => {
        const idx = b.look?.[i];
        const tid = idx != null && idx >= 0 ? state.traitIds[idx] : null;
        return { slot: slotsById.get(sid) || { id: sid, label: sid }, trait: tid ? state.traits.get(tid) || { id: tid, slot: sid, name: tid, tier: '' } : null };
      }),
      traitImg: (id: string) => (state.art && state.art[id] ? traitPic(state.art[id]) : /-st[0-9a-f]+$/.test(id) ? shopArt(id) : undefined),
      refresh: () => load(true),
    };
  }, [state, load, extra]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
