import { openExternal } from '../links';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshControl, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import { get, TTL, shopArt, SITE } from '../api';
import { Card, Chip, H, Loading, Muted, TierTag, fmt, slotLabel, fs } from '../ui';
import { t, Key } from '../i18n';
import { C } from '../theme';

const STATES: { id: string; label: Key }[] = [{ id: 'live', label: 'shop.onSale' }, { id: 'sold_out', label: 'shop.soldOut' }, { id: 'all', label: 'shop.all' }];
const left = (ms: number) => { const m = Math.max(1, Math.round(ms / 60000)); const d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60); return d ? t('cd.dh', { d, h }) : h ? t('cd.hm', { h, m: m % 60 }) : t('cd.min', { m }); };
const picOf = (i: any) => shopArt(i.outfit?.original?.traitId || i.traitId || i.outfit?.pieces?.[0]?.traitId || i.id);

export default function ShopScreen() {
  const { width } = useWindowDimensions();
  const [shop, setShop] = useState<any>(null);
  const [err, setErr] = useState<string | null>(null);
  const [st, setSt] = useState('live');
  const [slot, setSlot] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const load = useCallback(async (force = false) => {
    try { setShop((await get('/bean/shop', TTL.short, force)).shop); setErr(null); } catch (e: any) { setErr(e?.message || t('shop.err')); }
  }, []);
  useEffect(() => { load(); }, [load]);
  const items = useMemo(() => {
    const all = [...(shop?.items || []), ...(shop?.secondhand || []).map((i: any) => ({ ...i, secondhand: true }))];
    return all.filter((i) => (st === 'all' || i.state === st || (st === 'live' && i.secondhand)) && (!slot || i.slot === slot));
  }, [shop, st, slot]);
  if (!shop) return <Loading error={err} onRetry={() => load(true)} />;
  const slots = [...new Set<string>((shop.items || []).map((i: any) => i.slotLabel))];
  const cols = width > 700 ? 3 : 2;
  const w = Math.floor((width - 24) / cols) - 8;
  const now = Date.now();
  return (
    <ScrollView contentContainerStyle={{ padding: 12, paddingBottom: 40 }}
      refreshControl={<RefreshControl refreshing={busy} onRefresh={async () => { setBusy(true); await load(true); setBusy(false); }} />}>
      <H>{t('shop.title')} {shop.open ? '' : t('shop.closed')}</H>
      <Muted>{t('shop.note')}</Muted>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 }}>
        {STATES.map((x) => <Chip key={x.id} label={t(x.label)} active={st === x.id} onPress={() => setSt(x.id)} />)}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        <Chip label={t('shop.anySlot')} active={!slot} onPress={() => setSlot(null)} />
        {slots.map((l) => { const id = shop.items.find((i: any) => i.slotLabel === l)?.slot; return <Chip key={l} label={slotLabel(id, l)} active={slot === id} onPress={() => setSlot(slot === id ? null : id)} />; })}
      </View>
      <Muted>{t('shop.items', { n: items.length })}</Muted>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 6, gap: 8 }}>
        {items.map((i: any) => (
          <Card key={i.id} style={{ width: w, padding: 8, marginBottom: 0 }}>
            <Image source={picOf(i)} style={{ width: '100%', aspectRatio: 1, borderRadius: 10, backgroundColor: C.well }} contentFit="contain" cachePolicy="disk" />
            <Text numberOfLines={1} style={{ fontWeight: '800', color: C.ink, marginTop: 6, fontSize: fs(16)}}>{i.name}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' }}><Muted style={{ fontSize: fs(12) }}>{slotLabel(i.slot, i.slotLabel)}</Muted><TierTag tier={i.tier} /></View>
            <Text style={{ fontWeight: '900', color: C.bean, fontSize: 16, marginTop: 2 }}>{i.price?.label}</Text>
            <Muted style={{ fontSize: fs(12) }}>
              {i.secondhand ? t('shop.secondhand') : i.limited ? t('shop.leftOf', { a: fmt(i.left), b: fmt(i.supply) }) : t('shop.unlimited')}
              {i.artist ? ` · ${t('shop.by', { name: i.artist })}` : ''}
            </Muted>
            {i.state === 'live' && i.endAt && i.endAt > now && <Muted style={{ fontSize: fs(12) }}>{t('shop.endsIn', { time: left(i.endAt - now) })}</Muted>}
          </Card>
        ))}
      </View>
      <View style={{ marginTop: 12 }}><Chip label={t('shop.open')} onPress={() => openExternal(`${SITE}/bean-machine/shop.html`)} /></View>
    </ScrollView>
  );
}
