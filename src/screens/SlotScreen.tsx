// Playable mint-reveal DEMO styled as a casino slot cabinet: marquee, 8 vertical reels, pull-down lever, LCD readouts, coin shower.
// Nothing is minted or charged; uses only public census/catalog data. Web twin: demo-slot/template.html
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Modal, PanResponder, Platform, Pressable, ScrollView, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import * as Haptics from 'expo-haptics';
import { useBeanville } from '../data';
import { Chip, Loading, Muted, OpenBtn, fmt, pad, tierLabel } from '../ui';
import { t as tt, num as nf, Key } from '../i18n';
import { C, TIER } from '../theme';
import { ipfs } from '../api';
import { liveMintEnabled } from '../liveMint';
import { IS_XAPP } from '../xapp';

const TIERS = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic'];
const EXTRA_MS: Record<string, number> = { common: 0, uncommon: 350, rare: 800, epic: 1300, legendary: 1900, mythic: 2500 };
// short slot names for the tiny reel footers (translated; fall back to the id)
const LBL = (slot: string) => { const k = `slotS.${slot}` as Key; const v = tt(k); return v === k ? slot : v; };
// where each slot's art lives inside its 1:1 layer image: [cx, cy, zoom] (measured from the site's trait art) so tiny reel cells show the item, not empty canvas
const FOCUS: Record<string, [number, number, number]> = { background: [0.5, 0.5, 1], body: [0.486, 0.623, 1.06], face: [0.533, 0.511, 2.4], clothing: [0.481, 0.765, 1.54], head: [0.478, 0.333, 1.55], leftHand: [0.278, 0.895, 2.4], rightHand: [0.78, 0.823, 2.4], accessory: [0.507, 0.477, 1.79] };
const GOLD = '#FDBD02', GOLD2 = '#FFE27A', PURPLE = '#4a1a86', DEEP = '#2b0f52', CREAM = '#FFF3D6';
const MAYOR = 'https://xrplhome.io/bean-machine/img/mayor.webp';
const LEVER_W = 54, ARM = 150;
const oddsTier = (o: number) => (o >= 500 ? 'mythic' : o >= 170 ? 'legendary' : o >= 100 ? 'epic' : o >= 70 ? 'rare' : o >= 40 ? 'uncommon' : 'common');
const maxTier = (a: string, b: string) => TIERS[Math.max(TIERS.indexOf(a), TIERS.indexOf(b))];
const beanTier = (rank: number, ranked: number) => { if (!rank) return 'Unranked'; // English id; shown through tierLabel()
  const p = rank / ranked; return p <= 0.01 ? 'Mythic' : p <= 0.05 ? 'Legendary' : p <= 0.15 ? 'Epic' : p <= 0.35 ? 'Rare' : p <= 0.6 ? 'Uncommon' : 'Common'; };
const hap = (fn: () => Promise<any>) => { if (Platform.OS !== 'web') fn().catch(() => {}); };
const shortOdds = (o: number) => (o >= 10000 ? Math.round(o / 1000) + 'k' : o >= 1000 ? nf(o / 1000, 1) + 'k' : String(o));

type Layer = { slot: string; name: string; tier: string; odds: number; img?: string; blank: boolean };
type Item = { u?: string; q?: boolean; t?: string };

