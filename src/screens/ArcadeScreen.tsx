import React, { useState } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { Pressable } from 'react-native';
import { useBeanville } from '../data';
import { useFeed, useNow, countdown, ago } from '../feeds';
import { Card, Chip, H, Loading, Muted, OpenBtn, TierTag, fmt, pad, s, fs } from '../ui';
import { C } from '../theme';
import { ipfs } from '../api';
import { t, num } from '../i18n';

const BOARD_NAME = (k: string) => (k === 'tickets' ? t('arcade.boardTickets') : k === 'drop' ? t('arcade.boardDrop') : null);
const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);

export default function ArcadeScreen({ onBean }: { onBean: (id: string) => void }) {
  const d = useBeanville();
  const now = useNow(30_000);
  const lb = useFeed<any>('/bean/arcade/leaderboard');
  const rc = useFeed<any>('/bean/arcade/recent');
  const [busy, setBusy] = useState(false);
  const L = lb.data?.leaderboard;
  if (!L && !rc.data) return <Loading error={lb.err || rc.err} onRetry={() => { lb.reload(); rc.reload(); }} />;
  const wins: any[] = rc.data?.wins || [];
  return (
    <ScrollView contentContainerStyle={{ padding: 12, paddingBottom: 40 }}
      refreshControl={<RefreshControl refreshing={busy} onRefresh={async () => { setBusy(true); await Promise.all([lb.reload(), rc.reload()]); setBusy(false); }} />}>
      <Text style={{ fontSize: 24, fontWeight: '900', color: C.bean }}>{t('arcade.title')}</Text>
      <Muted>{L ? t('arcade.noteWith', { week: L.week, time: countdown(L.endsAt, now) }) : t('arcade.noteNo')}</Muted>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}><OpenBtn page="play" primary /><OpenBtn page="sweeps" /></View>

      {L && Object.entries<any>(L.boards || {}).map(([k, b]) => (
        <View key={k}>
          <H>{BOARD_NAME(k) || cap(k)} <Text style={{ color: C.soft, fontSize: fs(13) }}>({t('arcade.players', { n: b.players })})</Text></H>
          {(b.top || []).map((r: any) => (
            <Pressable key={r.rank + r.who} onPress={() => r.bean?.nftokenId && onBean(r.bean.nftokenId)} style={s.row}>
              <Text style={{ width: 34, fontWeight: '900', color: C.bean, fontSize: 16 }}>{r.rank}</Text>
              {r.bean ? <Image source={ipfs(r.bean.imageUri)} style={s.traitImg} cachePolicy="disk" /> : null}
              <View style={{ flex: 1 }}>
                <Text style={s.rowT}>{r.bean?.name || r.who}</Text>
                <Muted style={{ fontSize: fs(12) }}>{r.who}{r.bean ? ` · ${pad(r.bean.number)} · ${t('level', { n: r.bean.level })}` : ''}</Muted>
              </View>
              <Text style={s.count}>{fmt(r.score)}</Text>
            </Pressable>
          ))}
        </View>
      ))}

      <H>{t('arcade.recent', { n: fmt(wins.length) })}</H>
      {wins.length === 0 ? <Muted>{t('arcade.noWins')}</Muted> : wins.map((w) => {
        const img = d.traitImg(w.traitId);
        return (
          <View key={w.id} style={s.row}>
            {img ? <Image source={img} style={s.traitImg} cachePolicy="disk" /> : <View style={[s.traitImg, { alignItems: 'center', justifyContent: 'center' }]}><Text>🏅</Text></View>}
            <View style={{ flex: 1 }}>
              <Text style={s.rowT}>{w.name}</Text>
              <Muted style={{ fontSize: fs(12) }}>{t('arcade.wonOn', { who: w.who, machine: w.machine })} · {ago(w.at, now)}</Muted>
            </View>
            <TierTag tier={w.tier} />
          </View>
        );
      })}
    </ScrollView>
  );
}
