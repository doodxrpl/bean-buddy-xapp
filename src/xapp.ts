// Xaman xApp support (web build only). Everything here is a no-op on iOS/Android and in a normal browser.
//
// How it works (docs: https://docs.xaman.dev/environments/xapps-dapps and /concepts/authorization):
//   * Xaman opens an xApp in a webview whose User-Agent contains `xumm/xapp:<version> ... ott:<one-time-token>`, and adds
//     `?xAppToken=<ott>&xAppStyle=<THEME>` to the URL. We detect an xApp from that User-Agent, exactly like the official SDK does.
//   * The official `xumm` JS SDK (vendored locally in ./vendor/xumm.min.js, MIT, loaded by vendor/xapp-boot.js ONLY inside Xaman)
//     resolves the OTT to the user's account. We read `xumm.user.account` (r-address) and nothing else. No QR, no PKCE, no payloads.
//   * External links go through `xumm.xapp.openBrowser({ url })` so Xaman can ask the user before leaving.
//   * `xumm.xapp.ready()` hides Xaman's loader once the first screen is up.
// Bean Buddy never creates a payload / sign request. It does not call xumm.payload, openSignRequest, or push. The only userstore use is the language pick (key beanbuddylang).
import { Platform } from 'react-native';

export const XAMAN_API_KEY = '3534772c-00ed-4bf7-b9f9-c50a738bc921'; // public API key (no secret anywhere in this app)

const w: any = Platform.OS === 'web' && typeof window !== 'undefined' ? window : null;
const ua: string = w?.navigator?.userAgent || '';
const search = w?.location?.search || '';

/** True only inside the Xaman app (or xAppBuilder). The same check the official SDK uses. */
export const IS_XAPP: boolean = !!w && (/xumm\/xapp/i.test(ua) || /xAppBuilder/i.test(ua) || /(^|[?&])xAppToken=00000000-1337-4000-9000-000000000000/i.test(search));

export type XamanTheme = 'light' | 'dark' | 'moonlight' | 'royal';
/** Xaman passes its active theme as ?xAppStyle=LIGHT|DARK|MOONLIGHT|ROYAL. ?theme= is only for previewing in a normal browser. */
export function xamanTheme(): XamanTheme {
  if (!w) return 'light';
  const m = /[?&](?:xAppStyle|theme)=([A-Za-z]+)/.exec(search);
  const v = (m?.[1] || '').toLowerCase();
  return v === 'dark' || v === 'moonlight' || v === 'royal' ? v : 'light';
}

let sdk: Promise<any | null> | null = null;
/** Resolves the Xumm SDK instance (xApp mode), or null if it could not be loaded. Created once. */
function getSdk(): Promise<any | null> {
  if (!IS_XAPP) return Promise.resolve(null);
  if (!sdk) {
    sdk = (async () => {
      try {
        await Promise.race([w.__xummLoaded || Promise.resolve(), new Promise((r) => setTimeout(r, 8000))]);
        if (typeof w.Xumm !== 'function') return null;
        return new w.Xumm(XAMAN_API_KEY);
      } catch { return null; }
    })();
  }
  return sdk;
}

/** The r-address Xaman put in the xApp session (the account selected in Xaman when the xApp was opened). */
export async function xappAccount(timeoutMs = 12000): Promise<string | null> {
  const x = await getSdk();
  if (!x) return null;
  try {
    const acct = await Promise.race([x.user.account, new Promise<null>((r) => setTimeout(() => r(null), timeoutMs))]);
    return typeof acct === 'string' && acct ? acct : null;
  } catch { return null; }
}

/** Tell Xaman our first screen is ready (removes its native loader if "Xaman Loader Screen" is enabled in the console). */
export async function xappReady() {
  const x = await getSdk();
  try { await x?.xapp?.ready(); } catch {}
}

/** Open an external https link: through Xaman (it asks the user first) inside the xApp; null = caller should use Linking. */
export async function xappOpenBrowser(url: string): Promise<boolean> {
  if (!IS_XAPP) return false;
  const x = await getSdk();
  if (!x?.xapp?.openBrowser) return false;
  try { const r = await x.xapp.openBrowser({ url }); return !(r instanceof Error); } catch { return false; }
}

// ---- language (src/i18n): Xaman tells the xApp its locale in the OTT; the user's pick is kept in Xaman's userstore (no localStorage) ----
export async function xappLocale(): Promise<string | null> {
  const x = await getSdk();
  if (!x?.environment?.ott) return null;
  try { const o = await Promise.race([x.environment.ott, new Promise<null>((r) => setTimeout(() => r(null), 8000))]); return (o as any)?.locale || null; } catch { return null; }
}
const PREF_KEY = 'beanbuddylang'; // userstore keys: a-z0-9 only
export async function xappGetPref(): Promise<string | null> {
  const x = await getSdk();
  if (!x?.userstore) return null;
  try { const v = await Promise.race([x.userstore.get(PREF_KEY), new Promise<null>((r) => setTimeout(() => r(null), 6000))]); return (v as any)?.lang || null; } catch { return null; }
}
export async function xappSetPref(lang: string) {
  const x = await getSdk();
  try { await x?.userstore?.set(PREF_KEY, { lang }); } catch {}
}
