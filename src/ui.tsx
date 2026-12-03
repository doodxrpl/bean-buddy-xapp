import { openExternal } from './links';
import { POWERED, POWERED_URL } from './credit';
import React from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import { C, TIER, famColor, FAMILY_EMOJI } from './theme';
import { ipfs, nftLink, BeanLite, CensusBean, PAGES, PageKey } from './api';
import { useBeanville } from './data';
import { IS_XAPP } from './xapp';
import { t, num, Key } from './i18n';

// Inside Xaman the review checklist asks for 16px body text and 40px touch targets (https://docs.xaman.dev/environments/xapps-dapps/xapp-publishing-and-review).
const X = IS_XAPP;
/** Body text is at least 16 px inside Xaman (xApp review rule). Outside Xaman the original sizes are kept. */
export const fs = (n: number) => (X ? Math.max(16, n) : n);

export const fmt = (n?: number | null) => (n == null ? '–' : num(Number(n)));
export const pct = (x: number) => (x >= 0.1 ? num(x * 100, 0) : x >= 0.01 ? num(x * 100, 1) : num(x * 100, 2)) + '%';
/** Translated names for the UI labels (the BEAN and trait names themselves are never translated). */
export const pageLabel = (k: PageKey) => t(`page.${k}` as Key);
export const slotLabel = (id: string, fallback?: string) => { const k = `slot.${id}` as Key; const v = t(k); return v === k ? (fallback || id) : v; };
const SLOT_BY_NAME: Record<string, string> = { Background: 'background', Body: 'body', Face: 'face', Clothing: 'clothing', 'Head / Hat': 'head', 'Left hand': 'leftHand', 'Right hand': 'rightHand', Accessories: 'accessory' };
/** For feeds that give the slot's English label instead of its id (e.g. /sets). Unknown labels are shown as received. */
export const slotLabelByName = (label: string) => slotLabel(SLOT_BY_NAME[label] || '', label);
export const tierLabel = (tier?: string) => { const k = `tier.${tier}` as Key; const v = t(k); return v === k ? String(tier || '') : v; };
export const pad = (n: number) => '#' + String(n).padStart(4, '0');

