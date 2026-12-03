# Bean Buddy xApp: setup guide for the site owner

Bean Buddy for Xaman is a **100% community-created** xApp for Beanville, created by Cultivate. It is read-only: it shows the town,
parade, arcade, odds, How-to (Guides + Dailies) and **My BEANs**. (The slot-machine "Reveal" demo is in the phone app and the normal-browser build only; it is hidden inside Xaman.) It never creates a sign request, never mints, and
**minting is just a link out to https://xrplhome.io/bean-machine/** (the live-mint switch stays off).

An xApp is a normal web page that Xaman opens in its own webview. So "setting it up" is: (1) host these static files, (2) register the page
in the Xaman Developer Console, (3) test it in Xaman (while it is sandboxed: only the developer's device and up to 10 Guest Device IDs can open it),
(4) optionally ask Xaman to review it (usually 1–2 weeks). Only after it is **Approved** can anyone with the link or QR open it.

---------------------------------------------------------------------------------------------------------------------------------------

## 1. Host the files (one upload, nothing to build)

This zip mirrors your web root. Upload the **`bean-buddy/`** folder so the page is served at

    https://xrplhome.io/bean-buddy/xapp/

(it sits next to your existing `https://xrplhome.io/bean-buddy/auth/` page). `XAPP-SETUP.md` (this file) is for you; do not upload it.

| File | What it is |
|---|---|
| `bean-buddy/xapp/index.html` | the page (all asset paths are **relative**, `./...`, so it works in that sub-folder) |
| `bean-buddy/xapp/_expo/static/js/web/index-*.js` | the whole app in one script (~740 KB, ~230 KB gzipped) |
| `bean-buddy/xapp/vendor/xumm.min.js` | the **official Xaman JS SDK**, vendored (npm `xumm@1.8.1`, MIT, byte-identical to https://xumm.app/assets/cdn/xumm.min.js, sha256 `01605dae1b6a083b61f810a0ab34e712f36b1077b57725c36f5ddfca0214a756`) |
| `bean-buddy/xapp/vendor/xapp-boot.js` | 12 lines: loads the SDK above **only inside Xaman** (User-Agent contains `xumm/xapp`). In a normal browser nothing from Xaman is loaded |
| `bean-buddy/xapp/vendor/xumm-LICENSE.txt` | the SDK's MIT licence |
| `icon-512.png`, `apple-touch-icon.png`, `favicon.png` | the Bean Buddy icon (from the app's `assets/icon.png`); use `icon-512.png` for the Console |

Requirements for the host (from https://docs.xaman.dev/environments/xapps-dapps/cors-xapp):
* Valid HTTPS certificate on the standard port 443 (no http, no custom port; some Android phones fail otherwise).
* `index.html` must be served for `/bean-buddy/xapp/` **with the trailing slash** (the usual directory index does this). Use the trailing-slash URL
  everywhere (Console, QR codes, links). Without it, the relative paths would resolve one folder up.
* Allow CORS (`Access-Control-Allow-Origin: *`) on these static files.
* **Do not send `X-Frame-Options: DENY` or a restrictive `frame-ancestors` for this folder.** Xaman shows an xApp in its own webview (and
  xAppBuilder uses an iframe). On this site, the site-wide Content-Security-Policy included a `frame-ancestors` rule that only allowed the
  site's own origins. That caused Xaman to show "Webpage not available (`net::ERR_BLOCKED_BY_RESPONSE`)" until it was fixed.
* **The live fix** is a `.htaccess` in `bean-buddy/xapp/` that **sets** (replaces, for this folder only) `Content-Security-Policy` to exactly
  `base-uri 'self'; upgrade-insecure-requests` — no `frame-ancestors`. Apache needs `mod_headers`. Example:

      <IfModule mod_headers.c>
        Header set Access-Control-Allow-Origin "*"
        Header set Content-Security-Policy "base-uri 'self'; upgrade-insecure-requests"
      </IfModule>

  `Header set` replaces a site-wide CSP for this folder; do not add `frame-ancestors` back on this policy.
* If you use a tighter CSP than the one above, this folder still needs: `script-src 'self'` (no inline scripts are used),
  `connect-src https://us-central1-dood-rewards-16760.cloudfunctions.net https://xrplcluster.com https://s1.ripple.com:51234 https://s2.ripple.com:51234 https://xumm.app https://oauth2.xumm.app`,
  `img-src https: data:`. A policy of only `base-uri 'self'; upgrade-insecure-requests` does not add those restrictions, and is what is live.
* **The live feeds only answer CORS requests from `https://xrplhome.io`.** That is why the app must be hosted on xrplhome.io (as above). On any other
  domain the data feeds are blocked by your labApi CORS rule.

Check after uploading:

    curl -sI https://xrplhome.io/bean-buddy/xapp/ | head -3          # 200, text/html
    curl -sI https://xrplhome.io/bean-buddy/xapp/vendor/xumm.min.js   # 200, javascript
    curl -sI https://xrplhome.io/bean-buddy/xapp/ | grep -i content-security-policy
    # should be: Content-Security-Policy: base-uri 'self'; upgrade-insecure-requests

Then open `https://xrplhome.io/bean-buddy/xapp/` in a normal phone browser: it should show Bean Buddy with live data (this is the "browser" mode,
see section 5).

---------------------------------------------------------------------------------------------------------------------------------------

## 2. Register the xApp in the Xaman Developer Console

Do this with the **existing Bean Buddy application** (API key `3534772c-00ed-4bf7-b9f9-c50a738bc921`), so the key built into the page matches.
(Docs warn: with several apps/xApps, use the right API key or the page cannot talk to Xaman: https://docs.xaman.dev/environments/xapps-dapps/develop-and-test.)

1. Open the Developer Console: **https://apps.xumm.dev/** (Xaman's console; it is also linked from the Xaman docs) and sign in.
2. Select the Bean Buddy application (the one with the key above).
3. Open the application's **xApp** tab (https://apps.xumm.dev/app-xapp is the link the docs give for it).
4. Enable the xApp and fill in:
   * **xApp URL:** `https://xrplhome.io/bean-buddy/xapp/`  (exactly, with the trailing slash)
   * **Title:** `Bean Buddy`
   * **Description:** `Bean Buddy: a 100% community-created Beanville companion. Town, parade, arcade, odds, guides and your BEANs. Read-only; minting happens on xrplhome.io. Created by Cultivate. Not affiliated with XRPL Labs or Xaman.`
   * **Icon:** upload `icon-512.png`
   * **Support URL / contact:** `https://xrplhome.io/bean-buddy/xapp/support.html` (hosted and managed by the site owner; may 404 until he uploads the page). Xaman shows a "Contact Developer" button that opens this if the xApp is slow to start
     (https://docs.xaman.dev/js-ts-sdk/sdk-syntax/xumm.xapp/ready).
   * Switch on **"Xaman Loader Screen"** (the "loader till SDK ready() is called" option). Bean Buddy calls `xumm.xapp.ready()` as soon as its first
     data is on screen, so users see only Xaman's loader and no second one.
   The Console's exact field labels are not spelled out in the public docs and may differ slightly from the above; use the closest field.
5. Note the xApp **identifier** the Console shows (this app's sandboxed identifier is `sandbox.4c968f87ffc7`).
6. Testers (sandbox = you + up to 10 people): in Xaman on each person's phone go to **Settings, Advanced, Device ID** (double-tap to copy). In the
   xApp tab paste your own into **Debug Device ID** and testers' into **Guest Device IDs**
   (https://docs.xaman.dev/environments/xapps-dapps/develop-and-test and .../xappbuilder/xappbuilder-faq).
7. *(Only for the optional normal-browser sign-in)* On the application **home page** add
   `https://xrplhome.io/bean-buddy/xapp/` to **"Origin/Redirect URIs (one per line)"** (https://docs.xaman.dev/environments/browser-web3).
   Keep the existing `https://xrplhome.io/bean-buddy/auth/` line (that one is for the phone app). **The xApp inside Xaman does not need this line**;
   it is only for people who open the same link in Safari/Chrome and tap "Sign in with Xaman".

---------------------------------------------------------------------------------------------------------------------------------------

## 3. Test it in Xaman before any public listing

Until Xaman approves the xApp it is **sandboxed**: only the developer's device (Debug Device ID) plus up to 10 Guest Device IDs can open it.
A link or QR is not enough on its own. "Anyone with the link can open it" is the **Approved** state, which comes after the review (usually 1–2 weeks).

* On a phone with Xaman and the Device ID registered, open the sandbox test link:
  **https://xumm.app/detect/xapp:sandbox.4c968f87ffc7**
  (the general form is `https://xumm.app/detect/xapp:<identifier>`; this xApp's identifier is `sandbox.4c968f87ffc7`).
  Docs: https://docs.xaman.dev/environments/xapps-dapps/debugging. You can also paste that link into Notes/Messages and tap it, or make a QR code of it.
* Checklist inside Xaman (none of this can be checked outside real Xaman; the build was only tested with a simulated Xaman webview):
  - [ ] Opens with Xaman's loader, then Bean Buddy; no second loader; no white flash.
  - [ ] **Me** tab says "Your account in Xaman" with your own r-address, and lists your BEANs. There is no "Sign in" / "Sign out" button inside Xaman.
  - [ ] Switch Xaman's theme (Light / Dark / Moonlight / Royal), reopen the xApp: the colours follow it.
  - [ ] Tap any "↗" link (e.g. **Mint on Beanville**): Xaman asks "leave Xaman?", then opens the page in the phone's browser.
  - [ ] Nothing ever asks you to sign. (The app has no sign-request code at all.)
  - [ ] Scroll/tap on iPhone and Android at small widths (360 px): nothing cut off.
* Debugging on a phone is awkward; options in https://docs.xaman.dev/environments/xapps-dapps/debugging : the remote JS console, **OTT replay** (open your xApp
  in a desktop browser with the user agent set to `xumm/xapp` and the `xAppToken` from the phone, on the same Wi-Fi), and the desktop
  **xAppBuilder** (https://docs.xaman.dev/environments/xapps-dapps/xappbuilder).

---------------------------------------------------------------------------------------------------------------------------------------

## 4. Going public: request the Xaman review

Three states (https://docs.xaman.dev/environments/xapps-dapps/requirements): **Sandboxed** (the developer's device + up to 10 Guest Device IDs; a link is not enough on its own) → **Approved** (anyone with the link/QR; this is what the review grants, usually after 1–2 weeks) →
**Listed** (shown to all Xaman users; Xaman is selective and new projects usually stay unlisted for a while).

How to ask (https://docs.xaman.dev/environments/xapps-dapps/xapp-publishing-and-review): create a ticket in the **Xaman Support xApp**, opened from
the phone that has Xaman: **https://xaman.app/detect/xapp:xumm.support-md**. Include (their list):

1. What the xApp does in one or two sentences, and who it is for.
2. Title, description, icon (use the ones from step 2).
3. **Public GitHub link(s)** to the xApp source (required; see "What you still need" below).
4. Who is releasing it (you or your company) and your **KYC-verified** Xaman account + the XRPL addresses it uses (it uses none except the user's own
   address for reading; it reads issuer `rL3T6yMYRJNY5G87QLGR49sgvWknfKxxCL`, taxon 1).
5. Tokens it uses: none. How it makes money: it doesn't. Fees: none.
6. Every transaction type it asks users to sign: **none** (it never asks for a signature).
7. Third-party services: Beanville public API (Google Cloud Functions `us-central1-dood-rewards-16760.cloudfunctions.net`), xrplhome.io (art), public XRPL
   servers (`xrplcluster.com`, `s1.ripple.com`, `s2.ripple.com`), Xaman (account). **No analytics, ads or tracking.**
8. Backend: none (static files only).
9. How long tested and with how many testers; support contacts; testnet access (not applicable, it reads mainnet only).
10. Confirmation you checked the Required and Expected lists and agree Xaman can revoke it at any time.

**Every change, however small, needs a new review** (reply on the same ticket with a changelog), and Xaman re-reviews after each Xaman release.

### What you still need (we cannot supply these)
* **KYC** for the person/company releasing it (https://help.xaman.app/app/learning-more-about-xaman/kyc) and not being anonymous.
* **Public GitHub repo** for the xApp source: https://github.com/doodxrpl/bean-buddy-xapp
  The source is the Expo project (`src/`, `App.tsx`, `tools/build-xapp.py`); it contains no secrets (only the public API key).
* **Support, Privacy Policy and Terms & Conditions links** reachable inside the xApp, plus a support channel that answers. The About sheet shows all
  three, opened with `xumm.xapp.openBrowser` inside Xaman (a normal link outside). The pages are hosted and managed by the site owner, so he can
  change them without a rebuild. They may 404 until he uploads them:
    - Support: https://xrplhome.io/bean-buddy/xapp/support.html
    - Privacy Policy: https://xrplhome.io/bean-buddy/xapp/privacy.html
    - Terms: https://xrplhome.io/bean-buddy/xapp/terms.html
  The About sheet also links to the public source (`XAPP_LINKS.source`, label `about.source`, English "Source code") at
  https://github.com/doodxrpl/bean-buddy-xapp, opened with `openBrowser` inside Xaman. The About sheet already says it is independent /
  not affiliated with XRPL Labs or Xaman, names every third-party service, and says there is no tracking.
* **Credits on the About sheet and at the bottom of the More tab:** the line "Bean Buddy created by Cultivate" is unchanged. Directly under it is
  the small credit "🔋 Powered by DOOD™" (that exact spelling, never "$dOOd"; the brand text is not translated), linking to
  https://xrplhome.io/powered-by-dood.html via `openBrowser` inside Xaman. The xApp has no link to buying $dOOd or to any token price or DEX.
* Be aware of the review's **"Expected"** list: an xApp should add value for "a significant share of Xaman users" and "if your xApp has no real
  interaction with Xaman or the XRP Ledger, it should be a website". Bean Buddy is read-only and for one collection, so a public *Listing* is
  uncertain; the **Approved (link/QR only)** state is the realistic target and is fine for sharing with the community. Also, the review text says xApps
  must not "promote speculation or push users towards buying tokens" and must not break App Store/Google Play rules. The phone app's **Reveal** tab is a free
  slot-machine style demo (labelled "DEMO ONLY") that never charges or mints; **it is hidden entirely inside Xaman**, so that UI never appears in the xApp.

---------------------------------------------------------------------------------------------------------------------------------------

## 5. How it works (so you can review it)

* **Detect Xaman:** Xaman opens xApps with a User-Agent containing `xumm/xapp:<version> ... ott:<one-time token>` and adds `?xAppToken=...&xAppStyle=...` to the
  URL. Bean Buddy checks the User-Agent exactly like the official SDK does (https://docs.xaman.dev/concepts/authorization).
* **Get the account:** inside Xaman only, `vendor/xapp-boot.js` loads the vendored SDK; the app does `new Xumm('3534772c-…')` and reads
  **`xumm.user.account`** (the r-address). That is all it ever reads. No QR, no PKCE redirect, no "Login with Xaman" button (Xaman's rules forbid those inside an
  xApp), no secret, no payload, no push.
  **Storage, inside Xaman:** the public-feed cache stays in memory for the session only — Bean Buddy writes no `bv:` keys (and no other keys) to localStorage or cookies. The only preference it saves is the language pick, which goes to Xaman's **`xumm.userstore`** under `beanbuddylang` (see below). The official SDK itself still keeps its session token under the key `XummSdkJwt` in the webview's localStorage; that is the SDK's built-in default, not Bean Buddy's.
  **Storage, outside Xaman** (the same page opened in a normal browser, and the phone app): the public-feed cache is also written to AsyncStorage (localStorage on the web) under `bv:` keys, and the language pick is saved as `bv:lang`. That is intentional and is not used inside Xaman.
* **Language (8 languages):** Bean Buddy reads Xaman's own language from the one-time-token data (**`xumm.environment.ott` → `locale`**) and shows the
  matching translation (English, Español, Português, Français, Deutsch, 日本語, 한국어, 简体中文; anything else shows English). A language picker (🌐 in the header, and
  More → Language) lets the user override it. The pick is the **only** thing Bean Buddy ever writes, and it goes to Xaman's **`xumm.userstore`** under the key
  `beanbuddylang` (value `{"lang":"de"}`), not to localStorage, so it follows the user across devices. Order: saved pick, then Xaman's locale, then English.
  Only UI text is translated; BEAN names, trait names and everything Beanville's server sends are shown exactly as received.
* **External links:** `xumm.xapp.openBrowser({url})` so Xaman asks before leaving (https://docs.xaman.dev/js-ts-sdk/sdk-syntax/xumm.xapp/openbrowser).
* **Loader:** `xumm.xapp.ready()` once the first data is on screen (https://docs.xaman.dev/js-ts-sdk/sdk-syntax/xumm.xapp/ready).
* **Theme:** `xAppStyle` = LIGHT / DARK / MOONLIGHT / ROYAL. Light keeps Bean Buddy's cream look; the other three use Xaman's own page and card colours
  (https://docs.xaman.dev/environments/xapps-dapps/style-guide). The page background is transparent from the first paint.
* **Normal browser** (same link opened in Safari/Chrome): no SDK is loaded. "Sign in with Xaman" uses the same PKCE flow as the phone app
  (public key, no secret) but returns to the page's own URL (needs step 2.7), or people can paste an address for a read-only view.
* **My BEANs:** `account_nfts` on the public XRPL for issuer `rL3T6yMYRJNY5G87QLGR49sgvWknfKxxCL`, taxon 1, matched to `/bean/census` and `/bean/town`.
* **Phone-first:** one column (max 560 px wide, centred on desktop), zoom disabled, safe-area aware. Inside Xaman all body text (including captions, counts, tab labels and chips) is at least 16 px, and buttons/chips are at least 40 px tall (the review asks for both). Outside Xaman the original slightly smaller captions are kept.
* **Mint a BEAN:** a prominent full-width button at the top of the This week tab (label `mint.cta`, translated; English "Mint a BEAN") opens https://xrplhome.io/bean-machine/ with `openBrowser` inside Xaman. The wording is plain: no price, bet, jackpot or token-buy copy. Text is at least 16 px and the tap target is at least 48 px.
* **Reveal tab:** the slot-machine mint-reveal demo is **hidden inside Xaman** (no BET / JACKPOT / PULL LEVER UI). It remains in the phone app and in a normal browser, labelled DEMO ONLY, and never charges or mints.
* **No outside scripts or analytics:** the only script files are Bean Buddy's own bundle and the vendored Xaman SDK (Xaman only). Fonts are system fonts.

## 6. If you change something / rebuild

    cd beanville-app && python3 tools/build-xapp.py package      # -> xapp-site/ and bean-buddy-xapp.zip (live public API)
    python3 tools/build-xapp.py preview                          # -> xapp-site-preview/ (uses bundled data snapshots; for demo hosting)
    node tools/xapp-test.mjs <url>                               # headless checks with a simulated Xaman webview

## Docs used
* https://docs.xaman.dev/environments/xapps-dapps (xApps overview, sample code)
* https://docs.xaman.dev/environments/xapps-dapps/requirements
* https://docs.xaman.dev/environments/xapps-dapps/xapp-publishing-and-review
* https://docs.xaman.dev/environments/xapps-dapps/develop-and-test
* https://docs.xaman.dev/environments/xapps-dapps/debugging
* https://docs.xaman.dev/environments/xapps-dapps/cors-xapp
* https://docs.xaman.dev/environments/xapps-dapps/style-guide
* https://docs.xaman.dev/environments/xapps-dapps/xumm-ui-interaction
* https://docs.xaman.dev/environments/xapps-dapps/xappbuilder/xappbuilder-faq
* https://docs.xaman.dev/concepts/authorization
* https://docs.xaman.dev/environments/browser-web3
* https://docs.xaman.dev/js-ts-sdk/xumm-sdk-intro and https://docs.xaman.dev/js-ts-sdk/sdk-syntax/xumm.user
* https://docs.xaman.dev/js-ts-sdk/sdk-syntax/xumm.xapp/ready and .../openbrowser
