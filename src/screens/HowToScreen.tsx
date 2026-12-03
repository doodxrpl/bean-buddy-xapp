// How-to: the same Guides the Mint page links to, plus today's Dailies from the public /bean/dailies feed.
// Guides are static docs on xrplhome.io (no public guides API). Dailies are fetched live.
import { openExternal } from '../links';
import React from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { useFeed, useNow, countdown, when } from '../feeds';
import { Card, H, Muted, s, fs } from '../ui';
import { C } from '../theme';
import { SITE } from '../api';
import { CREDIT } from '../credit';
import { t, Key } from '../i18n';

// Guides are static docs on xrplhome.io; their titles/summaries here are translated UI text (the pages themselves open as-is).
const GUIDES: { icon: string; title: Key; summary: Key; url: string }[] = [
  { icon: '📖', title: 'guide.main', summary: 'guide.main.d', url: `${SITE}/hearth/docs/bean-machine.html` },
  { icon: '☀️', title: 'guide.daily', summary: 'guide.daily.d', url: `${SITE}/hearth/docs/beanville-daily-guide.html` },
  { icon: '🫘', title: 'guide.mint', summary: 'guide.mint.d', url: `${SITE}/hearth/docs/bean-machine-minting-guide.html` },
];

function OpenRow({ icon, title, summary, url, extra }: { icon: string; title: string; summary?: string; url: string; extra?: string }) {
  return (
    <Pressable onPress={() => openExternal(url)} style={s.row} accessibilityRole="link">
      <Text style={{ fontSize: 26, marginRight: 10 }}>{icon}</Text>
      <View style={s.rowBody}>
        <Text style={s.rowT}>{title}</Text>
        {extra ? <Muted style={{ fontSize: fs(12) }}>{extra}</Muted> : null}
        {summary ? <Muted style={{ fontSize: fs(12), marginTop: 2 }}>{summary}</Muted> : null}
      </View>
      <Text style={{ color: C.bean, fontWeight: '900', fontSize: fs(16)}}>↗</Text>
    </Pressable>
  );
}

export default function HowToScreen() {
  const now = useNow(1000);
  const dailies = useFeed<any>('/bean/dailies');
  const midway = useFeed<any>('/bean/midway');
  const D = dailies.data?.dailies;
  const games = (midway.data?.midway?.booths || []).flatMap((b: any) => b.games || []);
  const blurbOf = (id: string) => games.find((g: any) => g.id === id)?.blurb;
  const iconOf = (id: string) => games.find((g: any) => g.id === id)?.icon || '🎮';
  if (dailies.err && !D && !dailies.data) { /* still show guides */ }
  return (
    <ScrollView contentContainerStyle={{ padding: 12, paddingBottom: 40 }}
      refreshControl={<RefreshControl refreshing={dailies.busy} onRefresh={() => { dailies.reload(); midway.reload(); }} />}>
      <Text style={{ fontSize: 24, fontWeight: '900', color: C.bean }}>{t('howto.title')}</Text>
      <Muted>{t('howto.sub')}</Muted>

      <H>{t('howto.guides')}</H>
      {GUIDES.map((g) => <OpenRow key={g.url} icon={g.icon} url={g.url} title={t(g.title)} summary={t(g.summary)} />)}

      <H>{t('howto.dailies')}</H>
      {!D && dailies.err ? <Muted>{t('howto.dailiesErr', { err: dailies.err })}</Muted> : !D ? <Muted>{t('howto.dailiesLoading')}</Muted> : (
        <Card>
          <Muted>{t('howto.three', { extra: `${D.trioBonus ? ` ${t('howto.trio', { n: D.trioBonus })}` : ''}${D.boost ? ` · ${t('howto.boost', { x: D.boost })}` : ''}` })}</Muted>
          {D.resetsAt ? <Text style={{ color: C.ink, fontWeight: '800', marginTop: 6, fontSize: fs(16)}}>{t('week.resetsIn', { time: countdown(D.resetsAt, now) })} <Text style={{ color: C.soft, fontWeight: '600', fontSize: fs(16)}}>· {when(D.resetsAt)}</Text></Text> : null}
          <View style={{ marginTop: 8 }}>
            {(D.games || []).map((g: any) => (
              <OpenRow key={g.id} icon={iconOf(g.id)} title={g.name} summary={blurbOf(g.id)}
                url={g.href?.startsWith('http') ? g.href : `${SITE}${g.href}`} />
            ))}
          </View>
          {Array.isArray(D.tomorrow) && D.tomorrow.length > 0 && <Muted style={{ marginTop: 6 }}>{t('howto.tomorrow', { list: D.tomorrow.join(' · ') })}</Muted>}
          <Muted style={{ marginTop: 6 }}>{t('howto.progress')}</Muted>
        </Card>
      )}
      <Muted style={{ textAlign: 'center', marginTop: 16 }}>{CREDIT}</Muted>
    </ScrollView>
  );
}
