# Bean Buddy

A 100% community-created companion for [Beanville](https://xrplhome.io/bean-machine/), created by Cultivate. It reads public Beanville data and the public XRP Ledger. It is independent: it is not made by, or affiliated with, XRPL Labs or Xaman.

This repository is the source for:

- the Expo phone app (iOS / Android)
- the web build
- the **Xaman xApp** (a static web export opened inside Xaman)

Public source: https://github.com/doodxrpl/bean-buddy-xapp

Bean Buddy is read-only. Xaman is used only to learn your XRPL address so it can list your BEANs. It never mints, buys, or asks your wallet to sign anything. Anything involving your wallet or money opens [xrplhome.io](https://xrplhome.io/) in the browser.

## Licence

All rights reserved, shown for review. The source is shown for Xaman xApp review and for transparency. See `LICENSE`.

## Run (phone / web)

```bash
npm install
npx expo start
```

Expo SDK 58. The live Beanville API only allows CORS from `https://xrplhome.io`, so a local web preview needs a proxy or the bundled snapshots used by the xApp preview build.

## Xaman xApp

Build the static package (live public API, for hosting at `https://xrplhome.io/bean-buddy/xapp/`):

```bash
python3 tools/build-xapp.py package   # writes xapp-site/ and bean-buddy-xapp.zip
```

Preview build (bundled data snapshots, for hosting on any origin):

```bash
python3 tools/build-xapp.py preview   # writes xapp-site-preview/
```

Setup steps for the Xaman Developer Console, hosting requirements, storage, and the review checklist are in `xapp-src/XAPP-SETUP.md`.

Until Xaman **approves** the xApp, it is **sandboxed**: only the developer's device and up to 10 Guest Device IDs can open it. A link is not enough on its own. After approval (the review usually takes 1–2 weeks), anyone with the link or QR can open it.

Inside Xaman, the About sheet links to Support, Privacy Policy and Terms at https://xrplhome.io/bean-buddy/xapp/support.html, privacy.html and terms.html. Those pages are hosted and managed by the site owner and may 404 until he uploads them. They open with `xumm.xapp.openBrowser`. The About sheet also links to the public source at https://github.com/doodxrpl/bean-buddy-xapp (label "Source code", translated). A small credit "🔋 Powered by DOOD™" (never "$dOOd") sits directly under "Bean Buddy created by Cultivate" on About and at the bottom of the More tab, and links to https://xrplhome.io/powered-by-dood.html. There is no link to buying $dOOd or to any token price or DEX. A prominent full-width "Mint a BEAN" button at the top of the This week tab opens https://xrplhome.io/bean-machine/ the same way (plain wording only).

Inside Xaman:

- All body text is at least 16 px (tab labels, captions and chips included).
- The slot-machine **Reveal** demo is hidden (it remains in the phone app and in a normal browser, labelled DEMO ONLY, and never charges or mints).
- The public-feed cache stays in memory only (no `bv:` localStorage writes). The language pick is the only preference saved, and it goes to Xaman's `userstore` (key `beanbuddylang`).
- The official Xaman SDK may still write its own session token (`XummSdkJwt`) to the webview's localStorage; that is the SDK's default, not Bean Buddy's.

Outside Xaman (phone app and a normal browser), the public-feed cache is also written to AsyncStorage (localStorage on the web) under `bv:` keys, and the language pick is saved as `bv:lang`.

The Xaman API key in `src/xapp.ts` is the public application key (no secret is in this repo).

## Languages

English, Español, Português (Brasil), Français, Deutsch, 日本語, 한국어, 简体中文. Auto-detect uses the saved pick, then (inside Xaman) the xApp locale from the one-time token, then the phone or browser language, then English.

Only UI text is translated. BEAN names, trait names, ids, and everything Beanville's server sends stay as received. "Bean Buddy created by Cultivate" and "🔋 Powered by DOOD™" are brand lines and are not translated (never written as "$dOOd").

Edit `tools/i18n/<lang>.txt` and run `python3 tools/i18n/build.py`. The translations are machine-drafted; native speakers are welcome to polish them. One 16 px / 360 px judgement call: the French tab label for "This week" is shortened to "Sem." so it fits on one line in the xApp tab bar.

## Tests

Headless checks (Playwright + Chrome), including a simulated Xaman webview:

```bash
python3 tools/i18n/build.py          # regenerate src/i18n/*.ts from tools/i18n/*.txt
node tools/xapp-test.mjs http://localhost:8741
node tools/xapp-review-test.mjs http://localhost:8741
```

`tools/xapp-review-test.mjs` checks 16 px body text, no overflow at 360 px in German and French, the hidden Reveal tab, and that the xApp writes no `bv:` keys to localStorage.
