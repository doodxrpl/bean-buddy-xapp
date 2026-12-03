import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { useBeanville } from '../data';
import { useFeed, useNow, countdown, when } from '../feeds';
import { BeanList, ListBean, traitKey } from '../listbar';
import { Card, Chip, H, Loading, Muted, OpenBtn, TierTag, fmt, pad, s, slotLabel, fs } from '../ui';
import { t, num } from '../i18n';
import { C, famColor, FAMILY_EMOJI } from '../theme';
import { ipfs } from '../api';

const toItem = (e: any, byFam: (id: string) => string | undefined): ListBean => ({
  nftokenId: String(e.nftokenId).toUpperCase(), number: e.number, name: e.name || `BEAN #${String(e.number).padStart(4, '0')}`,
  imageUri: e.imageUri, family: byFam(String(e.nftokenId).toUpperCase()) || '',
  traits: (e.traits || []).map((t: any) => ({ key: traitKey(t.slot, t.name), name: t.name, slot: slotLabel(t.slot, t.label || t.slot) })),
  extra: e,
});

export default function ParadeScreen({ onBean }: { onBean: (id: string) => void }) {
  const d = useBeanville();
  const now = useNow(1000);
  const f = useFeed<any>('/bean/parade');
  const P = f.data?.parade;
  if (!P) return <Loading error={f.err} onRetry={f.reload} />;
  const items = (P.entries || []).map((e: any) => toItem(e, (id) => d.byId.get(id)?.family));
  const winners = P.last?.winners || [];
  const header = (
    <View style={{ paddingHorizontal: 6 }}>
      <Text style={{ fontSize: 24, fontWeight: '900', color: C.bean }}>{t('parade.title')}</Text>
      <Card style={{ marginTop: 8 }}>
        <Text style={{ fontSize: 20, fontWeight: '900', color: C.ink }}>{P.theme}</Text>
        {P.themeInfo?.blurb ? <Muted>{P.themeInfo.blurb}</Muted> : null}
        <Text style={{ color: C.ink, fontWeight: '800', marginTop: 6, fontSize: fs(16)}}>{P.open ? t('parade.endsIn', { time: countdown(P.endsAt, now) }) : t('parade.closed')} <Text style={{ color: C.soft, fontWeight: '600', fontSize: fs(16)}}>· {when(P.endsAt)}</Text></Text>
        <Muted>{t('parade.votesDay', { n: P.votesPerDay })}{Array.isArray(P.tickets) ? ` · ${t('parade.top3', { t: P.tickets.join(' / ') })}` : ''}</Muted>
        {P.themeInfo?.traits?.length ? <Muted style={{ marginTop: 4 }}>{t('parade.themeTraits', { list: P.themeInfo.traits.join(', ') })}</Muted> : null}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}><OpenBtn page="vote" label={t('vote.btn')} primary /></View>
        <Muted style={{ fontSize: fs(12), marginTop: 4 }}>{t('parade.walletNote')}</Muted>
      </Card>
      {winners.length > 0 && (<>
        <H>{t('parade.lastWinners')}{P.last?.theme ? `: ${P.last.theme}` : ''}</H>
        {winners.map((w: any) => (
          <Pressable key={w.nftokenId} onPress={() => onBean(w.nftokenId)} style={s.row}>
            <Text style={{ width: 30, fontWeight: '900', color: C.bean, fontSize: 18 }}>{w.place === 1 ? '🥇' : w.place === 2 ? '🥈' : '🥉'}</Text>
            <Image source={ipfs(w.imageUri)} style={s.traitImg} cachePolicy="disk" />
            <View style={{ flex: 1 }}><Text style={s.rowT}>{w.name}</Text><Muted style={{ fontSize: fs(12) }}>{pad(w.number)} · {t('votes', { n: w.votes })} · {t('tickets', { n: w.tickets })} · {w.who}</Muted></View>
          </Pressable>
        ))}
      </>)}
      <H>{t('parade.entries', { n: fmt(items.length) })}</H>
    </View>
  );
  return (
    <BeanList items={items} onBean={onBean} header={header} onRefresh={f.reload} singleColumn noun={t('parade.noun')} empty={t('parade.empty')}
      renderItem={(b) => {
        const e = b.extra;
        return (
          <Pressable onPress={() => onBean(b.nftokenId)} style={[s.card, { marginHorizontal: 6, flexDirection: 'row' }]}>
            <Image source={ipfs(b.imageUri)} style={{ width: 96, height: 96, borderRadius: 14, backgroundColor: C.well }} cachePolicy="disk" recyclingKey={b.nftokenId} />
            <View style={{ flex: 1, marginLeft: 10 }}>
              <Text style={s.rowT}>{b.name}{d.mains.has(b.nftokenId) ? ' ⭐' : ''}</Text>
              <Muted style={{ fontSize: fs(12) }}>{pad(b.number)} · {e.who}{e.fits ? ` · ${t('parade.fits')}` : ''}</Muted>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 4 }}>
                {(e.traits || []).map((t: any) => <Text key={t.slot + t.name} style={{ fontSize: fs(11), color: C.ink, backgroundColor: C.well, borderRadius: 8, paddingHorizontal: 6, paddingVertical: 2, marginRight: 4, marginBottom: 4, overflow: 'hidden' }}>{t.name}</Text>)}
              </View>
            </View>
          </Pressable>
        );
      }} />
  );
}
