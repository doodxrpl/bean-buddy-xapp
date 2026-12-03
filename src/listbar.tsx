// ONE shared BEAN list: the same search + sort (number, rarity, name) + filter (trait, family) bar and the same unlimited grid
// everywhere a list of BEANs appears (Beans, Parade entries, Moved Away, My BEANs). Never caps how many BEANs it shows.
import React, { useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, RefreshControl, ScrollView, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { C, famColor, FAMILY_EMOJI } from './theme';
import { BeanLite, CensusBean } from './api';
import { useBeanville } from './data';
import { BeanThumb, Chip, Muted, fmt, pad, s, slotLabel, fs } from './ui';
import { t as tr, Key } from './i18n';

export type ListTrait = { key: string; name: string; slot: string };
export type ListBean = BeanLite & { rank?: number | null; traits?: ListTrait[]; sub?: string; extra?: any };
export const traitKey = (slot: string, name: string) => `${slot}|${name}`;

/** Wrap census beans as list items (traits come from the 8-layer look). */
export function useCensusItems(d: ReturnType<typeof useBeanville>, beans: CensusBean[]): ListBean[] {
  return useMemo(() => beans.map((b) => ({
    ...b, rank: b.rank || null,
    traits: d.lookOf(b).filter((x) => x.trait).map((x) => ({ key: traitKey(x.slot.id, x.trait!.name), name: x.trait!.name, slot: slotLabel(x.slot.id, x.slot.label) })),
  })), [beans, d.traits, d.slots]);
}

type SortId = 'num' | 'rarity' | 'name';
const SORTS: { id: SortId; label: Key }[] = [{ id: 'num', label: 'list.sort.num' }, { id: 'rarity', label: 'list.sort.rarity' }, { id: 'name', label: 'list.sort.name' }];

export function BeanList({
  items, onBean, header, onRefresh, subOf, renderItem, singleColumn, empty, unitLabel, noun,
}: {
  items: ListBean[]; onBean: (id: string) => void; header?: React.ReactNode; onRefresh?: () => Promise<void> | void;
  subOf?: (b: ListBean) => string | undefined; renderItem?: (b: ListBean, size: number) => React.ReactElement;
  singleColumn?: boolean; empty?: string; unitLabel?: string; noun?: string;
}) {
  const d = useBeanville();
  const { width } = useWindowDimensions();
  const [q, setQ] = useState('');
  const [fam, setFam] = useState<string | null>(null);
  const [trait, setTrait] = useState<ListTrait | null>(null);
  const [sort, setSort] = useState<SortId>('num');
  const [asc, setAsc] = useState(true);
  const [pick, setPick] = useState(false);
  const [busy, setBusy] = useState(false);

  const list = useMemo(() => {
    const term = q.trim().toLowerCase().replace(/^#/, '');
    const L = items.filter((b) => (!fam || b.family === fam) && (!trait || b.traits?.some((t) => t.key === trait.key))
      && (!term || b.name.toLowerCase().includes(term) || String(b.number) === term.replace(/^0+/, '') || b.traits?.some((t) => t.name.toLowerCase().includes(term))));
    const dir = asc ? 1 : -1;
    const rankOf = (b: ListBean) => b.rank || d.byId.get(b.nftokenId.toUpperCase())?.rank || 0;
    return [...L].sort((a, b) => {
      if (sort === 'name') return dir * a.name.localeCompare(b.name) || a.number - b.number;
      if (sort === 'rarity') { const ra = rankOf(a) || 1e9, rb = rankOf(b) || 1e9; return dir * (ra - rb) || a.number - b.number; } // asc = rarest first
      return dir * (a.number - b.number);
    });
  }, [items, q, fam, trait, sort, asc, d.byId]);

  const traitChoices = useMemo(() => {
    const m = new Map<string, ListTrait & { n: number }>();
    for (const b of items) for (const t of b.traits || []) { const e = m.get(t.key); if (e) e.n++; else m.set(t.key, { ...t, n: 1 }); }
    return [...m.values()].sort((a, b) => a.slot.localeCompare(b.slot) || a.name.localeCompare(b.name));
  }, [items]);

  const cols = singleColumn ? 1 : Math.max(2, Math.floor((width - 14) / 170));
  const size = Math.floor((width - 14) / cols) - 10;
  const families = d.families.length ? d.families : [{ id: 'jelly', name: 'Jelly Jar Heights' }, { id: 'pantry', name: 'Pantry Row' }, { id: 'odd', name: 'The Odd Lot' }];
  const filtered = !!(q || fam || trait);

  const bar = (
    <View style={{ paddingHorizontal: 6, paddingTop: 4 }}>
      <TextInput value={q} onChangeText={setQ} placeholder={tr('list.search')} placeholderTextColor={C.soft} testID="bean-search"
        style={{ backgroundColor: C.surface, borderRadius: 14, borderWidth: 2, borderColor: C.line, padding: 12, fontSize: 16, color: C.ink }} />
      <Text style={bs.lbl}>{tr('list.sort')}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {SORTS.map((x) => (
          <Chip key={x.id} label={`${tr(x.label)}${sort === x.id ? (asc ? (x.id === 'rarity' ? ` · ${tr('list.rarestFirst')}` : ' ↑') : (x.id === 'rarity' ? ` · ${tr('list.commonestFirst')}` : ' ↓')) : ''}`}
            active={sort === x.id} onPress={() => { if (sort === x.id) setAsc(!asc); else { setSort(x.id); setAsc(true); } }} />
        ))}
      </View>
      <Text style={bs.lbl}>{tr('list.filter')}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }}>
        <Chip label={tr('list.allHoods')} active={!fam} onPress={() => setFam(null)} />
        {families.map((f) => <Chip key={f.id} label={`${FAMILY_EMOJI[f.id] || ''} ${f.name}`} active={fam === f.id} color={famColor(f.id)} onPress={() => setFam(fam === f.id ? null : f.id)} />)}
      </ScrollView>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' }}>
        <Chip label={trait ? `${tr('list.trait')}: ${trait.name} ✕` : `${tr('list.trait')} ▾`} active={!!trait} onPress={() => (trait ? setTrait(null) : setPick(true))} />
        {filtered && <Chip label={tr('list.clear')} onPress={() => { setQ(''); setFam(null); setTrait(null); }} />}
      </View>
      <Muted style={{ marginBottom: 6 }}>{filtered ? tr('list.matchOf', { n: fmt(list.length), m: fmt(items.length), noun: noun || unitLabel || tr('list.unit') }) : tr('list.count', { n: fmt(list.length), noun: noun || unitLabel || tr('list.unit') })}</Muted>
    </View>
  );

  return (
    <View style={{ flex: 1 }}>
      <FlatList key={cols} data={list} numColumns={cols} keyExtractor={(b) => b.nftokenId}
        contentContainerStyle={{ padding: 7, paddingBottom: 40 }} initialNumToRender={12} windowSize={5}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={<View>{header}{bar}</View>}
        ListEmptyComponent={<Muted style={{ padding: 16 }}>{empty || tr('list.empty')}</Muted>}
        refreshControl={onRefresh ? <RefreshControl refreshing={busy} onRefresh={async () => { setBusy(true); await onRefresh(); setBusy(false); }} /> : undefined}
        renderItem={({ item }) => renderItem ? renderItem(item, size) : (
          <BeanThumb bean={item} size={size} onPress={() => onBean(item.nftokenId)} sub={subOf ? subOf(item) : item.sub} main={d.mains.has(item.nftokenId.toUpperCase())} />
        )} />
      <Modal visible={pick} transparent animationType="slide" onRequestClose={() => setPick(false)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' }}>
          <View style={{ backgroundColor: C.bg, borderTopLeftRadius: 22, borderTopRightRadius: 22, maxHeight: '75%', padding: 14 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><Text style={s.h}>{tr('list.filterTrait')}</Text><Chip label={tr('close')} onPress={() => setPick(false)} /></View>
            {traitChoices.length === 0 ? <Muted>{tr('list.noTraits')}</Muted> : (
              <ScrollView>
                {traitChoices.map((t) => (
                  <Pressable key={t.key} onPress={() => { setTrait(t); setPick(false); }} style={s.row}>
                    <View style={{ flex: 1 }}><Text style={s.rowT}>{t.name}</Text><Muted style={{ fontSize: fs(12) }}>{t.slot}</Muted></View>
                    <Text style={s.count}>{t.n}</Text>
                  </Pressable>
                ))}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}
const bs = { lbl: { fontSize: fs(10), fontWeight: '900' as const, color: C.soft, letterSpacing: 1, marginTop: 6, marginBottom: 3 } };
export { pad };
