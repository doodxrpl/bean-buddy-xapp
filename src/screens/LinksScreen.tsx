// "Open in Beanville": every action (mint, play, vote, shop, swap, sweeps, town hall, auctions) happens on xrplhome.io.
import { openExternal } from '../links';
import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { PAGES, PageKey } from '../api';
import { Muted, pageLabel, s, fs } from '../ui';
import { t, Key } from '../i18n';
import { C } from '../theme';

const ORDER: PageKey[] = ['mint', 'play', 'vote', 'hour', 'shop', 'workbench', 'sweeps', 'townHall', 'auctions'];
export default function LinksScreen() {
  return (
    <ScrollView contentContainerStyle={{ padding: 12, paddingBottom: 40 }}>
      <Text style={{ fontSize: 24, fontWeight: '900', color: C.bean }}>{t('links.title')}</Text>
      <Muted>{t('links.note')}</Muted>
      <View style={{ marginTop: 8 }}>
        {ORDER.map((k) => (
          <Pressable key={k} onPress={() => openExternal(PAGES[k].url)} style={s.row} accessibilityRole="link">
            <Text style={{ fontSize: 26, marginRight: 10 }}>{PAGES[k].icon}</Text>
            <View style={s.rowBody}><Text style={s.rowT}>{pageLabel(k)}</Text><Muted style={{ fontSize: fs(12) }}>{t(`page.${k}.d` as Key)}</Muted></View>
            <Text style={{ color: C.bean, fontWeight: '900', fontSize: fs(16)}}>↗</Text>
          </Pressable>
        ))}
      </View>
    </ScrollView>
  );
}
