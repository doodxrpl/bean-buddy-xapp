// Headless checks for the xApp build. usage: node tools/xapp-test.mjs <baseUrl> [outPrefix]
// Simulates (1) a normal browser, (2) Xaman: UA "xumm/xapp:..." + ott, with xumm.app's OTT endpoint mocked (no real Xaman available here).
import fs from 'node:fs';
import { chromium } from '/tmp/bvcreate/pw/node_modules/playwright/index.mjs';
const base = process.argv[2]; const pre = process.argv[3] || 'screens/xapp';
const OTT = '3c1f6e2a-7b7e-4a55-9a5a-0d6f0b6e9c11';
const ACCT = 'rL3T6yMYRJNY5G87QLGR49sgvWknfKxxCL'; // public issuer address, used only as a stand-in account
// stand-in holder for screenshots: real BEAN ids from the public census, served as this account's account_nfts (the XRPL node is mocked)
const census = JSON.parse(fs.readFileSync(new URL('../xapp-site-preview/snapshot/bean_census_beans.json', import.meta.url)));
const MY = census.beans.list.filter((b) => b.rank).slice(0, 7).map((b) => b.nftokenId);
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const results = {};
async function run(name, { ua, query = '', theme, mock }) {
  const ctx = await browser.newContext({ viewport: { width: Number(process.env.VW || 390), height: 844 }, deviceScaleFactor: 2, userAgent: ua, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  const errs = [], reqs = [], posted = [];
  page.on('pageerror', (e) => errs.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  page.on('request', (r) => reqs.push(r.url()));
  await page.addInitScript(() => {
    window.__posts = []; window.__opened = [];
    // pretend to be Xaman's webview when the UA says so: capture SDK -> Xaman messages
    if (/xumm\/xapp/i.test(navigator.userAgent)) window.ReactNativeWebView = { postMessage: (m) => window.__posts.push(m) };
    window.open = (...a) => { window.__opened.push(a[0]); return null; };
  });
  if (process.env.ROUTE_LIVE === '1') await page.route('https://us-central1-dood-rewards-16760.cloudfunctions.net/labApi/api/bean/**', async (route) => {
    // offline stand-in for the live API (which only allows CORS from xrplhome.io): serve the snapshot with that CORS header
    const u = new URL(route.request().url()); const f = 'bean' + u.pathname.split('/api/bean')[1].replace(/[^\w.-]+/g, '_') + '.json';
    const fp = new URL(`../xapp-site-preview/snapshot/${f}`, import.meta.url);
    if (!fs.existsSync(fp)) return route.fulfill({ status: 404, body: '{}' });
    return route.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'content-type': 'application/json' }, body: fs.readFileSync(fp) });
  });
  if (mock) await page.route('https://xumm.app/**', async (route) => {
    const u = route.request().url();
    const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'content-type': 'application/json' };
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    if (u.includes('/jwt/authorize')) {
      const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
      const jwt = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: ACCT, app_uuidv4: '3534772c-00ed-4bf7-b9f9-c50a738bc921', usr: 'u', net: 'MAINNET', network_type: 'MAINNET' })}.sig`;
      return route.fulfill({ status: 200, headers: cors, body: JSON.stringify({ jwt, ott: { version: '3.0.0', locale: 'en', currency: 'USD', style: (theme || 'LIGHT'), nodetype: 'MAINNET', nodewss: 'wss://xrplcluster.com', account: ACCT, accountaccess: 'FULL', accounttype: 'REGULAR', account_info: { account: ACCT, name: null }, user_device: { currency: 'USD', platform: 'android' }, origin: { type: 'QR', data: {} } } }) });
    }
    if (u.includes('/xapp/ott/')) return route.fulfill({ status: 200, headers: cors, body: JSON.stringify({ version: '3.0.0', locale: 'en', currency: 'USD', style: (theme || 'LIGHT'), nodetype: 'MAINNET', nodewss: 'wss://xrplcluster.com', account: ACCT, accountaccess: 'FULL', accounttype: 'REGULAR', account_info: { account: ACCT, name: null }, user: 'u', user_device: { currency: 'USD', platform: 'android' }, origin: { type: 'QR', data: {} } }) });
    if (u.includes('/jwt/')) return route.fulfill({ status: 200, headers: cors, body: JSON.stringify({ ok: true }) });
    return route.fulfill({ status: 200, headers: cors, body: '{}' });
  });
  if (mock) await page.route('https://xrplcluster.com/**', async (route) => {
    const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'content-type': 'application/json' };
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    return route.fulfill({ status: 200, headers: cors, body: JSON.stringify({ result: { status: 'success', account_nfts: MY.map((id) => ({ NFTokenID: id, Issuer: 'rL3T6yMYRJNY5G87QLGR49sgvWknfKxxCL', NFTokenTaxon: 1 })) } }) });
  });
  await page.goto(`${base}/?${query}`, { waitUntil: 'load' });
  await page.waitForTimeout(6000);
  const info = await page.evaluate(() => ({ xumm: typeof window.Xumm, loaded: !!window.__xummLoaded, bodyBg: getComputedStyle(document.body).backgroundColor, htmlBg: getComputedStyle(document.documentElement).backgroundColor, scrollW: document.documentElement.scrollWidth, innerW: innerWidth, text: document.body.innerText.slice(0, 300) }));
  results[name] = { info, errs: [...new Set(errs)].slice(0, 6), outside: [...new Set(reqs.map((u) => new URL(u).host))].filter((h) => !new URL(base).host.includes(h)) };
  const shot = (n) => page.screenshot({ path: `${pre}-${name}-${n}.png` });
  const tab = async (label) => { await page.getByText(label, { exact: true }).last().click(); await page.waitForTimeout(3500); };
  await shot('week');
  if (name !== 'browser') {
    await tab('Me'); results[name].me = await page.evaluate(() => document.body.innerText.replace(/\n+/g, ' | ').slice(0, 300)); await shot('me');
    await tab('Beans'); await shot('beans');
    await tab('Parade'); await shot('parade');
    await tab('Arcade'); await shot('arcade');
    // Reveal is hidden inside Xaman (IS_XAPP); only a normal browser shows that tab.
    if (name === 'browser') { await tab('Reveal'); await shot('reveal'); }
    await tab('More'); await shot('more');
    await page.getByText('How-to').first().click(); await page.waitForTimeout(3000); await shot('howto');
    await page.getByText('‹ More').first().click(); await page.waitForTimeout(500); await page.getByText('Open in Beanville').first().click(); await page.waitForTimeout(800); await shot('links');
    await page.getByText('Vote in the Parade').first().click(); await page.waitForTimeout(1500);
    await page.getByLabel('About Bean Buddy').click(); await page.waitForTimeout(800); await shot('about');
    results[name].about = await page.evaluate(() => document.body.innerText.slice(-900));
  } else {
    await tab('Me'); results[name].me = await page.evaluate(() => document.body.innerText.replace(/\n+/g, ' | ').slice(0, 300)); await shot('me');
    await tab('More'); await page.getByText('Open in Beanville').first().click(); await page.waitForTimeout(800);
    await page.getByText('Vote in the Parade').first().click(); await page.waitForTimeout(1500);
  }
  results[name].posts = await page.evaluate(() => window.__posts.map((m) => { try { return JSON.parse(m); } catch { return m; } }));
  results[name].opened = await page.evaluate(() => window.__opened);
  await ctx.close();
}
const UA_BROWSER = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Mobile Safari/537.36';
const UA_XAMAN = `${UA_BROWSER} xumm/xapp:3.0.0 ott:${OTT}`;
await run('browser', { ua: UA_BROWSER });
await run('xaman', { ua: UA_XAMAN, query: `xAppToken=${OTT}&xAppStyle=LIGHT`, mock: true });
await run('xaman-dark', { ua: UA_XAMAN, query: `xAppToken=${OTT}&xAppStyle=DARK`, theme: 'DARK', mock: true });
console.log(JSON.stringify(results, null, 1));
await browser.close();