export function Card({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return <View style={[s.card, style]}>{children}</View>;
}
export function H({ children }: { children: React.ReactNode }) { return <Text style={s.h}>{children}</Text>; }
export function Muted({ children, style }: { children: React.ReactNode; style?: any }) { return <Text style={[s.muted, style]}>{children}</Text>; }

export function Chip({ label, active, onPress, color }: { label: string; active?: boolean; onPress?: () => void; color?: string }) {
  return (
    <Pressable onPress={onPress} style={[s.chip, active && { backgroundColor: color || C.bean, borderColor: color || C.bean }]}>
      <Text style={[s.chipT, active && { color: '#fff' }]}>{label}</Text>
    </Pressable>
  );
}

/** Small credit line (not a banner). Exact brand text, never translated, never written as "$dOOd". ≥16 px inside Xaman. */
export function DoodCredit({ style }: { style?: any } = {}) {
  return (
    <Pressable onPress={() => openExternal(POWERED_URL)} accessibilityRole="link" style={style}>
      <Text style={{ color: C.soft, fontSize: fs(13), fontWeight: '700', textAlign: 'center' }}>{POWERED}</Text>
    </Pressable>
  );
}
export function TierTag({ tier }: { tier?: string }) {
  if (!tier) return null;
  return <Text style={[s.tier, { backgroundColor: TIER[tier] || C.soft }]}>{tierLabel(tier)}</Text>;
}
export function Loading({ error, onRetry }: { error?: string | null; onRetry?: () => void }) {
  return (
    <View style={s.center}>
      {error ? (<><Text style={{ fontSize: 40 }}>🫘💤</Text><Text style={s.muted}>{error}</Text>
        {onRetry && <Chip label={t('tryAgain')} onPress={onRetry} />}</>)
        : (<><ActivityIndicator color={C.bean} size="large" /><Text style={s.muted}>{t('loading')}</Text></>)}
    </View>
  );
}

export function BeanThumb({ bean, size = 150, onPress, sub, main }: { bean: BeanLite; size?: number; onPress?: () => void; sub?: string; main?: boolean }) {
  return (
    <Pressable onPress={onPress} style={[s.thumb, { width: size }]}>
      <Image source={ipfs(bean.imageUri)} style={{ width: size - 12, height: size - 12, borderRadius: 12, backgroundColor: C.well }}
        contentFit="cover" cachePolicy="disk" transition={150} recyclingKey={bean.nftokenId} />
      {main && <Text style={s.mainBadge}>{t('main.badge')}</Text>}
      <Text numberOfLines={1} style={s.thumbName}>{bean.name}</Text>
      <Text numberOfLines={1} style={[s.thumbSub, { color: famColor(bean.family) }]}>{FAMILY_EMOJI[bean.family] || '🫘'} {pad(bean.number)}{sub ? ` · ${sub}` : ''}</Text>
    </Pressable>
  );
}

/** Every action lives on xrplhome.io: this just opens the matching page in the browser. */
export function OpenBtn({ page, label, primary, wide }: { page: PageKey; label?: string; primary?: boolean; wide?: boolean }) {
  const p = PAGES[page];
  return (
    <Pressable onPress={() => openExternal(p.url)} accessibilityRole="link"
      style={{ backgroundColor: primary ? C.bean : C.surface, borderColor: C.bean, borderWidth: 2, borderRadius: 14, paddingVertical: wide ? 14 : 10, paddingHorizontal: 14, minHeight: wide ? 48 : 40, justifyContent: 'center', alignItems: 'center', marginTop: 8, marginRight: wide ? 0 : 6, alignSelf: wide ? 'stretch' : 'flex-start' }}>
      <Text style={{ color: primary ? '#fff' : C.bean, fontWeight: '800', fontSize: fs(wide ? 16 : 14), textAlign: 'center' }}>{label || t('openIn', { page: pageLabel(page) })} ↗</Text>
    </Pressable>
  );
}

export function BeanDetail({ id, onClose }: { id: string | null; onClose: () => void }) {
  const d = useBeanville();
  const b: CensusBean | undefined = id ? d.byId.get(id.toUpperCase()) : undefined;
  return (
    <Modal visible={!!id} animationType="slide" onRequestClose={onClose} presentationStyle="pageSheet">
      <View style={{ flex: 1, backgroundColor: C.bg }}>
        <View style={s.sheetBar}><Text style={s.h}>{t('bean.card')}</Text><Chip label={t('close')} onPress={onClose} /></View>
        {!b ? <Loading error={id ? t('bean.notInCensus') : null} /> : (
          <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 60 }}>
            <Image source={ipfs(b.imageUri)} style={s.big} contentFit="contain" cachePolicy="disk" transition={200} />
            <Text style={s.title}>{b.name}</Text>
            <Muted>{FAMILY_EMOJI[b.family] || '🫘'} {pad(b.number)} · {d.families.find((f) => f.id === b.family)?.name || b.family}</Muted>
            {d.mains.has(b.nftokenId.toUpperCase()) && <Text style={{ color: C.bean, fontWeight: '900', marginTop: 4, fontSize: fs(16)}}>{t('bean.mainOf', { name: d.mains.get(b.nftokenId.toUpperCase()) || '' })}</Text>}
            <View style={s.stats}>
              <Stat label={t('bean.liveRank')} value={b.rank ? `${fmt(b.rank)} / ${fmt(d.ranked)}` : t('bean.oneOfAKind')} />
              <Stat label={t('bean.bornRank')} value={b.bornRank ? fmt(b.bornRank) : '–'} />
              <Stat label={t('bean.score')} value={b.score != null ? num(b.score, 2) : undefined} />
            </View>
            <H>{t('bean.traitsRare')}</H>
            <Muted style={{ marginBottom: 6 }}>{t('bean.oddsNote')}</Muted>
            {d.lookOf(b).map(({ slot, trait }) => (
              <View key={slot.id} style={s.row}>
                {trait && d.traitImg(trait.id) ? <Image source={d.traitImg(trait.id)} style={s.traitImg} cachePolicy="disk" /> : <View style={[s.traitImg, s.center]}><Text>{trait ? '✨' : '·'}</Text></View>}
                <View style={{ flex: 1 }}>
                  <Muted style={{ fontSize: fs(12) }}>{slotLabel(slot.id, slot.label)}</Muted>
                  <Text style={s.rowT}>{trait ? trait.name : t('bean.blank')}</Text>
                  {(() => { const o = trait ? d.oddsOf(trait.id) : d.blankOdds(slot.id); return o != null ? <Text style={{ fontSize: fs(12), color: C.accent, fontWeight: '800' }}>{trait ? t('bean.mintOdds') : t('bean.blankOdds')} {pct(o)}</Text> : null; })()}
                </View>
                {trait && <TierTag tier={trait.tier} />}
                {trait?.live != null && <Text style={s.count}>{fmt(trait.live)} 🫘</Text>}
              </View>
            ))}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}><OpenBtn page="workbench" label={t('bean.workbench')} /></View>
            <Chip label={t('bean.explorer')} onPress={() => openExternal(nftLink(b.nftokenId))} />
            <Muted style={{ marginTop: 12 }}>{t('bean.fewer')}</Muted>
          </ScrollView>
        )}
      </View>
    </Modal>
  );
}
export function Stat({ label, value }: { label: string; value?: string | number }) {
  return <View style={s.stat}><Text style={s.statV}>{value ?? '–'}</Text><Text style={s.statL}>{label}</Text></View>;
}

