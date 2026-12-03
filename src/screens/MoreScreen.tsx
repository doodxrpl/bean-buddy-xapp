import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { DoodCredit, Muted, s, fs } from '../ui';
import { C } from '../theme';
import { CREDIT } from '../credit';
import HowToScreen from './HowToScreen';
import TownScreen from './TownScreen';
import CensusScreen from './CensusScreen';
import ShopScreen from './ShopScreen';
import SetsScreen from './SetsScreen';
import MovedAwayScreen from './MovedAwayScreen';
import LinksScreen from './LinksScreen';
import NotifyScreen from './NotifyScreen';
import { IS_XAPP } from '../xapp';
import LanguageScreen from './LanguageScreen';
import { t, Key, useLang } from '../i18n';

const ITEMS: { id: string; icon: string; t: Key; d: Key }[] = [
  { id: 'howto', icon: '📘', t: 'more.howto', d: 'more.howto.d' },
  { id: 'town', icon: '🗺️', t: 'more.town', d: 'more.town.d' },
  { id: 'census', icon: '📊', t: 'more.census', d: 'more.census.d' },
  { id: 'sets', icon: '🎒', t: 'more.sets', d: 'more.sets.d' },
  { id: 'moved', icon: '👋', t: 'more.moved', d: 'more.moved.d' },
  { id: 'shop', icon: '🛍️', t: 'more.shop', d: 'more.shop.d' },
  { id: 'notify', icon: '🔔', t: 'more.notify', d: 'more.notify.d' },
  { id: 'lang', icon: '🌐', t: 'more.lang', d: 'more.lang.d' },
  { id: 'links', icon: '↗', t: 'more.links', d: 'more.links.d' },
];
// Local reminders are a phone-app feature (no notifications inside an xApp), so the xApp doesn't show an unfinished screen for them.
const SHOWN = IS_XAPP ? ITEMS.filter((i) => i.id !== 'notify') : ITEMS;
export default function MoreScreen({ onBean, onHome, initial }: { onBean: (id: string) => void; onHome: (id: string) => void; initial?: string | null }) {
  useLang();
  const [sub, setSub] = useState<string | null>(initial || null);
  if (!sub) return (
    <ScrollView contentContainerStyle={{ padding: 12, paddingBottom: 40 }}>
      <Text style={{ fontSize: 24, fontWeight: '900', color: C.bean }}>{t('more.title')}</Text>
      {SHOWN.map((i) => (
        <Pressable key={i.id} onPress={() => setSub(i.id)} style={[s.row, { marginTop: 8 }]}>
          <Text style={{ fontSize: 26, marginRight: 12 }}>{i.icon}</Text>
          <View style={s.rowBody}><Text style={s.rowT}>{t(i.t)}</Text><Muted style={{ fontSize: fs(12) }}>{t(i.d)}</Muted></View>
          <Text style={{ color: C.bean, fontSize: 20 }}>›</Text>
        </Pressable>
      ))}
      <Muted style={{ textAlign: 'center', marginTop: 24, fontWeight: '700', fontSize: fs(13) }}>{CREDIT}</Muted>
      <DoodCredit style={{ marginTop: 8, marginBottom: 8 }} />
    </ScrollView>
  );
  return (
    <View style={{ flex: 1 }}>
      <Pressable onPress={() => setSub(null)} style={{ paddingHorizontal: 14, paddingTop: 8 }}><Text style={{ color: C.bean, fontWeight: '800', fontSize: fs(16)}}>{t('more.back')}</Text></Pressable>
      {sub === 'howto' && <HowToScreen />}
      {sub === 'town' && <TownScreen onHome={onHome} />}
      {sub === 'census' && <CensusScreen onBean={onBean} />}
      {sub === 'sets' && <SetsScreen />}
      {sub === 'moved' && <MovedAwayScreen onBean={onBean} />}
      {sub === 'shop' && <ShopScreen />}
      {sub === 'notify' && <NotifyScreen />}
      {sub === 'links' && <LinksScreen />}
      {sub === 'lang' && <LanguageScreen />}
    </View>
  );
}
