// Xaman sign-in (OAuth2 PKCE, public API key only) used for ONE thing: learning which XRPL address the person holds.
//   1. PKCE authorize at oauth2.xumm.app/auth (opens Xaman), redirect_uri = the site owner's https return page (REDIRECT_URI),
//      which forwards only code/state/error to beanbuddy://auth
//   2. exchange the code at oauth2.xumm.app/token (code_verifier, no secret)
//   3. GET oauth2.xumm.app/userinfo with the access token: Xaman itself returns the signed-in account (r-address)
//   4. the access token is dropped; only the public r-address is remembered (expo-secure-store)
// No Beanville / xrplhome.io account, session or endpoint is used. Fallback: paste an r-address for a read-only view.
// READ-ONLY: this module never creates payloads, mints, pays, or signs anything.
//
// Three environments:
//   * iOS / Android app: PKCE through the system browser, as above.
//   * Inside the Xaman xApp (web build, User-Agent xumm/xapp): NO sign-in flow at all. Xaman already knows who is using it, so the
//     address comes from the xApp session via the official SDK (src/xapp.ts: xumm.user.account). Nothing is stored. Xaman's xApp
//     rules forbid "Login with Xaman / Connect / Disconnect" buttons, so none are shown.
//   * Normal web browser (the same web build opened in Safari/Chrome): the same PKCE flow, redirecting back to this page's own URL
//     (that URL must be listed as an Origin/Redirect URL in the Xaman Developer Console), or paste an address for a read-only view.
import { Platform } from 'react-native';
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import * as WebBrowser from 'expo-web-browser';
import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import * as Linking from 'expo-linking';
import { isAddress } from './ledger';
import { t } from './i18n';
import { IS_XAPP, xappAccount } from './xapp';

export const XAMAN_CLIENT_ID = '3534772c-00ed-4bf7-b9f9-c50a738bc921'; // public API key, no secret
// Xaman only accepts https redirects. The site owner hosts a tiny static page here (note the trailing slash) that
// forwards code/state/error to the app's beanbuddy:// link. This exact URL must be whitelisted in the Xaman developer console.
export const REDIRECT_URI = 'https://xrplhome.io/bean-buddy/auth/';
export const APP_RETURN = 'beanbuddy://auth';
const PENDING_KEY = 'beanbuddy.pkcePending.v1';
const WALLET_KEY = 'beanbuddy.wallet.v2';
const WEB = Platform.OS === 'web' && typeof window !== 'undefined';
const webRedirect = () => `${window.location.origin}${window.location.pathname}`;
// Key/value for the sign-in state + remembered address. Web (normal browser): localStorage. Never used inside the xApp. Native: SecureStore.
const kv = {
  get: async (k: string): Promise<string | null> => (WEB ? (IS_XAPP ? null : window.localStorage.getItem(k)) : SecureStore.getItemAsync(k)),
  set: async (k: string, v: string) => { if (WEB) { if (!IS_XAPP) window.localStorage.setItem(k, v); } else await SecureStore.setItemAsync(k, v); },
  del: async (k: string) => { if (WEB) { if (!IS_XAPP) window.localStorage.removeItem(k); } else await SecureStore.deleteItemAsync(k); },
};
const isReturn = (u?: string | null) => !!u && u.startsWith(APP_RETURN);
const AUTH_EP = 'https://oauth2.xumm.app/auth';
const TOKEN_EP = 'https://oauth2.xumm.app/token';
const USERINFO_EP = 'https://oauth2.xumm.app/userinfo';

WebBrowser.maybeCompleteAuthSession();

/** verified = Xaman confirmed the address after sign-in; otherwise it's a pasted, read-only address. */
export type Wallet = { address: string; verified: boolean };
type Ctx = {
  wallet: Wallet | null; ready: boolean; busy: boolean; error: string | null; inXapp: boolean;
  signIn: () => Promise<void>; watch: (addr: string) => boolean; signOut: () => Promise<void>;
};
const AuthCtx = createContext<Ctx | null>(null);
export const useAuth = () => useContext(AuthCtx)!;

