// "This week in Beanville": the first screen. Everything here is public data (/status, /parade, /fieldhour, /board, /midway, /town).
import { openExternal } from '../links';
import React, { useCallback, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { Image } from 'expo-image';

import { useBeanville } from '../data';
import { Key } from '../i18n';
import { useFeed, useNow, countdown, when, mintOpen, mintPriceXrp } from '../feeds';
import { Card, Chip, H, Muted, OpenBtn, Stat, fmt, pad, s, fs } from '../ui';
import { C } from '../theme';
import { goUrl, ipfs, SITE } from '../api';
import { CREDIT } from '../credit';
import { t, num } from '../i18n';

export function StatusStrip() {
  const d = useBeanville();
  const st = d.status;
  if (!st) return null;
  const open = mintOpen(st); const price = mintPriceXrp(st);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', backgroundColor: C.tintA, paddingHorizontal: 12, paddingVertical: 5 }}>
      <Text style={{ fontSize: fs(12), fontWeight: '800', color: C.ink }}>{t('strip.minted', { n: fmt(st.revealed) })}</Text>
      <Text style={{ fontSize: fs(12), color: C.soft }}>  ·  </Text>
      <Text style={{ fontSize: fs(12), fontWeight: '800', color: C.ink }}>{t('strip.price', { p: price ? `${num(Number(price))} XRP` : '–' })}</Text>
      <Text style={{ fontSize: fs(12), color: C.soft }}>  ·  </Text>
      <Text style={{ fontSize: fs(12), fontWeight: '900', color: open ? C.accent : '#C92A2A' }}>{open ? t('strip.open') : t('strip.paused')}</Text>
    </View>
  );
}

const TAG_COLOR: Record<string, string> = { live: '#E03131', today: C.accent, week: '#1C7ED6', soon: C.soft, surprise: '#9C36B5' };

