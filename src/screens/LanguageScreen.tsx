// Language picker: the 8 languages in their own names. Saved on this device (inside Xaman: in Xaman's userstore).
import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { LANGS, chooseLang, t, useLang } from '../i18n';
import { Muted, s } from '../ui';
import { C } from '../theme';

export function LanguageList() {
  const lang = useLang();
  return (
    <View>
      {LANGS.map((l) => (
        <Pressable key={l.id} onPress={() => chooseLang(l.id)} style={[s.row, { minHeight: 48 }, lang === l.id && { borderColor: C.bean, borderWidth: 2 }]}
          accessibilityRole="radio" accessibilityState={{ selected: lang === l.id }}>
          <Text style={[s.rowT, { flex: 1, fontSize: 17 }]}>{l.name}</Text>
          <Text style={{ color: C.bean, fontSize: 20, fontWeight: '900' }}>{lang === l.id ? '✓' : ''}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export default function LanguageScreen() {
  useLang();
  return (
    <ScrollView contentContainerStyle={{ padding: 12, paddingBottom: 40 }}>
      <Text style={{ fontSize: 24, fontWeight: '900', color: C.bean }}>{t('lang.title')}</Text>
      <Muted style={{ marginBottom: 8 }}>{t('lang.note')}</Muted>
      <LanguageList />
    </ScrollView>
  );
}
