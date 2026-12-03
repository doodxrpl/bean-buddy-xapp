// Headless checks for the Xaman review fixes (16px body, Reveal hidden, no bv: localStorage in xApp).
// usage: node tools/xapp-review-test.mjs <baseUrl> [shotPrefix]
import fs from 'node:fs';
import { chromium } from '/tmp/bvcreate/pw/node_modules/playwright/index.mjs';
const base = process.argv[2]; const pre = process.argv[3] || 'screens/xapp360';
const UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Mobile Safari/537.36';
const OTT = '3c1f6e2a-7b7e-4a55-9a5a-0d6f0b6e9c11';
const UA_X = `${UA} xumm/xapp:3.0.0 ott:${OTT}`;
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const out = []; let fail = 0;
const ok = (n, c, e = '') => { out.push(`${c ? 'PASS' : 'FAIL'} ${n}${e ? ' ' + e : ''}`); if (!c) fail++; };

async function openPage({ locale = 'en-US', width = 360, mockLocale = 'de' }) {
  const ctx = await browser.newContext({ viewport: { width, height: 800 }, deviceScaleFactor: 2, userAgent: UA_X, locale, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e)));
  await page.addInitScript(() => {
    window.__posts = [];
    if (/xumm\/xapp/i.test(navigator.userAgent)) window.ReactNativeWebView = { postMessage: (m) => window.__posts.push(m) };
    window.open = () => null;
  });
  await page.route('https://xumm.app/**', async (route) => {
    const u = route.request().url(); const m = route.request().method();
    const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'content-type': 'application/json' };
    if (m === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    const ott = { version: '3.0.0', locale: mockLocale, currency: 'USD', style: 'LIGHT', nodetype: 'MAINNET', nodewss: 'wss://xrplcluster.com' };
    if (u.includes('/userdata/')) {
      const key = u.split('/userdata/')[1].split('?')[0];
      if (m === 'POST') return route.fulfill({ status: 200, headers: cors, body: JSON.stringify({ persisted: true }) });
      return route.fulfill({ status: 200, headers: cors, body: JSON.stringify({ persisted: true, data: {} }) });
    }
    if (u.includes('/jwt/authorize')) {
      const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
      const jwt = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: 'rL3T6yMYRJNY5G87QLGR49sgvWknfKxxCL', app_uuidv4: '3534772c-00ed-4bf7-b9f9-c50a738bc921', usr: 'u', net: 'MAINNET', network_type: 'MAINNET' })}.sig`;
      return route.fulfill({ status: 200, headers: cors, body: JSON.stringify({ jwt, ott }) });
    }
    if (u.includes('/xapp/ott/')) return route.fulfill({ status: 200, headers: cors, body: JSON.stringify(ott) });
    return route.fulfill({ status: 200, headers: cors, body: '{}' });
  });
  await page.route('https://xrplcluster.com/**', (r) => r.fulfill({
    status: 200, headers: { 'access-control-allow-origin': '*', 'content-type': 'application/json' },
    body: JSON.stringify({ result: { status: 'success', account_nfts: [] } }),
  }));
  await page.goto(`${base}/?xAppToken=${OTT}&xAppStyle=LIGHT`, { waitUntil: 'load' });
  await page.waitForTimeout(4000);
  return { ctx, page, errs };
}

function measure(page, vw) {
  return page.evaluate((vw) => {
    const small = [];
    const overflow = [];
    const walk = (el) => {
      const st = getComputedStyle(el);
      const t = (el.childNodes.length && [...el.childNodes].every((n) => n.nodeType === 3) ? (el.textContent || '').trim() : '');
      if (t && st.display !== 'none' && st.visibility !== 'hidden') {
        const px = parseFloat(st.fontSize);
        // emoji-only / icon labels can be large; flag body/caption text under 16
        if (px + 0.01 < 16 && /[\p{L}\p{N}]/u.test(t)) small.push(`${px}px "${t.slice(0, 40)}" `);
      }
      const r = el.getBoundingClientRect();
      if (t && r.width && r.height) {
        let sc = false;
        for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) {
          const o = getComputedStyle(a).overflowX;
          if ((o === 'auto' || o === 'scroll') && a.scrollWidth > a.clientWidth) { sc = true; break; }
        }
        if (!sc && (r.right > vw + 1 || r.left < -1)) overflow.push(`${t.slice(0, 40)} [${Math.round(r.left)}..${Math.round(r.right)}]`);
      }
      for (const c of el.children) walk(c);
    };
    walk(document.body);
    const ls = Object.keys(localStorage);
    const text = document.body.innerText;
    return { small: small.slice(0, 15), overflow: overflow.slice(0, 10), ls, text, tabs: [...document.querySelectorAll('body *')].length, pageW: document.documentElement.scrollWidth };
  }, vw);
}

const TABS = {
  de: ['Woche', 'Beans', 'Parade', 'Arcade', 'Ich', 'Mehr'],
  fr: ['Sem.', 'Beans', 'Défilé', 'Arcade', 'Moi', 'Plus'],
};
for (const lang of ['de', 'fr']) {
 try {
  const { ctx, page } = await openPage({ locale: 'en-US', width: 360, mockLocale: lang });
  const click = async (label) => {
    const loc = page.getByText(label, { exact: true }).last();
    await loc.click({ timeout: 8000 });
    await page.waitForTimeout(2200);
  };
  const snap = async (name) => { await page.screenshot({ path: `${pre}-${lang}-${name}.png` }); };

  let m = await measure(page, 360);
  ok(`${lang} week: tabs present`, TABS[lang].every((x) => m.text.includes(x)), TABS[lang].filter((x) => !m.text.includes(x)).join(','));
  ok(`${lang} week: Reveal tab hidden`, !/\bReveal\b/.test(m.text) && !m.text.includes('Revelar') && !m.text.includes('Révéler') && !m.text.includes('公開') && !m.text.includes('揭晓'));
  ok(`${lang} week: no slot gambling copy`, !/BET 3 XRP|JACKPOT|PULL LEVER|PULL!|Einsatz 3 XRP|JACKPOT|HEBEL ZIEHEN|MISE 3 XRP|TIREZ LE LEVIER/.test(m.text));
  ok(`${lang} week: body text ≥ 16px`, m.small.length === 0, m.small.join(' | '));
  ok(`${lang} week: no 360 overflow`, m.overflow.length === 0 && m.pageW <= 361, m.overflow.join(' | ') + ' w=' + m.pageW);
  ok(`${lang} week: no bv: localStorage`, !m.ls.some((k) => k.startsWith('bv:')), JSON.stringify(m.ls));
  await snap('week');

  const tabPairs = TABS[lang].slice(1).map((label, i) => [label, ['beans','parade','arcade','me','more'][i]]);
  for (const [label, name] of tabPairs) {
    await click(label);
    m = await measure(page, 360);
    ok(`${lang} ${name}: body text ≥ 16px`, m.small.length === 0, m.small.join(' | '));
    ok(`${lang} ${name}: no 360 overflow`, m.overflow.length === 0 && m.pageW <= 361, m.overflow.join(' | ') + ' w=' + m.pageW);
    ok(`${lang} ${name}: no bv: localStorage`, !m.ls.some((k) => k.startsWith('bv:')), JSON.stringify(m.ls));
    ok(`${lang} ${name}: Reveal still hidden`, !/\bReveal\b/.test(m.text));
    await snap(name);
  }
  // More: open a couple of subpages (howto, census, shop, language) using first visible rows
  const back = lang === 'de' ? '‹ Mehr' : '‹ Plus';
  await click(TABS[lang][5]);
  const sub = lang === 'de' ? ['Anleitung', 'Zählung', 'Merkmal-Shop', 'Sprache'] : ['Comment jouer', 'Recensement', 'Boutique de traits', 'Langue'];
  const subName = ['howto', 'census', 'shop', 'lang'];
  for (let i = 0; i < sub.length; i++) {
    try {
      await page.getByText(back, { exact: true }).first().click({ timeout: 2000 }).catch(() => {});
      await page.waitForTimeout(600);
      await page.getByText(sub[i], { exact: true }).first().click({ timeout: 8000 });
      await page.waitForTimeout(2500);
      m = await measure(page, 360);
      ok(`${lang} ${subName[i]}: body text ≥ 16px`, m.small.length === 0, m.small.join(' | '));
      ok(`${lang} ${subName[i]}: no 360 overflow`, m.overflow.length === 0 && m.pageW <= 361, m.overflow.join(' | ') + ' w=' + m.pageW);
      await snap(subName[i]);
    } catch (e) {
      ok(`${lang} ${subName[i]} opened`, false, String(e).slice(0, 120));
    }
  }
  await ctx.close();
 } catch (e) { ok(lang + ' run', false, String(e).slice(0, 200)); try { await ctx.close(); } catch {} }
}
console.log(out.join('\n'));
console.log(fail ? `FAILED: ${fail}` : 'ALL PASSED');
await browser.close();
process.exit(fail ? 1 : 0);
