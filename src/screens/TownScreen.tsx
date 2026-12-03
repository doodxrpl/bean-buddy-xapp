import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, TextInput, View } from 'react-native';
import { Image } from 'expo-image';
import { get, TTL, ipfs, CHRIS_HOME_ID } from '../api';
import { useBeanville } from '../data';
import { Chip, H, Loading, Muted, OpenBtn, fmt, s, fs } from '../ui';
import { C, famColor, FAMILY_EMOJI } from '../theme';
import { t } from '../i18n';

export default function TownScreen({ onHome }: { onHome: (id: string) => void }) {
  const d = useBeanville();
  const [town, setTown] = useState<any>(null);
  const [err, setErr] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [fam, setFam] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const load = useCallback(async (force = false) => {
    try { setTown(await get('/bean/town', TTL.medium, force)); setErr(null); } catch (e: any) { setErr(e?.message || t('town.err')); }
  }, []);
  useEffect(() => { load(); }, [load]);
  const homes = useMemo(() => {
    const t = q.trim().toLowerCase();
    return (town?.homes || []).filter((h: any) => (!fam || h.family === fam) && (!t || h.name.toLowerCase().includes(t) || h.main?.name?.toLowerCase().includes(t)));
  }, [town, q, fam]);
  if (!town) return <Loading error={err} onRetry={() => load(true)} />;
  const groups = d.families.length ? d.families : [{ id: 'jelly', name: 'Jelly Jar Heights' }, { id: 'pantry', name: 'Pantry Row' }, { id: 'odd', name: 'The Odd Lot' }];
  return (
    <ScrollView contentContainerStyle={{ padding: 12, paddingBottom: 40 }}
      refreshControl={<RefreshControl refreshing={busy} onRefresh={async () => { setBusy(true); await load(true); setBusy(false); }} />}>
      <H>{t('town.title')}</H>
      <Muted>{t('town.counts', { homes: fmt(town.homes.length), beans: fmt(town.beans.length) })}</Muted>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}><OpenBtn page="townHall" /></View>
      <TextInput value={q} onChangeText={setQ} placeholder={t('town.search')} placeholderTextColor={C.soft}
        style={{ backgroundColor: C.surface, borderRadius: 14, borderWidth: 2, borderColor: C.line, padding: 12, fontSize: 16, color: C.ink, marginVertical: 8 }} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        <Chip label={t('all')} active={!fam} onPress={() => setFam(null)} />
        {groups.map((f) => <Chip key={f.id} label={`${FAMILY_EMOJI[f.id] || ''} ${f.name}`} color={famColor(f.id)} active={fam === f.id} onPress={() => setFam(fam === f.id ? null : f.id)} />)}
      </View>
      {groups.filter((g) => !fam || g.id === fam).map((g) => {
        const hs = homes.filter((h: any) => h.family === g.id);
        if (!hs.length) return null;
        return (
          <View key={g.id}>
            <H>{FAMILY_EMOJI[g.id] || '🏘️'} {g.name} <Text style={{ color: C.soft, fontSize: fs(14) }}>({hs.length})</Text></H>
            {hs.map((h: any) => (
              <Pressable key={h.id} onPress={() => onHome(h.id)} style={[s.row, h.id === CHRIS_HOME_ID && { borderColor: C.accent, borderWidth: 3 }]}>
                <Image source={ipfs(h.main?.imageUri)} style={s.traitImg} cachePolicy="disk" />
                <View style={{ flex: 1 }}>
                  <Text style={s.rowT}>{h.id === CHRIS_HOME_ID ? '🏡 ' : ''}{h.name}</Text>
                  <Muted style={{ fontSize: fs(12) }}>{t('town.main', { name: h.main?.name || '' })} · {t('town.beans', { n: fmt(h.count) })}</Muted>
                </View>
                <Text style={{ color: famColor(h.family), fontSize: 20 }}>›</Text>
              </Pressable>
            ))}
          </View>
        );
      })}
    </ScrollView>
  );
}