/** one reel cell: art zoomed onto the slot's region, or the "?" bean, or text */
function Cell({ item, slot, size }: { item: Item; slot: string; size: number }) {
  const [cx, cy, z] = FOCUS[slot] || [0.5, 0.5, 1];
  return (
    <View style={{ width: size, height: size, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', borderBottomWidth: 1, borderBottomColor: '#0002' }}>
      {item.u ? <Image source={item.u} cachePolicy="disk" contentFit="fill" style={{ position: 'absolute', width: size * z, height: size * z, left: size / 2 - cx * size * z, top: size / 2 - cy * size * z }} />
        : item.q ? <View style={{ width: size * 0.62, height: size * 0.7, borderRadius: size * 0.3, backgroundColor: GOLD, borderWidth: 2, borderColor: '#7a3b00', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#7a3b00', fontWeight: '900', fontSize: size * 0.4 }}>?</Text></View>
        : <Text style={{ color: PURPLE, fontWeight: '900', fontSize: Math.max(7, size * 0.22), textAlign: 'center' }}>{item.t}</Text>}
    </View>
  );
}

function Reel({ k, layer, items, land, size, run, dur, landed, onLanded }: { k: number; layer: Layer; items: Item[]; land: number; size: number; run: number; dur: number; landed: boolean; onLanded: (k: number) => void }) {
  const y = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    y.setValue(0);
    if (!run) return;
    const a = Animated.timing(y, { toValue: -(land - 1) * size, duration: dur, easing: Easing.bezier(0.12, 0.62, 0.18, 1), useNativeDriver: true });
    a.start();
    const t = setTimeout(() => onLanded(k), dur);
    return () => { a.stop(); clearTimeout(t); };
  }, [run]); // eslint-disable-line
  const spinning = run > 0 && !landed;
  const tc = TIER[layer.tier];
  return (
    <View style={{ flex: 1, backgroundColor: CREAM, borderLeftWidth: k ? 1 : 0, borderLeftColor: '#5a3a00' }}>
      <View style={{ height: size * 3, overflow: 'hidden' }}>
        <Animated.View style={{ transform: [{ translateY: y }], opacity: spinning ? 0.82 : 1 }}>
          {items.map((it, i) => <Cell key={i} item={it} slot={layer.slot} size={size} />)}
        </Animated.View>
        {landed && <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: size, height: size, borderWidth: 2, borderColor: tc, ...(TIERS.indexOf(layer.tier) >= 2 ? { shadowColor: tc, shadowOpacity: 1, shadowRadius: 6, elevation: 6 } : {}) }} />}
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, height: size * 0.7, backgroundColor: '#00000055' }} />
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: size * 0.7, backgroundColor: '#00000055' }} />
      </View>
      <View style={{ minHeight: 30, backgroundColor: landed ? tc : '#1b0a30', alignItems: 'center', justifyContent: 'center', paddingVertical: 2 }}>
        <Text style={{ color: landed && layer.tier === 'legendary' ? '#1a0a00' : '#fff', fontSize: 9, fontWeight: '900' }} numberOfLines={1}>{landed ? `1/${shortOdds(layer.odds)}` : LBL(layer.slot)}</Text>
        {landed && <Text style={{ color: layer.tier === 'legendary' ? '#1a0a00' : '#fff', fontSize: 6.5, fontWeight: '900', textTransform: 'uppercase' }} numberOfLines={1}>{layer.blank ? tt('slot.none') : tierLabel(layer.tier)}</Text>}
      </View>
    </View>
  );
}

/** chasing marquee bulbs around a box; flashes all together on jackpot */
function Bulbs({ w, h, jackpot }: { w: number; h: number; jackpot: boolean }) {
  const [t, setT] = useState(0);
  useEffect(() => { const id = setInterval(() => setT((x) => x + 1), jackpot ? 160 : 130); return () => clearInterval(id); }, [jackpot]);
  const gap = 17; const nx = Math.max(4, Math.floor(w / gap)), ny = Math.max(2, Math.floor(h / gap));
  const pts: { x: number; y: number }[] = [];
  for (let i = 0; i < nx; i++) pts.push({ x: 6 + (i * (w - 12)) / (nx - 1), y: 4 });
  for (let i = 1; i < ny; i++) pts.push({ x: w - 6, y: 4 + (i * (h - 8)) / (ny - 1) });
  for (let i = nx - 2; i >= 0; i--) pts.push({ x: 6 + (i * (w - 12)) / (nx - 1), y: h - 4 });
  for (let i = ny - 2; i >= 1; i--) pts.push({ x: 6, y: 4 + (i * (h - 8)) / (ny - 1) });
  return <>{pts.map((p, i) => { const on = jackpot ? (i + t) % 2 === 0 : (i + t) % 6 < 3;
    return <View key={i} pointerEvents="none" style={{ position: 'absolute', left: p.x - 4, top: p.y - 4, width: 8, height: 8, borderRadius: 4, backgroundColor: on ? '#FFF2A8' : '#7a5a10', ...(on ? { shadowColor: '#FFD43B', shadowOpacity: 1, shadowRadius: 5, elevation: 4 } : {}) }} />; })}</>;
}