export default function WeekScreen({ onBean, goTab }: { onBean: (id: string) => void; goTab: (t: string) => void }) {
  const d = useBeanville();
  const now = useNow(1000);
  const parade = useFeed<any>('/bean/parade');
  const hour = useFeed<any>('/bean/fieldhour');
  const board = useFeed<any>('/bean/board');
  const midway = useFeed<any>('/bean/midway');
  const [busy, setBusy] = useState(false);
  const refresh = useCallback(async () => {
    setBusy(true);
    await Promise.all([parade.reload(), hour.reload(), board.reload(), midway.reload(), d.refresh()]);
    setBusy(false);
  }, [parade, hour, board, midway, d]);

  const P = parade.data?.parade;
  const H_ = hour.data?.hour;
  const live = !!H_?.live || H_?.phase === 'live';
  const nextAt: number | null = H_?.next?.startAt ?? (H_?.startAt && H_.startAt > now ? H_.startAt : null);
  const liveEnds: number | null = H_?.endAt ?? (H_?.next?.startAt && H_.next.startAt <= now && H_.next.minutes ? H_.next.startAt + H_.next.minutes * 60_000 : null);
  const M = midway.data?.midway;
  const games = (M?.booths || []).flatMap((b: any) => b.games || []);
  const gotd = games.find((g: any) => g.gotd) || (typeof M?.gameOfDay === 'string' ? games.find((g: any) => g.id === M.gameOfDay) : M?.gameOfDay) || null;
  const dailies = (M?.dailies || []).map((id: string) => games.find((g: any) => g.id === id)).filter(Boolean);
  const botw = P?.beanOfWeek;

  return (
    <ScrollView contentContainerStyle={{ padding: 12, paddingBottom: 40 }}
      refreshControl={<RefreshControl refreshing={busy} onRefresh={refresh} />}>
      <Text style={{ fontSize: 26, fontWeight: '900', color: C.bean }}>{t('week.title')}</Text>
      <Muted>{t('week.sub')}</Muted>
      <OpenBtn page="mint" label={t('mint.cta')} primary wide />

      <Card style={{ marginTop: 10 }}>
        <Muted style={{ fontWeight: '800' }}>{t('week.numbers')}</Muted>
        <View style={s.stats}>
          <Stat label={t('week.mintedAll')} value={d.status ? fmt(d.status.revealed) : '…'} />
          <Stat label={t('week.livingTown')} value={d.townLiving != null ? fmt(d.townLiving) : '…'} />
        </View>
        <Muted style={{ fontSize: fs(12) }}>{t('week.numbersNote')}</Muted>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}><OpenBtn page="mint" label={t('mint.btn')} primary /></View>
      </Card>

      <Card>
        <Muted style={{ fontWeight: '800' }}>{t('week.fdh')}</Muted>
        {hour.err && !H_ ? <Muted>{t('couldntLoad', { err: hour.err })}</Muted> : live ? (
          <>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
              <Text testID="live-badge" style={{ backgroundColor: '#E03131', color: '#fff', fontWeight: '900', fontSize: fs(13), paddingHorizontal: 10, paddingVertical: 3, borderRadius: 10, overflow: 'hidden' }}>{t('week.liveNow')}</Text>
              {liveEnds ? <Text style={{ marginLeft: 10, color: C.ink, fontWeight: '800', fontSize: fs(16)}}>{t('week.left', { time: countdown(liveEnds, now) })}</Text> : null}
            </View>
            <OpenBtn page="hour" label={t('week.joinFdh')} primary />
          </>
        ) : nextAt ? (
          <>
            <Text style={{ fontSize: 30, fontWeight: '900', color: C.ink, marginTop: 4 }}>{countdown(nextAt, now)}</Text>
            <Muted>{t('week.untilNext')} · {when(nextAt)}{H_?.next?.minutes ? ` · ${t('cd.min', { m: H_.next.minutes })}` : ''}</Muted>
            <OpenBtn page="hour" />
          </>
        ) : <Muted>{t('week.noFdh')}</Muted>}
      </Card>

      <Card>
        <Muted style={{ fontWeight: '800' }}>{t('week.parade')}</Muted>
        {!P ? <Muted>{parade.err ? t('couldntLoad', { err: parade.err }) : t('loadingShort')}</Muted> : (
          <>
            <Text style={{ fontSize: 22, fontWeight: '900', color: C.bean, marginTop: 2 }}>{P.theme}</Text>
            {P.themeInfo?.blurb ? <Muted>{P.themeInfo.blurb}</Muted> : null}
            <Text style={{ color: C.ink, fontWeight: '800', marginTop: 6, fontSize: fs(16)}}>{P.open ? t('parade.endsIn', { time: countdown(P.endsAt, now) }) : t('parade.closed')} <Text style={{ color: C.soft, fontWeight: '600', fontSize: fs(16)}}>· {when(P.endsAt)}</Text></Text>
            <Muted>{t('week.entered', { n: fmt(P.count) })} · {t('parade.votesDay', { n: P.votesPerDay })}{P.nextTheme ? ` · ${t('week.nextUp', { name: P.nextTheme })}` : ''}</Muted>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 4 }}>
              <Chip label={t('week.seeEntries')} onPress={() => goTab('parade')} />
              <OpenBtn page="vote" label={t('vote.btn')} primary />
            </View>
            {botw && (
              <Pressable onPress={() => onBean(botw.nftokenId)} style={[s.row, { marginTop: 10, backgroundColor: C.tintB }]}>
                <Image source={ipfs(botw.imageUri)} style={s.traitImg} cachePolicy="disk" />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: fs(11), fontWeight: '900', color: C.bean }}>{t('week.botw')}</Text>
                  <Text style={s.rowT}>{botw.name} <Text style={{ color: C.soft, fontWeight: '600', fontSize: fs(16)}}>{pad(botw.number)}</Text></Text>
                  <Muted style={{ fontSize: fs(12) }}>{t('votes', { n: botw.votes })} · {t('by', { who: botw.who })}</Muted>
                </View>
              </Pressable>
            )}
          </>
        )}
      </Card>

      <Card>
        <Muted style={{ fontWeight: '800' }}>{t('week.board')}</Muted>
        {!board.data?.board ? <Muted>{board.err ? t('couldntLoad', { err: board.err }) : t('loadingShort')}</Muted> : (board.data.board.items as any[]).map((it) => (
          <Pressable key={it.id} onPress={() => { const u = goUrl(it.go); if (u) openExternal(u); }} style={[s.row, { marginTop: 6 }]}>
            <Text style={{ fontSize: 24, marginRight: 10 }}>{it.icon}</Text>
            <View style={{ flex: 1 }}>
              <Text style={s.rowT}>{it.title}</Text>
              <Muted style={{ fontSize: fs(12) }}>{it.note}</Muted>
              {it.endAt ? <Muted style={{ fontSize: fs(12) }}>{it.startAt && it.startAt > now ? t('week.starts', { when: when(it.startAt) }) : t('parade.endsIn2', { time: countdown(it.endAt, now) })}</Muted> : null}
            </View>
            <Text style={{ color: '#fff', backgroundColor: TAG_COLOR[it.tag] || C.soft, fontSize: fs(10), fontWeight: '900', paddingHorizontal: 7, paddingVertical: 2, borderRadius: 8, overflow: 'hidden', textTransform: 'uppercase' }}>{(() => { const k = `tag.${it.tag}` as Key; const v = t(k); return v === k ? it.tag : v; })()}</Text>
          </Pressable>
        ))}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}><OpenBtn page="townHall" /></View>
      </Card>

      <Card>
        <Muted style={{ fontWeight: '800' }}>{t('week.midway')}</Muted>
        {!M ? <Muted>{midway.err ? t('couldntLoad', { err: midway.err }) : t('loadingShort')}</Muted> : (
          <>
            {gotd ? <Text style={{ fontSize: 20, fontWeight: '900', color: C.bean, marginTop: 2 }}>{gotd.icon} {gotd.name}</Text>
              : <Muted style={{ marginTop: 2 }}>{t('week.noGotd')} {M.boost ? t('week.boost', { x: M.boost }) : ''}</Muted>}
            {dailies.length > 0 && <Muted style={{ marginTop: 4 }}>{t('week.featured')} {dailies.map((g: any) => `${g.icon} ${g.name}`).join(' · ')}</Muted>}
            {M.aimToday ? <Muted>{t('week.booth', { name: M.aimToday.name })}</Muted> : null}
            <Text style={{ color: C.ink, fontWeight: '800', marginTop: 6, fontSize: fs(16)}}>{t('week.resetsIn', { time: countdown(M.resetsAt, now) })} <Text style={{ color: C.soft, fontWeight: '600', fontSize: fs(16)}}>· {when(M.resetsAt)}</Text></Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
              <Chip label={t('week.arcadeBtn')} onPress={() => goTab('arcade')} />
              <OpenBtn page="play" primary />
            </View>
          </>
        )}
      </Card>
      <Card>
        <Muted style={{ fontWeight: '800' }}>{t('week.howto')}</Muted>
        <Text style={{ fontSize: 16, fontWeight: '800', color: C.ink, marginTop: 4 }}>{t('week.howtoTitle')}</Text>
        <Muted>{t('week.howtoSub')}</Muted>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 6 }}>
          <Chip label={t('week.openHowto')} onPress={() => goTab('howto')} />
          <Chip label={t('week.guides')} onPress={() => openExternal(`${SITE}/hearth/docs/bean-machine.html`)} />
        </View>
      </Card>
      <Muted style={{ textAlign: 'center', marginTop: 8 }}>{t('week.footer')}</Muted>
      <Muted style={{ textAlign: 'center', marginTop: 4, fontWeight: '700' }}>{CREDIT}</Muted>
    </ScrollView>
  );
}