// Own query helpers: React Native's URL/URLSearchParams polyfills are incomplete.
const qs = (o: Record<string, string>) => Object.entries(o).map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`).join('&');
export function parseQuery(url: string): Record<string, string> {
  const out: Record<string, string> = {};
  const part = url.split('#')[0].split('?')[1] || '';
  const frag = url.split('#')[1] || '';
  for (const seg of [...part.split('&'), ...frag.split('&')]) {
    if (!seg) continue; const i = seg.indexOf('=');
    const k = decodeURIComponent((i < 0 ? seg : seg.slice(0, i)).replace(/\+/g, ' ')); const v = i < 0 ? '' : decodeURIComponent(seg.slice(i + 1).replace(/\+/g, ' '));
    out[k] = v;
  }
  return out;
}
const hex = (b: Uint8Array) => Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
const b64url = (s: string) => s.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

export async function buildAuthorizeRequest(redirectUri: string = REDIRECT_URI) {
  const verifier = hex(Crypto.getRandomBytes(48)); // 96 chars, within RFC 7636's 43–128
  const challenge = b64url(await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, verifier, { encoding: Crypto.CryptoEncoding.BASE64 }));
  const state = Crypto.randomUUID();
  const q = qs({
    response_type: 'code', client_id: XAMAN_CLIENT_ID, redirect_uri: redirectUri, scope: 'XummPkce',
    state, code_challenge: challenge, code_challenge_method: 'S256',
  });
  return { url: `${AUTH_EP}?${q}`, verifier, state };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = useCallback(async (w: Wallet | null) => {
    setWallet(w);
    try { w ? await kv.set(WALLET_KEY, JSON.stringify(w)) : await kv.del(WALLET_KEY); } catch {}
  }, []);

  useEffect(() => { (async () => {
    if (IS_XAPP) {
      // Xaman xApp: the account comes from the xApp session (OTT -> official SDK). Nothing is persisted.
      const a = await xappAccount();
      if (a && isAddress(a)) setWallet({ address: a, verified: true });
      else setError(t('auth.noAccount'));
      setReady(true); return;
    }
    try {
      const raw = await kv.get(WALLET_KEY);
      const w: Wallet | null = raw ? JSON.parse(raw) : null;
      if (w && isAddress(w.address)) setWallet(w);
    } catch { /* secure store unavailable (e.g. web preview) */ } finally { setReady(true); }
  })(); }, []);

  // Finish sign-in from beanbuddy://auth?code&state (or &error).
  const complete = useCallback(async (returnUrl: string) => {
    const raw = await kv.get(PENDING_KEY).catch(() => null);
    const pending = raw ? JSON.parse(raw) as { verifier: string; state: string; at: number; redirect?: string } : null;
    await kv.del(PENDING_KEY).catch(() => {});
    const p = parseQuery(returnUrl);
    if (p.error || p.error_description) throw new Error(p.error_description || p.error || t('auth.refused'));
    if (!pending || Date.now() - pending.at > 15 * 60_000) throw new Error(t('auth.expired'));
    if (p.state !== pending.state) throw new Error(t('auth.state'));
    const code = p.code || p.authorization_code;
    if (!code) throw new Error(t('auth.nocode'));
    const tr = await fetch(TOKEN_EP, {
      method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
      body: qs({ grant_type: 'authorization_code', code, client_id: XAMAN_CLIENT_ID, redirect_uri: pending.redirect || REDIRECT_URI, code_verifier: pending.verifier }),
    });
    const tok = await tr.json().catch(() => ({}));
    if (!tr.ok || !tok.access_token) throw new Error(tok.error_description || tok.error || t('auth.token', { code: tr.status }));
    // Xaman's own userinfo endpoint names the account that signed in. This is the only thing the token is used for.
    const ur = await fetch(USERINFO_EP, { headers: { Authorization: `Bearer ${tok.access_token}`, Accept: 'application/json' } });
    const me = await ur.json().catch(() => ({}));
    const address = [me.account, me.sub].find((a) => typeof a === 'string' && isAddress(a));
    if (!ur.ok || !address) throw new Error(t('auth.noaddr'));
    await save({ address, verified: true });
  }, [save]);

  const run = useCallback(async (fn: () => Promise<void>) => {
    setError(null); setBusy(true);
    try { await fn(); } catch (e: any) { setError(e?.message || t('auth.failed')); } finally { setBusy(false); }
  }, []);

  // Cold start, or a return link that arrives outside the auth browser.
  const handled = useRef<string | null>(null);
  useEffect(() => {
    if (WEB) {
      // Normal browser: coming back from Xaman with ?code&state (or ?error). Finish sign-in, then tidy the address bar.
      if (IS_XAPP) return;
      const here = window.location.href;
      if (/[?&](code|error)=/.test(here) && /[?&]state=/.test(here)) {
        handled.current = here;
        window.history.replaceState({}, '', webRedirect());
        run(() => complete(here));
      }
      return;
    }
    const onUrl = (url: string | null) => {
      if (!isReturn(url) || handled.current === url) return;
      handled.current = url!;
      try { WebBrowser.dismissBrowser(); } catch {}
      run(() => complete(url!));
    };
    Linking.getInitialURL().then(onUrl).catch(() => {});
    const sub = Linking.addEventListener('url', (e) => onUrl(e.url));
    return () => sub.remove();
  }, [complete, run]);

  const signIn = useCallback(() => run(async () => {
    if (IS_XAPP) return; // never a sign-in flow inside Xaman
    const redirect = WEB ? webRedirect() : REDIRECT_URI;
    const req = await buildAuthorizeRequest(redirect);
    await kv.set(PENDING_KEY, JSON.stringify({ verifier: req.verifier, state: req.state, at: Date.now(), redirect }));
    if (WEB) { window.location.assign(req.url); return; }
    const res = await WebBrowser.openAuthSessionAsync(req.url, APP_RETURN);
    if (res.type === 'success' && res.url && handled.current !== res.url) { handled.current = res.url; await complete(res.url); return; }
    // cancel/dismiss: if the deep link already finished sign-in, the url listener handles it.
  }), [run, complete]);

  const watch = useCallback((addr: string) => {
    const a = addr.trim();
    if (!isAddress(a)) { setError(t('auth.badAddr')); return false; }
    setError(null); save({ address: a, verified: false }); return true;
  }, [save]);

  const signOut = useCallback(async () => { if (IS_XAPP && wallet?.verified) return; setError(null); await save(null); }, [save, wallet]);
  return <AuthCtx.Provider value={{ wallet, ready, busy, error, inXapp: IS_XAPP, signIn, watch, signOut }}>{children}</AuthCtx.Provider>;
}