function CoinShower({ run }: { run: number }) {
  const coins = useMemo(() => Array.from({ length: 34 }, (_, i) => ({ x: Math.random(), d: Math.random() * 900, s: 18 + Math.random() * 14, v: new Animated.Value(0) })), [run]);
  const { height } = useWindowDimensions();
  useEffect(() => { if (!run) return; coins.forEach((c) => Animated.timing(c.v, { toValue: 1, duration: 1800 + Math.random() * 900, delay: c.d, easing: Easing.in(Easing.quad), useNativeDriver: true }).start()); }, [run]); // eslint-disable-line
  if (!run) return null;
  return <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, overflow: 'hidden' }}>
    {coins.map((c, i) => <Animated.Text key={i} style={{ position: 'absolute', left: `${c.x * 92}%`, top: -40, fontSize: c.s, transform: [{ translateY: c.v.interpolate({ inputRange: [0, 1], outputRange: [0, height + 60] }) }, { rotate: c.v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${360 * (i % 2 ? 2 : -2)}deg`] }) }] }}>{i % 7 === 0 ? '🫘' : '🪙'}</Animated.Text>)}
  </View>;
}

export default function SlotScreen() {
  const d = useBeanville();
  const { width } = useWindowDimensions();
  const [num, setNum] = useState(660);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [q, setQ] = useState('');
  const [fakePay, setFakePay] = useState(!IS_XAPP); // inside Xaman there is never a fake "Pay" dialog: nothing that looks like a sign request
  const [payLeft, setPayLeft] = useState<number | null>(null);
  const [run, setRun] = useState(0);
  const [landed, setLanded] = useState<boolean[]>(Array(8).fill(false));
  const [jackpot, setJackpot] = useState(false);
  const [shower, setShower] = useState(0);
  const [toast, setToast] = useState('');
  const [strips, setStrips] = useState<{ items: Item[]; land: number }[] | null>(null);
  const payTimer = useRef<any>(null);
  const flash = useRef(new Animated.Value(0)).current;
  const [flashColor, setFlashColor] = useState('#FFD43B');
  const pull = useRef(new Animated.Value(0)).current;
  const busyRef = useRef(false);
  const startRef = useRef<() => void>(() => {});

  const bean = useMemo(() => d.beans.find((b) => b.number === num) || d.beans.find((b) => b.number === 660) || d.beans[0], [d.beans, num]);
  const counts = useMemo(() => {
    const trait = new Map<string, number>(); const blank = new Map<string, number>(); let n = 0;
    for (const b of d.beans) { if (!b.look) continue; n++; for (const { slot, trait: t } of d.lookOf(b)) { if (t) trait.set(t.id, (trait.get(t.id) || 0) + 1); else blank.set(slot.id, (blank.get(slot.id) || 0) + 1); } }
    return { trait, blank, n };
  }, [d.beans]);
  const layers: Layer[] = useMemo(() => !bean ? [] : d.lookOf(bean).map(({ slot, trait }) => {
    if (!trait) { const c = counts.blank.get(slot.id) || 1; const o = counts.n / c; return { slot: slot.id, name: tt('slot.none'), tier: oddsTier(o), odds: Math.round(o), blank: true }; }
    const o = counts.n / Math.max(1, counts.trait.get(trait.id) || 1);
    return { slot: slot.id, name: trait.name, tier: maxTier(TIERS.includes(trait.tier) ? trait.tier : 'common', oddsTier(o)), odds: Math.round(o), img: d.traitImg(trait.id), blank: false };
  }), [bean, counts, d.traits]);
  // a few art-backed fillers per slot for the idle + spinning strips
  const pools = useMemo(() => { const m: Record<string, string[]> = {}; for (const t of d.traits.values()) { const u = d.traitImg(t.id); if (u && !/-st[0-9a-f]+$/.test(t.id)) (m[t.slot] = m[t.slot] || []).push(u); } for (const s in m) m[s] = m[s].sort(() => Math.random() - 0.5).slice(0, 6); return m; }, [d.traits]);
  const filler = useCallback((slot: string, not?: string): Item => { const p = (pools[slot] || []).filter((u) => u !== not); return p.length ? { u: p[Math.floor(Math.random() * p.length)] } : { t: LBL(slot) }; }, [pools]);
  const idle = useMemo(() => layers.map((l) => ({ items: [filler(l.slot), { q: true }, filler(l.slot)] as Item[], land: 1 })), [layers, filler]);

  const durs = useMemo(() => { let t = 1500; return layers.map((l) => (t += 550 + EXTRA_MS[l.tier])); }, [layers]);
  const reset = useCallback(() => { setRun(0); setLanded(Array(8).fill(false)); setJackpot(false); setStrips(null); setShower(0); }, []);
  useEffect(() => { reset(); }, [num]); // eslint-disable-line
  useEffect(() => () => clearInterval(payTimer.current), []);
  const say = (m: string) => { setToast(m); setTimeout(() => setToast(''), 2200); };

  const spin = useCallback(() => {
    setLanded(Array(8).fill(false)); setJackpot(false); setShower(0);
    setStrips(layers.map((l, k) => {
      const m = 10 + Math.round(durs[k] / 380);
      const items: Item[] = [filler(l.slot), { q: true }, filler(l.slot)];
      for (let i = 0; i < m - 3; i++) items.push(filler(l.slot, l.img));
      items.push(filler(l.slot), l.img ? { u: l.img } : l.blank ? { t: '∅' } : { t: l.name }, filler(l.slot));
      return { items, land: items.length - 2 };
    }));
    setRun((r) => r + 1);
  }, [layers, durs, filler]);

  const start = useCallback(() => {
    if (!fakePay) return spin();
    let n = 5; setPayLeft(n); hap(() => Haptics.selectionAsync());
    payTimer.current = setInterval(() => { n--; setPayLeft(n); hap(() => Haptics.selectionAsync()); if (n <= 0) { clearInterval(payTimer.current); setTimeout(() => { setPayLeft(null); spin(); }, 450); } }, 700);
  }, [fakePay, spin]);

  const onLanded = useCallback((k: number) => {
    setLanded((p) => { const c = [...p]; c[k] = true; return c; });
    const ti = TIERS.indexOf(layers[k]?.tier || 'common');
    hap(() => ti >= 3 ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success) : ti >= 1 ? Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium) : Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light));
    if (ti >= 3) { setFlashColor(ti >= 4 ? '#FFD43B' : '#E599F7'); flash.setValue(0.85); Animated.timing(flash, { toValue: 0, duration: 650, useNativeDriver: true }).start(); }
    if (k === 7) setTimeout(() => { setJackpot(true); setShower((s) => s + 1); hap(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)); }, 500);
  }, [layers]);

  const busy = (run > 0 && !jackpot) || payLeft != null;
  busyRef.current = busy; startRef.current = start;
  const springBack = () => Animated.spring(pull, { toValue: 0, friction: 4, tension: 120, useNativeDriver: false }).start();
  const pan = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderGrant: () => { pull.stopAnimation(); },
    onPanResponderMove: (_, g) => { if (!busyRef.current) pull.setValue(Math.max(0, Math.min(1, g.dy / (ARM * 0.78)))); },
    onPanResponderRelease: (_, g) => {
      if (busyRef.current) { springBack(); return; }
      const moved = Math.abs(g.dy) > 6;
      const fire = () => { hap(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy)); springBack(); startRef.current(); };
      if (!moved) Animated.timing(pull, { toValue: 1, duration: 260, useNativeDriver: false }).start(fire);
      else if ((g.dy / (ARM * 0.78)) > 0.8) fire(); else springBack();
    },
  }), []); // eslint-disable-line

  if (!d.ready || !bean) return <Loading error={d.error} onRetry={d.refresh} />;
  const bt = beanTier(bean.rank, d.ranked);
  const rarest = [...layers].filter((l) => !l.blank).sort((a, b) => b.odds - a.odds)[0];
  const cabW = Math.min(width - 12 - LEVER_W, 600), reelsW = cabW - 2 * 11 - 2 * 6, cell = Math.floor(reelsW / 8);
  const lastK = landed.lastIndexOf(true); const last = lastK >= 0 ? layers[lastK] : null;
  const list = d.beans.filter((b) => b.look && (!q || String(b.number).includes(q.replace('#', '')) || b.name.toLowerCase().includes(q.toLowerCase()))).sort((a, b) => a.number - b.number).slice(0, 80);
  const lcd = (label: string, text: string, flex: number) => (
    <View style={{ flex, backgroundColor: '#1a0d00', borderRadius: 8, borderWidth: 2, borderColor: GOLD, paddingVertical: 4, paddingHorizontal: 4, alignItems: 'center', justifyContent: 'center', marginHorizontal: 2, minHeight: 44 }}>
      <Text style={{ color: '#a97a30', fontSize: 8, fontWeight: '900', letterSpacing: 1 }}>{label}</Text>
      <Text numberOfLines={1} adjustsFontSizeToFit style={{ color: '#ffb000', fontWeight: '900', fontSize: 15, fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace', textShadowColor: '#ff8a00', textShadowRadius: 6 }}>{text}</Text>
    </View>);
  const armH = pull.interpolate({ inputRange: [0, 1], outputRange: [ARM, ARM * 0.22] });
  const knobS = pull.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 1.3, 1] });

  return (
    <View style={{ flex: 1, backgroundColor: DEEP }}>
      <ScrollView contentContainerStyle={{ padding: 6, paddingBottom: 60, alignItems: 'center' }}>
        <View style={{ backgroundColor: '#FDBD0222', borderWidth: 1.5, borderStyle: 'dashed', borderColor: GOLD, borderRadius: 12, padding: 7, alignSelf: 'stretch', marginBottom: 8 }}>
          <Text style={{ textAlign: 'center', fontWeight: '800', color: GOLD2, fontSize: 12 }}>{tt('slot.demo')}</Text>
          {!liveMintEnabled() && (
            <View style={{ alignSelf: 'stretch', marginTop: 4 }}>
              <Text style={{ textAlign: 'center', color: GOLD2, fontSize: 11 }}>{tt('slot.toMint')}</Text>
              <OpenBtn page="mint" label={tt('mint.btn')} primary wide />
            </View>
          )}
        </View>

        <View style={{ width: cabW + LEVER_W, paddingRight: LEVER_W }}>
          {/* CABINET */}
          <View style={{ width: cabW, backgroundColor: GOLD, borderTopLeftRadius: cabW * 0.2, borderTopRightRadius: cabW * 0.2, borderBottomLeftRadius: 16, borderBottomRightRadius: 16, padding: 8, borderWidth: 3, borderColor: '#8a5a00',
            shadowColor: jackpot ? '#FFD43B' : '#000', shadowOpacity: jackpot ? 1 : 0.6, shadowRadius: jackpot ? 24 : 12, elevation: 10 }}>
            <View style={{ backgroundColor: DEEP, borderTopLeftRadius: cabW * 0.17, borderTopRightRadius: cabW * 0.17, borderBottomLeftRadius: 8, borderBottomRightRadius: 8, padding: 3 }}>
              {/* marquee */}
              <View style={{ height: cabW * 0.3, borderTopLeftRadius: cabW * 0.15, borderTopRightRadius: cabW * 0.15, borderBottomLeftRadius: 8, borderBottomRightRadius: 8, backgroundColor: PURPLE, borderWidth: 3, borderColor: GOLD, justifyContent: 'center', overflow: 'visible' }}>
                <Bulbs w={cabW - 22} h={cabW * 0.3 - 6} jackpot={jackpot} />
                <View style={{ paddingLeft: 12, paddingRight: cabW * 0.25, alignItems: 'center' }}>
                  <Text style={{ color: GOLD2, fontWeight: '900', fontSize: 9, letterSpacing: 2 }}>{tt('slot.mayor')}</Text>
                  <Text numberOfLines={1} adjustsFontSizeToFit style={{ color: '#FFD43B', fontWeight: '900', fontSize: cabW * 0.098, textShadowColor: '#b27800', textShadowOffset: { width: 0, height: 3 }, textShadowRadius: 1 }}>BEAN BUDDY</Text>
                  <Text style={{ color: '#fff', fontWeight: '900', fontSize: 9, letterSpacing: 3 }}>{tt('slot.reveal')}</Text>
                </View>
                <Image source={MAYOR} contentFit="contain" style={{ position: 'absolute', right: 8, bottom: 6, width: cabW * 0.22, height: cabW * 0.3, transform: [{ rotate: jackpot ? '6deg' : '-2deg' }] }} />
              </View>

              {/* monitor */}
              <View style={{ marginTop: 6, borderRadius: 10, borderWidth: 3, borderColor: '#b9bfd0', backgroundColor: '#12041f', flexDirection: 'row', alignItems: 'center', padding: 6 }}>
                <View style={{ flex: 1, alignItems: 'center' }}>
                  <Text style={{ color: GOLD2, fontWeight: '900', fontSize: 9 }}>{tt('slot.bean')}</Text>
                  <Text style={{ color: '#ffb000', fontWeight: '900', fontSize: 15, fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace' }}>{pad(bean.number)}</Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', width: 26, justifyContent: "space-between", marginTop: 4 }}>
                    {landed.map((l, i) => <View key={i} style={{ width: 11, height: 11, borderRadius: 6, marginBottom: 3, backgroundColor: l ? '#3dff7a' : '#3a2a10' }} />)}
                  </View>
                </View>
                <View style={{ width: cabW * 0.42, height: cabW * 0.42, borderRadius: 10, borderWidth: 3, borderColor: GOLD, backgroundColor: '#5a1f9a', overflow: 'hidden', ...(jackpot && ['Mythic', 'Legendary', 'Epic'].includes(bt) ? { shadowColor: TIER[bt.toLowerCase()], shadowOpacity: 1, shadowRadius: 14, elevation: 8 } : {}) }}>
                  {landed.every((x) => !x) && !jackpot && <View style={{ ...abs, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontSize: cabW * 0.2, opacity: 0.7 }}>🫘</Text></View>}
                  {layers.map((l, k) => landed[k] && l.img ? <Image key={k} source={l.img} style={abs} contentFit="contain" cachePolicy="disk" transition={300} /> : null)}
                  {jackpot && !layers.some((l) => l.img) && <Image source={ipfs(bean.imageUri)} style={abs} contentFit="contain" />}
                </View>
                <View style={{ flex: 1, alignItems: 'center' }}>
                  <Text style={{ color: GOLD2, fontWeight: '900', fontSize: 9 }}>{tt('slot.prize')}</Text>
                  <Text style={{ color: '#ffb000', fontWeight: '900', fontSize: 15, fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace' }}>{jackpot ? (bean.rank ? String(bean.rank) : '1/1') : '???'}</Text>
                  <Text style={{ color: GOLD2, fontWeight: '900', fontSize: 9 }}>{jackpot ? tierLabel(bt.toLowerCase()).toUpperCase() : tt('slot.tier')}</Text>
                </View>
              </View>
              <Text style={{ textAlign: 'center', color: '#fff', fontWeight: '800', fontSize: 11, marginVertical: 4 }}>{pad(bean.number)} · {bean.name}</Text>

              {/* reel window */}
              <View style={{ borderRadius: 10, borderWidth: 4, borderColor: '#b9bfd0', overflow: 'hidden', backgroundColor: '#12041f' }}>
                <View style={{ flexDirection: 'row', width: reelsW + 4 }}>
                  {layers.map((l, k) => { const s = (strips || idle)[k] || idle[k]; return <Reel key={bean.nftokenId + k + (strips ? 's' : 'i')} k={k} layer={l} items={s.items} land={s.land} size={cell} run={strips ? run : 0} dur={durs[k]} landed={landed[k]} onLanded={onLanded} />; })}
                </View>
                <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: cell * 1.5 - 1, height: 2, backgroundColor: '#ff2a3c', shadowColor: '#ff2a3c', shadowOpacity: 1, shadowRadius: 5, elevation: 6 }} />
              </View>

              {/* LCDs */}
              <View style={{ flexDirection: 'row', marginTop: 8 }}>
                {lcd(tt('slot.credit'), '3 XRP', 0.9)}
                {lcd(tt('slot.now'), jackpot ? `★ ${tt('slot.jackpot')} ★` : payLeft != null ? tt('slot.paying') : run > 0 && !last ? tt('slot.spinning') : last ? `${LBL(last.slot)}: ${last.name}`.toUpperCase() : tt('slot.pull'), 1.7)}
                {lcd(tt('slot.win'), jackpot ? (bean.rank ? tt('slot.rank', { a: fmt(bean.rank), b: fmt(d.ranked) }) : tt('slot.oneOfOne')) : last ? `1/${fmt(last.odds)}` : '—', 1.2)}
              </View>

              {/* deck */}
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }}>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                    <Chip label={`${pad(bean.number)} ▾`} onPress={() => !busy && setPickerOpen(true)} />
                    <Chip label="🎲" onPress={() => { if (busy) return; const L = d.beans.filter((b) => b.look); setNum(L[Math.floor(Math.random() * L.length)].number); }} />
                  </View>
                  {!IS_XAPP && <Pressable onPress={() => !busy && setFakePay(!fakePay)} style={{ paddingVertical: 4 }}>
                    <Text style={{ color: GOLD2, fontWeight: '800', fontSize: 11 }}>{fakePay ? '☑' : '☐'} {tt('slot.fakePay')}</Text>
                  </Pressable>}
                </View>
                <View style={{ alignItems: 'center' }}>
                  <Pressable disabled={busy} onPress={start} style={{ width: 68, height: 68, borderRadius: 34, backgroundColor: '#ff8a00', borderWidth: 3, borderColor: '#ffd36b', borderBottomWidth: 7, borderBottomColor: '#7a2b00', alignItems: 'center', justifyContent: 'center', opacity: busy ? 0.5 : 1 }}>
                    <Text style={{ color: '#3a1500', fontWeight: '900', fontSize: 15 }}>{jackpot ? tt('slot.again') : tt('slot.spin')}</Text>
                  </Pressable>
                  <Text style={{ color: '#fff', fontSize: 8, fontWeight: '900', marginTop: 2 }}>{tt('slot.bet')}</Text>
                </View>
              </View>

              {/* coin tray */}
              <View style={{ height: 40, marginTop: 8, borderRadius: 10, borderWidth: 3, borderColor: '#b9bfd0', backgroundColor: '#14082a', overflow: 'hidden', alignItems: 'center' }}>
                <View style={{ width: '76%', height: 8, backgroundColor: '#000', borderRadius: 4, marginTop: 5 }} />
                <Text style={{ color: '#FDBD0255', fontSize: 9, fontWeight: '900', letterSpacing: 4, position: 'absolute', bottom: 3 }}>{tt('slot.tray')}</Text>
                {jackpot && <Text style={{ position: 'absolute', bottom: 0, fontSize: 20 }}>🪙🪙🪙🪙🪙🪙🪙🪙</Text>}
              </View>
            </View>
          </View>

          {/* LEVER */}
          <View style={{ position: 'absolute', right: 0, top: cabW * 0.62, width: LEVER_W, height: ARM + 70 }}>
            <View style={{ position: 'absolute', left: 0, bottom: 6, width: 24, height: 64, borderRadius: 8, backgroundColor: GOLD, borderWidth: 2, borderColor: '#8a5a00' }} />
            <Animated.View style={{ position: 'absolute', left: 31, bottom: 38, marginLeft: -6, width: 12, height: armH, borderRadius: 6, backgroundColor: '#c9cfe0', borderRightWidth: 3, borderRightColor: '#6b7188' }}>
              <Animated.View {...pan.panHandlers} style={{ position: 'absolute', left: -17, top: -22, width: 46, height: 46, borderRadius: 23, backgroundColor: busy ? '#8a2a35' : '#e11d2e', borderWidth: 2, borderColor: '#5a000d', transform: [{ scale: knobS }],
                shadowColor: '#000', shadowOpacity: 0.6, shadowRadius: 6, elevation: 8, alignItems: 'flex-start', justifyContent: 'flex-start' }}>
                <View style={{ width: 14, height: 10, borderRadius: 7, backgroundColor: '#ffffffaa', marginLeft: 10, marginTop: 7 }} />
              </Animated.View>
            </Animated.View>
            <View style={{ position: 'absolute', left: 14, bottom: 22, width: 32, height: 32, borderRadius: 16, backgroundColor: '#b9bfd0', borderWidth: 2, borderColor: '#5d6478' }} />
            <Text style={{ position: 'absolute', left: 0, right: 0, bottom: -12, textAlign: 'center', color: GOLD2, fontWeight: '900', fontSize: 9 }}>{tt('slot.pullBang')}</Text>
          </View>
        </View>

        {jackpot && (
          <View style={{ alignSelf: 'stretch', marginTop: 22, backgroundColor: PURPLE, borderColor: GOLD, borderWidth: 3, borderRadius: 18, padding: 14, alignItems: 'center' }}>
            <Text style={{ color: GOLD, fontWeight: '900', letterSpacing: 2 }}>🎰 {tt('slot.jackpot')} 🎰</Text>
            <Text style={{ fontSize: 22, fontWeight: '900', color: GOLD2 }}>{bean.name} <Text style={{ fontSize: 15, color: '#cdb8f0' }}>{pad(bean.number)}</Text></Text>
            <Text style={{ fontSize: 32, fontWeight: '900', color: '#FFD43B' }}>{bean.rank ? tt('bean.rankOf', { a: fmt(bean.rank), b: fmt(d.ranked) }) : tt('bean.oneOfAKind')}</Text>
            <Text style={{ color: '#fff', backgroundColor: TIER[bt.toLowerCase()] || C.soft, fontWeight: '900', paddingHorizontal: 14, paddingVertical: 4, borderRadius: 8, overflow: 'hidden', marginVertical: 6 }}>{tierLabel(bt.toLowerCase())}</Text>
            <Text style={{ color: '#cdb8f0', textAlign: 'center' }}>{tt('slot.score', { n: nf(bean.score || 0, 2) })} · {tt('slot.born', { n: bean.bornRank || '–' })}{rarest ? ` · ${tt('slot.rarest', { name: rarest.name, odds: `1/${fmt(rarest.odds)}` })}` : ''}</Text>
            <View style={{ flexDirection: 'row', marginTop: 10 }}>
              <Chip label={`✏️ ${tt('slot.name')}`} onPress={() => say(tt('slot.noName'))} />
              <Chip label={`📤 ${tt('slot.share')}`} onPress={() => say(tt('slot.noShare'))} />
              <Chip label={`🔁 ${tt('slot.again2')}`} onPress={start} />
            </View>
            <Text style={{ color: '#cdb8f0', fontSize: 11, marginTop: 4 }}>{tt('slot.liveRank')}</Text>
          </View>
        )}
        <Text style={{ marginTop: 10, fontSize: 11, color: '#b9a3de', textAlign: 'center' }}>{tt('slot.footer')}</Text>
      </ScrollView>

      <CoinShower run={shower} />
      <Animated.View pointerEvents="none" style={{ ...abs, backgroundColor: flashColor, opacity: flash }} />
      {!!toast && <View style={{ position: 'absolute', bottom: 20, alignSelf: 'center', backgroundColor: '#000d', borderColor: GOLD, borderWidth: 1, padding: 10, borderRadius: 12 }}><Text style={{ color: '#fff', fontWeight: '700' }}>{toast}</Text></View>}

      <Modal visible={payLeft != null} transparent animationType="fade">
        <View style={{ flex: 1, backgroundColor: 'rgba(10,0,25,0.75)', alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ backgroundColor: '#fff', borderRadius: 20, padding: 22, width: 300, alignItems: 'center', borderWidth: 3, borderColor: GOLD }}>
            <Text style={{ backgroundColor: '#006BFF', color: '#fff', fontWeight: '900', paddingHorizontal: 10, paddingVertical: 3, borderRadius: 8, overflow: 'hidden' }}>Xaman</Text>
            <Text style={{ fontWeight: '800', fontSize: 16, marginTop: 6, color: C.ink }}>{tt('slot.payTitle')}</Text>
            <Text style={{ fontSize: 54, fontWeight: '900', color: PURPLE }}>{payLeft != null && payLeft > 0 ? payLeft : '✅'}</Text>
            <Muted>{tt('slot.waiting')}</Muted>
            <Text style={{ color: '#B02A2A', fontWeight: '800', fontSize: 12, marginTop: 8 }}>{tt('slot.noPay')}</Text>
            <View style={{ marginTop: 10 }}><Chip label={tt('cancel')} onPress={() => { clearInterval(payTimer.current); setPayLeft(null); say(tt('slot.cancelled')); }} /></View>
          </View>
        </View>
      </Modal>

      <Modal visible={pickerOpen} animationType="slide" onRequestClose={() => setPickerOpen(false)}>
        <View style={{ flex: 1, backgroundColor: C.bg, padding: 12, paddingTop: 40 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><Text style={{ fontSize: 18, fontWeight: '900', color: C.ink }}>{tt('slot.pick')}</Text><Chip label={tt('close')} onPress={() => setPickerOpen(false)} /></View>
          <PickerSearch q={q} setQ={setQ} />
          <ScrollView>{list.map((b) => (
            <Pressable key={b.nftokenId} onPress={() => { setNum(b.number); setPickerOpen(false); }} style={{ padding: 12, backgroundColor: '#fff', borderRadius: 10, marginBottom: 6, borderWidth: 1, borderColor: C.line }}>
              <Text style={{ fontWeight: '800', color: C.ink }}>{pad(b.number)} · {b.name}  <Text style={{ color: C.soft, fontWeight: '600' }}>{tt('rank', { n: b.rank ? nf(b.rank) : '–' })}</Text></Text>
            </Pressable>))}</ScrollView>
        </View>
      </Modal>
    </View>
  );
}
const abs = { position: 'absolute' as const, left: 0, right: 0, top: 0, bottom: 0, width: '100%' as const, height: '100%' as const };
function PickerSearch({ q, setQ }: { q: string; setQ: (s: string) => void }) {
  return <TextInput value={q} onChangeText={setQ} placeholder={tt('slot.search')} placeholderTextColor={C.soft}
    style={{ backgroundColor: '#fff', borderRadius: 12, borderWidth: 2, borderColor: C.line, padding: 10, marginVertical: 8, color: C.ink }} />;
}
