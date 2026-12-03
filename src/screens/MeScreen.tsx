// Me: Xaman only tells us WHICH address you hold (or you paste one for a read-only view). "My BEANs" is then read from the
// public XRP Ledger (account_nfts, BEAN issuer + taxon 1) and matched to Beanville's public /town and /census feeds.
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useAuth } from '../auth';
import { useBeanville } from '../data';
import { fetchOwnedBeans, shortAddr, BEAN_ISSUER } from '../ledger';
import { BeanList, ListBean, traitKey } from '../listbar';
import { Card, Chip, Muted, OpenBtn, fmt, pad, s, fs } from '../ui';
import { C } from '../theme';
import { t as tr, num } from '../i18n';
import { slotLabel } from '../ui';

export default function MeScreen({ onBean, onHome }: { onBean: (id: string) => void; onHome: (id: string) => void }) {
  const { wallet, ready, busy, error, inXapp, signIn, watch, signOut } = useAuth();
  const d = useBeanville();
  const [paste, setPaste] = useState('');
  const [owned, setOwned] = useState<{ id: string }[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    if (!wallet) return;
    setLoading(true); setErr(null);
    try { setOwned(await fetchOwnedBeans(wallet.address)); } catch (e: any) { setErr(e?.message || tr('me.ledgerErr')); }
    setLoading(false);
  }, [wallet?.address]);
  useEffect(() => { setOwned(null); load(); }, [load]);

  const items: ListBean[] = useMemo(() => (owned || []).map((o) => {
    const c = d.byId.get(o.id); const t = d.townById.get(o.id);
    if (c) return { ...c, rank: c.rank || null, sub: c.rank ? tr('rank', { n: num(c.rank) }) : tr('oneOfOne'),
      traits: d.lookOf(c).filter((x) => x.trait).map((x) => ({ key: traitKey(x.slot.id, x.trait!.name), name: x.trait!.name, slot: slotLabel(x.slot.id, x.slot.label) })) };
    if (t) return { ...t, name: t.name || `BEAN #${String(t.number).padStart(4, '0')}`, rank: null, traits: [], sub: tr('me.inTown') };
    return { nftokenId: o.id, number: 0, name: `BEAN ${o.id.slice(-6)}`, family: '', rank: null, traits: [], sub: tr('me.notPublic') };
  }), [owned, d.byId, d.townById, d.traits]);

  const mainHome = useMemo(() => {
    for (const it of items) { const nm = d.mains.get(it.nftokenId.toUpperCase()); if (nm) return { id: it.nftokenId, name: nm, bean: it }; }
    return null;
  }, [items, d.mains]);

  if (!ready) return <View style={s.center}><ActivityIndicator color={C.bean} /></View>;

  if (!wallet) return (
    <ScrollView contentContainerStyle={{ padding: 16 }} keyboardShouldPersistTaps="handled">
      {inXapp ? (
        <Card>
          <Text style={s.title}>{tr('me.see')}</Text>
          <Muted>{tr('me.xappNote')}</Muted>
          {error && <Text style={{ color: C.danger, marginTop: 10, fontWeight: '700', fontSize: fs(15) }}>{error}</Text>}
        </Card>
      ) : (
      <Card>
        <Text style={s.title}>{tr('me.see')}</Text>
        <Muted>{tr('me.signNote')}</Muted>
        <Muted style={{ marginTop: 8 }}>{tr('me.signNote2')}</Muted>
        <Pressable onPress={signIn} disabled={busy} style={{ marginTop: 14, backgroundColor: '#006BFF', borderRadius: 14, padding: 14, alignItems: 'center', opacity: busy ? 0.6 : 1 }}>
          {busy ? <ActivityIndicator color="#fff" /> : <Text style={{ color: '#fff', fontWeight: '900', fontSize: 16 }}>{tr('me.signIn')}</Text>}
        </Pressable>
        {error && <Text style={{ color: C.danger, marginTop: 10, fontWeight: '700', fontSize: fs(16)}}>{error}</Text>}
      </Card>
      )}
      <Card>
        <Text style={[s.rowT, { fontSize: 17 }]}>{inXapp ? tr('me.paste') : tr('me.pasteOr')}</Text>
        <Muted>{tr('me.pasteNote')}</Muted>
        <TextInput value={paste} onChangeText={setPaste} placeholder="r…" placeholderTextColor={C.soft} autoCapitalize="none" autoCorrect={false}
          style={{ backgroundColor: C.surface, borderRadius: 14, borderWidth: 2, borderColor: C.line, padding: 12, fontSize: 16, color: C.ink, marginTop: 8 }} />
        <Pressable onPress={() => { if (watch(paste)) setPaste(''); }} style={{ marginTop: 10, backgroundColor: C.bean, borderRadius: 14, padding: 12, alignItems: 'center' }}>
          <Text style={{ color: '#fff', fontWeight: '900', fontSize: fs(16)}}>{tr('me.show')}</Text>
        </Pressable>
      </Card>
    </ScrollView>
  );

  const header = (
    <View style={{ paddingHorizontal: 6 }}>
      <Card>
        <Muted>{wallet.verified ? (inXapp ? tr('me.acctXaman') : tr('me.signedIn')) : tr('me.readonly')}</Muted>
        <Text style={{ fontFamily: 'monospace', color: C.ink, fontSize: 18, fontWeight: '800', marginTop: 2 }}>{shortAddr(wallet.address)}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 }}>
          <Chip label={tr('refresh')} onPress={load} />{!(inXapp && wallet.verified) && <Chip label={wallet.verified ? tr('me.signOut') : tr('me.change')} onPress={signOut} />}
        </View>
      </Card>
      {mainHome && (
        <Card>
          <Muted>{tr('me.mainBean')}</Muted>
          <Text style={s.title}>{mainHome.bean.name}</Text>
          <Muted>{mainHome.name}</Muted>
          <View style={{ flexDirection: 'row', marginTop: 8 }}><Chip label={tr('me.openHome')} onPress={() => onHome(mainHome.id)} /></View>
        </Card>
      )}
      <Text style={s.h}>{tr('me.myBeans')} {owned ? `(${fmt(owned.length)})` : ''}</Text>
      {loading && <ActivityIndicator color={C.bean} style={{ margin: 8 }} />}
      {err && <Text style={{ color: '#C92A2A', fontWeight: '700', fontSize: fs(16)}}>{err}</Text>}
      {owned && owned.length === 0 && !loading && <Muted>{tr('me.none', { issuer: `${BEAN_ISSUER.slice(0, 5)}…` })}</Muted>}
    </View>
  );
  return (
    <BeanList items={items} onBean={onBean} header={header} onRefresh={load} noun={tr('me.noun')}
      empty={loading ? tr('me.reading') : tr('me.empty')} />
  );
}
