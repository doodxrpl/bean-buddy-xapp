import React, { useEffect, useState } from 'react';
import { Modal, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { DataProvider, useBeanville } from './src/data';
import { BeanDetail, Chip, DoodCredit, fs } from './src/ui';
import { C } from './src/theme';
import { CHRIS_HOME_ID } from './src/api';
import HomeScreen from './src/screens/HomeScreen';
import BeansScreen from './src/screens/BeansScreen';
import WeekScreen, { StatusStrip } from './src/screens/WeekScreen';
import ParadeScreen from './src/screens/ParadeScreen';
import ArcadeScreen from './src/screens/ArcadeScreen';
import MoreScreen from './src/screens/MoreScreen';
import { listenForTaps, syncNotifications } from './src/notify';
import { initLang, t, useLang, Key } from './src/i18n';
import { LanguageList } from './src/screens/LanguageScreen';
import MeScreen from './src/screens/MeScreen';
import SlotScreen from './src/screens/SlotScreen';
import { AuthProvider } from './src/auth';
import { CREDIT, XAPP_LINKS } from './src/credit';
import { IS_XAPP, xappReady } from './src/xapp';
import { openExternal } from './src/links';

const ALL_TABS: { id: string; icon: string; label: Key }[] = [
  { id: 'week', icon: '🏡', label: 'tab.week' },
  { id: 'beans', icon: '🫘', label: 'tab.beans' },
  { id: 'parade', icon: '🎺', label: 'tab.parade' },
  { id: 'arcade', icon: '🎰', label: 'tab.arcade' },
  { id: 'slot', icon: '🎲', label: 'tab.reveal' },
  { id: 'me', icon: '👛', label: 'tab.me' },
  { id: 'more', icon: '⋯', label: 'tab.more' },
];
/** The slot-machine Reveal demo is hidden inside Xaman so the xApp does not show gambling-style UI (Xaman review). */
const TABS = IS_XAPP ? ALL_TABS.filter((t) => t.id !== 'slot') : ALL_TABS;



/** Tells Xaman the first screen is up (hides Xaman's loader screen). Only does anything inside the xApp. */
function XappReady() {
  const d = useBeanville();
  useEffect(() => { if (IS_XAPP && (d.ready || d.error)) xappReady(); }, [d.ready, d.error]);
  return null;
}

// Web preview only: ?tab=census&bean=<id> deep-links a screen (used for screenshots).
const q = Platform.OS === 'web' && typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;

export default function App() {
  const lang = useLang();
  const [langReady, setLangReady] = useState(IS_XAPP); // phones/browsers: wait a few ms for the saved language so there is no flash
  useEffect(() => { initLang().finally(() => setLangReady(true)); }, []);
  const [langOpen, setLangOpen] = useState(false);
  const [tab, setTab] = useState((q?.get('tab') === 'slot' && IS_XAPP) ? 'week' : (q?.get('tab') || 'week'));
  const [homeId, setHomeId] = useState(CHRIS_HOME_ID);
  const [bean, setBean] = useState<string | null>(q?.get('bean') || null);
  const [about, setAbout] = useState(q?.get('about') === '1');
  const openHome = (id: string) => { setHomeId(id); setTab('home'); };
  useEffect(() => { syncNotifications().catch(() => {}); return listenForTaps(); }, [lang]);
  if (!langReady) return <View style={{ flex: 1, backgroundColor: C.bean }} />;
  return (
    <SafeAreaProvider>
      <AuthProvider>
      <DataProvider>
        <XappReady />
        <View key={lang} style={{ flex: 1, backgroundColor: C.bg, alignItems: 'center' }}>
        <View style={{ flex: 1, width: '100%', maxWidth: 560 }}>
        <SafeAreaView style={{ flex: 1, backgroundColor: C.bean }} edges={['top']}>
          <StatusBar style="light" />
          <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 10 }}>
            <Text style={{ fontSize: 26 }}>🫘</Text>
            <View style={{ flex: 1, marginLeft: 8 }}>
              <Text style={{ color: '#fff', fontSize: 20, fontWeight: '900', letterSpacing: 0.5 }}>Bean Buddy</Text>
              <Text style={{ color: '#FFDDB0', fontSize: fs(11), fontWeight: '700' }}>{t('tagline')}</Text>
            </View>
            {tab === 'home' && <Chip label={t('back')} onPress={() => setTab('more')} />}
            <Pressable onPress={() => setLangOpen(true)} accessibilityLabel={t('lang.title')} style={{ minWidth: 40, minHeight: 40, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontSize: 22, color: '#fff' }}>🌐</Text></Pressable>
            <Pressable onPress={() => setAbout(true)} hitSlop={10} accessibilityLabel={t('about.title')} style={{ minWidth: 40, minHeight: 40, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontSize: 22, color: '#fff' }}>ⓘ</Text></Pressable>
          </View>
          <StatusStrip />
          <View style={{ flex: 1, backgroundColor: C.bg }}>
            {tab === 'week' && <WeekScreen onBean={setBean} goTab={setTab} />}
            {tab === 'home' && <HomeScreen homeId={homeId} isMine={homeId === CHRIS_HOME_ID} onBean={setBean} onHome={openHome} />}
            {tab === 'beans' && <BeansScreen onBean={setBean} />}
            {tab === 'parade' && <ParadeScreen onBean={setBean} />}
            {tab === 'arcade' && <ArcadeScreen onBean={setBean} />}
            {tab === 'more' && <MoreScreen onBean={setBean} onHome={openHome} initial={q?.get('sub')} />}
            {tab === 'howto' && <MoreScreen onBean={setBean} onHome={openHome} initial="howto" />}
            {tab === 'slot' && !IS_XAPP && <SlotScreen />}
            {tab === 'me' && <MeScreen onBean={setBean} onHome={openHome} />}
          </View>
          <SafeAreaView edges={['bottom']} style={{ backgroundColor: C.surface, borderTopWidth: 2, borderColor: C.line }}>
            <View style={{ flexDirection: 'row' }}>
              {TABS.map((tb) => (
                <Pressable key={tb.id} onPress={() => setTab(tb.id)} style={{ flex: 1, alignItems: 'center', paddingVertical: 6, paddingHorizontal: 1, minHeight: 48 }}>
                  <Text style={{ fontSize: 22, opacity: (tab === tb.id || (tab === 'home' && tb.id === 'more') || (tab === 'howto' && tb.id === 'more')) ? 1 : 0.5 }}>{tb.icon}</Text>
                  <Text numberOfLines={2} style={{ fontSize: fs(11), fontWeight: '800', textAlign: 'center', letterSpacing: -0.2, color: (tab === tb.id || (tab === 'home' && tb.id === 'more') || (tab === 'howto' && tb.id === 'more')) ? C.bean : C.soft }}>{t(tb.label)}</Text>
                </Pressable>
              ))}
            </View>
          </SafeAreaView>
          <Modal visible={about} animationType="slide" onRequestClose={() => setAbout(false)} presentationStyle="pageSheet" transparent>
            <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' }}>
              <View style={{ backgroundColor: C.bg, borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: 20, paddingBottom: 36 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text style={{ fontSize: 22, fontWeight: '900', color: C.bean }}>{t('about.title')}</Text>
                  <Chip label={t('close')} onPress={() => setAbout(false)} />
                </View>
                <ScrollView style={{ maxHeight: 420, marginTop: 12 }}>
                  <Text style={{ color: C.ink, fontSize: 16, lineHeight: 24 }}>{IS_XAPP ? t('about.xapp') : t('about.app')}</Text>
                  {IS_XAPP && <Text style={{ color: C.soft, fontSize: 16, lineHeight: 24, marginTop: 12 }}>{t('about.services')}</Text>}
                  {IS_XAPP && (Object.entries({ [t('about.support')]: XAPP_LINKS.support, [t('about.privacy')]: XAPP_LINKS.privacy, [t('about.terms')]: XAPP_LINKS.terms, [t('about.source')]: XAPP_LINKS.source }) as [string, string][]).filter(([, u]) => !!u).map(([label, u]) => (
                    <Pressable key={label} onPress={() => openExternal(u)} style={{ minHeight: 44, justifyContent: 'center' }} accessibilityRole="link"><Text style={{ color: C.bean, fontSize: 16, fontWeight: '800' }}>{label} ↗</Text></Pressable>
                  ))}
                  <Text style={{ color: C.soft, fontSize: fs(13), fontWeight: '700', marginTop: 16, textAlign: 'center' }}>{CREDIT}</Text>
                  <DoodCredit style={{ marginTop: 8 }} />
                </ScrollView>
              </View>
            </View>
          </Modal>
          <Modal visible={langOpen} animationType="slide" onRequestClose={() => setLangOpen(false)} transparent>
            <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' }}>
              <View style={{ backgroundColor: C.bg, borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: 20, paddingBottom: 28, maxHeight: '88%' }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <Text style={{ fontSize: 22, fontWeight: '900', color: C.bean }}>{t('lang.title')}</Text>
                  <Chip label={t('close')} onPress={() => setLangOpen(false)} />
                </View>
                <ScrollView><LanguageList /></ScrollView>
              </View>
            </View>
          </Modal>
          <BeanDetail id={bean} onClose={() => setBean(null)} />
        </SafeAreaView>
        </View>
        </View>
      </DataProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
