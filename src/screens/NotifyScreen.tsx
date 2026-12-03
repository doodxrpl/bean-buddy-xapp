import React, { useEffect, useState } from 'react';
import { Platform, ScrollView, Switch, Text, View } from 'react-native';
import { askPermission, loadPrefs, Prefs, savePrefs, supported, syncNotifications, DEFAULT_PREFS } from '../notify';
import { Card, H, Muted, fs } from '../ui';
import { C } from '../theme';
import { t, Key } from '../i18n';

const ROWS: { k: keyof Prefs; t: Key; d: Key }[] = [
  { k: 'hour', t: 'notify.hour', d: 'notify.hour.d' },
  { k: 'paradeClose', t: 'notify.close', d: 'notify.close.d' },
  { k: 'botw', t: 'notify.botw', d: 'notify.botw.d' },
];
export default function NotifyScreen() {
  const [p, setP] = useState<Prefs>(DEFAULT_PREFS);
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => { loadPrefs().then(setP); }, []);
  const toggle = async (k: keyof Prefs, v: boolean) => {
    setMsg(null);
    if (v && !(await askPermission())) { setMsg(t('notify.blocked')); return; }
    const n = { ...p, [k]: v }; setP(n); await savePrefs(n);
    const r = await syncNotifications();
    setMsg(v ? t('notify.saved', { n: r.scheduled }) : t('notify.off'));
  };
  return (
    <ScrollView contentContainerStyle={{ padding: 12 }}>
      <Text style={{ fontSize: 24, fontWeight: '900', color: C.bean }}>{t('notify.title')}</Text>
      <Muted>{t('notify.note')}</Muted>
      {!supported && <Muted style={{ marginTop: 8, color: '#C92A2A' }}>{t('notify.unsupported')}</Muted>}
      <Card style={{ marginTop: 10 }}>
        {ROWS.map((r) => (
          <View key={r.k} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 8 }}>
            <View style={{ flex: 1 }}><Text style={{ fontWeight: '800', color: C.ink, fontSize: fs(15) }}>{t(r.t)}</Text><Muted style={{ fontSize: fs(12) }}>{t(r.d)}</Muted></View>
            <Switch value={p[r.k]} onValueChange={(v) => toggle(r.k, v)} disabled={!supported} trackColor={{ true: C.bean }} />
          </View>
        ))}
      </Card>
      {msg && <Text style={{ color: C.ink, fontWeight: '700', marginTop: 6, fontSize: fs(16)}}>{msg}</Text>}
      <Muted style={{ marginTop: 10 }}>{t('notify.note2')}</Muted>
    </ScrollView>
  );
}
