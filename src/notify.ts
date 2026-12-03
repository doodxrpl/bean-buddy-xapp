// Local reminders worked out from the public feeds. Nothing is pushed from a server: on app open (and when you flip a switch)
// Bean Buddy reads /fieldhour and /parade, then schedules phone-local notifications:
//   1. Field Day Hour starts in 15 minutes
//   2. Showcase Parade voting closes today (9 AM local on the closing day)
//   3. A new BEAN of the Week (fires right after the parade closes, and instantly if the BEAN of the Week changed since last open)
// "Your BEAN placed on the leaderboard" needs sign-in and is intentionally not included.
import { Linking, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { get, PAGES, TTL } from './api';
import { t } from './i18n';
import { IS_XAPP } from './xapp';

export type Prefs = { hour: boolean; paradeClose: boolean; botw: boolean };
const PREFS_KEY = 'bv:notifyPrefs.v1';
const BOTW_KEY = 'bv:lastBotw.v1';
const CHANNEL = 'beanville';
export const DEFAULT_PREFS: Prefs = { hour: false, paradeClose: false, botw: false };
export const supported = Platform.OS !== 'web' && !IS_XAPP;

if (supported) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldPlaySound: false, shouldSetBadge: false, shouldShowBanner: true, shouldShowList: true }),
  });
}

export async function loadPrefs(): Promise<Prefs> {
  if (IS_XAPP) return DEFAULT_PREFS;
  try { const r = await AsyncStorage.getItem(PREFS_KEY); return { ...DEFAULT_PREFS, ...(r ? JSON.parse(r) : {}) }; } catch { return DEFAULT_PREFS; }
}
export async function savePrefs(p: Prefs) { if (IS_XAPP) return; await AsyncStorage.setItem(PREFS_KEY, JSON.stringify(p)).catch(() => {}); }

export async function hasPermission() {
  if (!supported) return false;
  const p = await Notifications.getPermissionsAsync();
  return p.granted;
}
export async function askPermission() {
  if (!supported) return false;
  if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync(CHANNEL, { name: t('notif.channel'), importance: Notifications.AndroidImportance.DEFAULT });
  const p = await Notifications.requestPermissionsAsync();
  return p.granted;
}

const ID = { hour: 'bb-hour', close: 'bb-parade-close', botw: 'bb-botw-next' };

export type Plan = { id: string; at: number; title: string; body: string; url: string }[];

/** Pure: which reminders the feeds call for. Exported so it can be tested. */
export function planFrom(prefs: Prefs, fieldhour: any, parade: any, now = Date.now()): Plan {
  const out: Plan = [];
  const nextHour = fieldhour?.hour?.next?.startAt ?? (fieldhour?.hour?.startAt && fieldhour.hour.startAt > now ? fieldhour.hour.startAt : null);
  if (prefs.hour && nextHour && nextHour - 15 * 60_000 > now) {
    out.push({ id: ID.hour, at: nextHour - 15 * 60_000, title: t('notif.hour.t'), body: t('notif.hour.b'), url: PAGES.hour.url });
  }
  const ends = parade?.parade?.endsAt;
  if (ends && ends > now) {
    if (prefs.paradeClose) {
      const d = new Date(ends); const nine = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 9, 0, 0).getTime();
      const at = Math.max(Math.min(nine, ends - 60 * 60_000), now + 60_000);
      if (at < ends) out.push({ id: ID.close, at, title: t('notif.close.t'), body: t('notif.close.b', { theme: parade.parade.theme || t('notif.parade') }), url: PAGES.vote.url });
    }
    if (prefs.botw) out.push({ id: ID.botw, at: ends + 5 * 60_000, title: t('notif.botw.t'), body: t('notif.botw.b'), url: PAGES.vote.url });
  }
  return out;
}

export async function syncNotifications(): Promise<{ scheduled: number; fired: boolean }> {
  if (!supported) return { scheduled: 0, fired: false };
  const prefs = await loadPrefs();
  if (!(prefs.hour || prefs.paradeClose || prefs.botw) || !(await hasPermission())) {
    for (const id of Object.values(ID)) await Notifications.cancelScheduledNotificationAsync(id).catch(() => {});
    return { scheduled: 0, fired: false };
  }
  if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync(CHANNEL, { name: t('notif.channel'), importance: Notifications.AndroidImportance.DEFAULT });
  const [fh, pr] = await Promise.all([get('/bean/fieldhour', TTL.short).catch(() => null), get('/bean/parade', TTL.short).catch(() => null)]);
  const plan = planFrom(prefs, fh, pr);
  for (const id of Object.values(ID)) await Notifications.cancelScheduledNotificationAsync(id).catch(() => {});
  for (const n of plan) {
    await Notifications.scheduleNotificationAsync({
      identifier: n.id, content: { title: n.title, body: n.body, data: { url: n.url } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(n.at), channelId: CHANNEL },
    }).catch(() => {});
  }
  // New BEAN of the Week since the last time the app was opened -> tell them now.
  let fired = false;
  const cur = pr?.parade?.beanOfWeek;
  if (cur?.nftokenId) {
    const key = `${pr.parade.last?.week || ''}:${cur.nftokenId}`;
    const prev = await AsyncStorage.getItem(BOTW_KEY).catch(() => null);
    if (prefs.botw && prev && prev !== key) {
      await Notifications.scheduleNotificationAsync({
        content: { title: t('notif.botw.t'), body: t('notif.won', { name: cur.name || t('notif.aBean') }), data: { url: PAGES.vote.url } },
        trigger: null,
      }).catch(() => {}); fired = true;
    }
    await AsyncStorage.setItem(BOTW_KEY, key).catch(() => {});
  }
  return { scheduled: plan.length, fired };
}

/** Tapping a reminder opens the matching xrplhome.io page. */
export function listenForTaps() {
  if (!supported) return () => {};
  const sub = Notifications.addNotificationResponseReceivedListener((r) => {
    const url = (r.notification.request.content.data as any)?.url;
    if (typeof url === 'string' && url.startsWith('https://xrplhome.io/')) Linking.openURL(url).catch(() => {});
  });
  return () => sub.remove();
}
