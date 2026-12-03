import { openExternal } from '../links';
import React, { useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { useBeanville } from '../data';
import { Card, Chip, H, Loading, Muted, Stat, TierTag, fmt, pad, s, fs } from '../ui';
import { SITE, ipfs } from '../api';
import { OpenBtn, slotLabel } from '../ui';
import { t, num, dateTime } from '../i18n';
import { C } from '../theme';

export default function CensusScreen({ onBean }: { onBean: (id: string) => void }) {
  const d = useBeanville();
  const [slot, setSlot] = useState('background');
  const [busy, setBusy] = useState(false);
  const traits = useMemo(() => [...d.traits.values()].filter((t) => t.slot === slot && (t.live || 0) > 0).sort((a, b) => (a.live || 0) - (b.live || 0)), [d.traits, slot]);
  const top = useMemo(() => [...d.beans].filter((b) => b.rank).sort((a, b) => a.rank - b.rank).slice(0, 10), [d.beans]);
  if (!d.ready) return <Loading error={d.error} onRetry={d.refresh} />;
  const T = d.totals || {};
  return (
    <ScrollView contentContainerStyle={{ padding: 12, paddingBottom: 40 }}
      refreshControl={<RefreshControl refreshing={busy} onRefresh={async () => { setBusy(true); await d.refresh(); setBusy(false); }} />}>
      <H>{t('census.title')}</H>
      <View style={s.stats}><Stat label={t('census.living')} value={fmt(d.townLiving ?? T.living)} /><Stat label={t('census.ranked')} value={fmt(T.ranked)} /><Stat label={t('census.movedOut')} value={fmt(T.movedOut)} /></View>
      <View style={s.stats}><Stat label={t('census.sealed')} value={fmt(T.sealed)} /><Stat label={t('census.roasted')} value={fmt(T.roasted)} /><Stat label={t('census.closets')} value={fmt(T.inClosets)} /></View>
      <Muted>{t('census.asOf', { when: d.at ? dateTime(d.at, { dateStyle: 'medium', timeStyle: 'short' }) : '–' })} {t('census.scoreNote')}</Muted>

      <H>{t('census.rarest')}</H>
      {top.map((b) => (
        <Pressable key={b.nftokenId} onPress={() => onBean(b.nftokenId)} style={s.row}>
          <Text style={{ width: 34, fontWeight: '900', color: C.bean, fontSize: 16 }}>{b.rank}</Text>
          <Image source={ipfs(b.imageUri)} style={s.traitImg} cachePolicy="disk" />
          <View style={{ flex: 1 }}><Text style={s.rowT}>{b.name}</Text><Muted style={{ fontSize: fs(12) }}>{pad(b.number)} · {t('census.score', { n: num(b.score, 2) })} · {t('census.born', { n: b.bornRank || '–' })}</Muted></View>
        </Pressable>
      ))}

      <H>{t('census.byLayer')}</H>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {d.slots.map((x) => <Chip key={x.id} label={slotLabel(x.id, x.label)} active={slot === x.id} onPress={() => setSlot(x.id)} />)}
      </View>
      <Muted style={{ marginBottom: 6 }}>{t('census.traitsWorn', { n: traits.length })}</Muted>
      {traits.map((tr) => (
        <View key={tr.id} style={s.row}>
          {d.traitImg(tr.id) ? <Image source={d.traitImg(tr.id)} style={s.traitImg} cachePolicy="disk" /> : <View style={[s.traitImg, { alignItems: 'center', justifyContent: 'center' }]}><Text>✨</Text></View>}
          <View style={{ flex: 1 }}><Text style={s.rowT}>{tr.name}</Text>
            <Muted style={{ fontSize: fs(12) }}>{t('census.pctBeans', { p: num((100 * (tr.live || 0)) / (d.living || 1), 1) })}{tr.closet ? ` · ${t('census.nCloset', { n: tr.closet })}` : ''}</Muted></View>
          <TierTag tier={tr.tier} /><Text style={s.count}>{fmt(tr.live)} 🫘</Text>
        </View>
      ))}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}><OpenBtn page="sweeps" /></View>
      <Chip label={t('census.full')} onPress={() => openExternal(`${SITE}/bean-machine/census.html`)} />
    </ScrollView>
  );
}
