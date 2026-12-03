// Tiny local i18n: no library, no network, no analytics. UI text only: BEAN names, trait names, ids and anything the Beanville
// server sends (parade themes, board notes, game names ...) are shown exactly as received.
//   t('key', { n: 3 })   {name} placeholders; if `n` is a number and 'key_one' / 'key_other' exist, the plural form is used.
// Language choice: saved choice > Xaman's xApp locale (inside Xaman) > device/browser locale > English.
import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { IS_XAPP, xappLocale, xappGetPref, xappSetPref } from '../xapp';
import { en, Dict } from './en';
import { es } from './es';
import { pt } from './pt';
import { fr } from './fr';
import { de } from './de';
import { ja } from './ja';
import { ko } from './ko';
import { zh } from './zh';

export type Lang = 'en' | 'es' | 'pt' | 'fr' | 'de' | 'ja' | 'ko' | 'zh';
type Strip<K> = K extends `${infer B}_${'one' | 'other'}` ? B : K;
export type Key = Strip<keyof typeof en>;
/** Native names, shown in the picker. */
export const LANGS: { id: Lang; name: string }[] = [
  { id: 'en', name: 'English' }, { id: 'es', name: 'Español' }, { id: 'pt', name: 'Português' }, { id: 'fr', name: 'Français' },
  { id: 'de', name: 'Deutsch' }, { id: 'ja', name: '日本語' }, { id: 'ko', name: '한국어' }, { id: 'zh', name: '简体中文' },
];
const DICTS: Record<Lang, Dict> = { en, es, pt, fr, de, ja, ko, zh };
/** BCP-47 tags for number / date formatting. */
const LOCALE: Record<Lang, string> = { en: 'en-US', es: 'es', pt: 'pt-BR', fr: 'fr', de: 'de', ja: 'ja-JP', ko: 'ko-KR', zh: 'zh-CN' };
const STORE_KEY = 'bv:lang';

/** Map a locale like "pt-PT", "zh_Hans_CN", "ja-JP" to one of our languages (or null). */
export function matchLang(tag?: string | null): Lang | null {
  const x = String(tag || '').toLowerCase().replace(/_/g, '-');
  if (!x) return null;
  if (x.startsWith('zh')) return /hant|-tw|-hk|-mo/.test(x) ? null : 'zh'; // only Simplified Chinese is translated
  const base = x.split('-')[0];
  return (LANGS.find((l) => l.id === base)?.id as Lang) || null;
}
function deviceLang(): Lang {
  try {
    const list: string[] = Platform.OS === 'web' && typeof navigator !== 'undefined'
      ? [...((navigator as any).languages || []), (navigator as any).language]
      : [Intl.DateTimeFormat().resolvedOptions().locale];
    for (const l of list) { const m = matchLang(l); if (m) return m; }
  } catch {}
  return 'en';
}

let current: Lang = deviceLang();
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
const set = (l: Lang) => { if (l !== current) { current = l; listeners.forEach((f) => f()); } };

export const getLang = () => current;
/** Re-renders the caller when the language changes. */
export function useLang(): Lang { return useSyncExternalStore(subscribe, () => current, () => current); }
export const localeTag = () => LOCALE[current];

/** Picker: change language now and remember it. */
export async function chooseLang(l: Lang) {
  set(l);
  try { if (IS_XAPP) await xappSetPref(l); else await AsyncStorage.setItem(STORE_KEY, l); } catch {}
}
/** At start-up: apply the saved choice, else (inside Xaman) Xaman's own locale. Resolves quickly on phones/browsers. */
export async function initLang() {
  try {
    if (IS_XAPP) {
      const saved = matchLang(await xappGetPref());
      if (saved) return set(saved);
      const x = matchLang(await xappLocale());
      if (x) set(x);
      return;
    }
    const saved = matchLang(await AsyncStorage.getItem(STORE_KEY));
    if (saved) set(saved);
  } catch {}
}

const plural = (n: number) => {
  try { const c = new Intl.PluralRules(LOCALE[current]).select(n); return c === 'many' ? 'other' : c; } catch { return n === 1 ? 'one' : 'other'; }
};
export function t(key: Key, vars?: Record<string, string | number>): string {
  const d = DICTS[current] as Record<string, string>; const e = en as Record<string, string>;
  let s: string | undefined;
  if (vars && typeof vars.n === 'number') { const p = plural(vars.n); s = d[`${key}_${p}`] ?? d[`${key}_other`] ?? e[`${key}_${p}`] ?? e[`${key}_other`]; }
  s = s ?? d[key] ?? e[key] ?? key;
  return vars ? s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] != null ? String(vars[k]) : '')) : s;
}

// ---- locale-aware numbers and dates ----
export const num = (n: number, digits?: number) =>
  Number(n).toLocaleString(LOCALE[current], digits == null ? undefined : { minimumFractionDigits: digits, maximumFractionDigits: digits });
export const dateTime = (ms: number, opts?: Intl.DateTimeFormatOptions) =>
  new Date(ms).toLocaleString(LOCALE[current], opts || { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