export const s = StyleSheet.create({
  card: { backgroundColor: C.card, borderRadius: 18, padding: 14, marginBottom: 12, borderWidth: 2, borderColor: C.line },
  h: { fontSize: 18, fontWeight: '800', color: C.ink, marginVertical: 8 },
  title: { fontSize: 26, fontWeight: '900', color: C.bean, marginTop: 10 },
  muted: { color: C.soft, fontSize: X ? 16 : 14 },
  chip: { paddingHorizontal: 14, paddingVertical: X ? 9 : 7, minHeight: X ? 40 : undefined, justifyContent: 'center', borderRadius: 999, borderWidth: 2, borderColor: C.line, backgroundColor: C.surface, marginRight: 6, marginBottom: 6, alignSelf: 'flex-start' },
  chipT: { color: C.ink, fontWeight: '700', fontSize: fs(13) },
  tier: { color: '#fff', fontSize: fs(11), fontWeight: '800', paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6, overflow: 'hidden', textTransform: 'uppercase', marginLeft: 6 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10, padding: 24 },
  thumb: { backgroundColor: C.card, borderRadius: 16, padding: 6, margin: 5, borderWidth: 2, borderColor: C.line },
  mainBadge: { position: 'absolute', top: 10, left: 10, backgroundColor: C.gold, color: C.ink, fontSize: fs(11), fontWeight: '900', paddingHorizontal: 7, paddingVertical: 2, borderRadius: 8, overflow: 'hidden' },
  thumbName: { fontWeight: '800', color: C.ink, marginTop: 4, fontSize: fs(13) },
  thumbSub: { fontSize: fs(12), fontWeight: '600' },
  sheetBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingTop: 16 },
  big: { width: '100%', aspectRatio: 1, borderRadius: 20, backgroundColor: C.well },
  stats: { flexDirection: 'row', gap: 8, marginVertical: 12 },
  stat: { flex: 1, backgroundColor: C.card, borderRadius: 14, padding: 10, borderWidth: 2, borderColor: C.line, alignItems: 'center' },
  statV: { fontSize: 17, fontWeight: '900', color: C.bean },
  statL: { fontSize: fs(11), color: C.soft, fontWeight: '700', textAlign: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.card, borderRadius: 12, padding: 8, marginBottom: 6, borderWidth: 1, borderColor: C.line },
  rowBody: { flex: 1, minWidth: 0, marginRight: 8 },
  rowT: { fontWeight: '700', color: C.ink, fontSize: X ? 16 : 15 },
  traitImg: { width: 44, height: 44, borderRadius: 8, marginRight: 10, backgroundColor: C.well, flexShrink: 0 },
  count: { marginLeft: 8, fontWeight: '800', color: C.ink, fontSize: fs(13) },
});
