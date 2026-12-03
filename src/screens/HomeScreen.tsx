import { openExternal } from '../links';
import React, { useCallback, useEffect, useState } from 'react';
import { RefreshControl, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import { get, TTL, yardArt, SITE, BeanLite } from '../api';
import { BeanThumb, Card, Chip, H, Loading, Muted, Stat, fmt, s, fs } from '../ui';
import { useBeanville } from '../data';
import { C, famColor, FAMILY_EMOJI } from '../theme';
import { t, num } from '../i18n';

export default function HomeScreen({ homeId, onBean, onHome, isMine }: { homeId: string; onBean: (id: string) => void; onHome: (id: string) => void; isMine: boolean }) {
  const d = useBeanville();
  const { width } = useWindowDimensions();
  const [home, setHome] = useState<any>(null);
  const [yard, setYard] = useState<any>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const load = useCallback(async (force = false) => {
    setErr(null);
    try {
      const [h, y] = await Promise.all([
        get(`/bean/home/${homeId}`, TTL.medium, force),
        get(`/bean/yard/home/${homeId}`, TTL.medium, force).catch(() => null),
      ]);
      setHome(h.home); setYard(y?.yard || null);
    } catch (e: any) { setErr(e?.message || t('home.err')); }
  }, [homeId]);
  useEffect(() => { setHome(null); load(); }, [load]);
  if (!home) return <Loading error={err} onRetry={() => load(true)} />;

  const fam = d.families.find((f) => f.id === home.family);
  const backdrop = yardArt(yard?.backdrops?.[home.family]?.day || yard?.backdrops?.all?.day);
  const cols = Math.max(2, Math.floor((width - 24) / 160));
  const size = Math.floor((width - 24) / cols) - 10;
  const residents: BeanLite[] = home.residents || [];
  const lvl = home.record?.level;
  const rankOf = (id: string) => d.byId.get(id.toUpperCase())?.rank;

  return (
    <ScrollView contentContainerStyle={{ padding: 12, paddingBottom: 40 }}
      refreshControl={<RefreshControl refreshing={busy} onRefresh={async () => { setBusy(true); await load(true); setBusy(false); }} />}>
      <Card style={{ padding: 0, overflow: 'hidden' }}>
        {backdrop && <Image source={backdrop} style={{ width: '100%', height: 150 }} contentFit="cover" cachePolicy="disk" />}
        <View style={{ padding: 14 }}>
          {isMine && <Text style={{ color: C.accent, fontWeight: '800', fontSize: fs(16)}}>{t('home.yours')}</Text>}
          <Text style={s.title}>{home.name}</Text>
          <Text style={{ color: famColor(home.family), fontWeight: '800', fontSize: fs(16)}}>{FAMILY_EMOJI[home.family] || '🫘'} {fam?.name || home.family}{home.street ? ` · ${t('home.pos', { a: home.street.position, b: home.street.homes })}` : ''}</Text>
          {fam?.motto && <Muted>“{fam.motto}”</Muted>}
          <View style={s.stats}>
            <Stat label={t('home.beans')} value={fmt(home.count)} />
            {home.household && <Stat label={t('home.household')} value={`${home.household.icon} ${home.household.name}`} />}
            {lvl && <Stat label={t('home.level')} value={`${lvl.level}/${lvl.max}`} />}
          </View>
          {home.record?.title && <Muted>🎖️ {home.record.title}</Muted>}
          {yard?.everyone?.some((x: any) => x.homeWeek) && <Muted>{t('home.hotw')}</Muted>}
          {lvl && (<View style={{ height: 10, backgroundColor: C.line, borderRadius: 6, marginTop: 8, overflow: 'hidden' }}>
            <View style={{ width: `${lvl.pct}%`, height: '100%', backgroundColor: C.accent }} /></View>)}
          {lvl && <Muted style={{ fontSize: fs(12) }}>{t('home.xp', { xp: fmt(lvl.xp), next: fmt(lvl.toNext), lvl: lvl.level + 1 })}</Muted>}
        </View>
      </Card>

      <H>{t('home.main')}</H>
      <BeanThumb bean={home.main} size={Math.min(width - 24, 260)} onPress={() => onBean(home.main.nftokenId)} sub={rankOf(home.main.nftokenId) ? t('rank', { n: num(rankOf(home.main.nftokenId)!) }) : undefined} />

      {home.record?.trophies?.length > 0 && (<><H>{t('home.trophies')}</H>
        <Card>{home.record.trophies.map((t: any, i: number) => (
          <Text key={i} style={{ color: C.ink, marginBottom: 4, fontSize: fs(16)}}>{t.icon} <Text style={{ fontWeight: '800', fontSize: fs(16)}}>{t.name}</Text> <Text style={{ color: C.soft, fontSize: fs(16)}}>{t.note}</Text></Text>))}</Card></>)}

      <H>{home.count > residents.length ? t('home.residentsOf', { a: residents.length, b: home.count }) : t('home.residents', { a: residents.length })}</H>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {residents.map((b) => <BeanThumb key={b.nftokenId} bean={b} size={size} onPress={() => onBean(b.nftokenId)} sub={rankOf(b.nftokenId) ? t('rank', { n: num(rankOf(b.nftokenId)!) }) : undefined} />)}
      </View>
      {home.count > residents.length && <Muted>{t('home.publicNote', { n: residents.length })}</Muted>}

      {home.street && (<><H>{t('home.neighbors')}</H>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {home.street.prev && <Chip label={`← ${home.street.prev.name}`} onPress={() => onHome(home.street.prev.id)} />}
          {home.street.next && <Chip label={`${home.street.next.name} →`} onPress={() => onHome(home.street.next.id)} />}
        </View></>)}
      <Chip label={t('home.open')} onPress={() => openExternal(`${SITE}/bean-machine/home.html`)} />
    </ScrollView>
  );
}
