#!/usr/bin/env python3
"""Build the Bean Buddy Xaman xApp (static web export).
  python3 tools/build-xapp.py package   -> xapp-site/          (+ bean-buddy-xapp.zip)  live public API, for https://xrplhome.io/bean-buddy/xapp/
  python3 tools/build-xapp.py preview   -> xapp-site-preview/  bundled data snapshots (live API only allows CORS from xrplhome.io), for Expo hosting
"""
import os, re, shutil, subprocess, sys, json, zipfile, urllib.request, time
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(ROOT)
mode = sys.argv[1] if len(sys.argv) > 1 else 'package'
out = 'xapp-site' if mode == 'package' else 'xapp-site-preview'
LAB = 'https://us-central1-dood-rewards-16760.cloudfunctions.net/labApi/api'
env = dict(os.environ)
env.pop('EXPO_PUBLIC_API_BASE', None)
if mode == 'preview': env['EXPO_PUBLIC_API_SNAPSHOT'] = '1'
else: env.pop('EXPO_PUBLIC_API_SNAPSHOT', None)
shutil.rmtree(out, ignore_errors=True)
subprocess.run(['npx', 'expo', 'export', '-p', 'web', '--output-dir', out], check=True, env=env)

# ---- index.html: relative paths, Xaman boot script, viewport, transparent html/body ----
p = f'{out}/index.html'; h = open(p).read()
h = h.replace('href="/favicon.ico"', 'href="./favicon.png"').replace('src="/_expo/', 'src="./_expo/')
h = h.replace('<meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />',
  '<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover" />\n'
  '    <meta name="theme-color" content="#7B3F1D" />\n'
  '    <link rel="apple-touch-icon" href="./apple-touch-icon.png" />\n'
  '    <script src="./vendor/xapp-boot.js"></script>')
h = h.replace('</style>', '''      /* Xaman xApp: html/body transparent from the first paint (no white flash); no zoom/overscroll bounce; stable text size */
      html, body { background: transparent; -webkit-text-size-adjust: 100%; overscroll-behavior: none; touch-action: manipulation; }
    </style>''', 1)
h = h.replace('<title>Bean Buddy</title>', '<title>Bean Buddy</title>\n    <meta name="description" content="Bean Buddy: a 100% community-created app for Beanville. Created by Cultivate. Not affiliated with XRPL Labs or Xaman." />')
assert './_expo/' in h and 'xapp-boot.js' in h and 'href="/' not in h and 'src="/' not in h, 'html rewrite failed'
open(p, 'w').write(h)
os.remove(f'{out}/favicon.ico') if os.path.exists(f'{out}/favicon.ico') else None
os.remove(f'{out}/metadata.json') if os.path.exists(f'{out}/metadata.json') else None
os.makedirs(f'{out}/vendor', exist_ok=True)
for f in os.listdir('xapp-src/vendor'): shutil.copy(f'xapp-src/vendor/{f}', f'{out}/vendor/{f}')
for f in ['icon-512.png', 'apple-touch-icon.png', 'favicon.png']: shutil.copy(f'xapp-src/{f}', f'{out}/{f}')

if mode == 'preview':
    os.makedirs(f'{out}/snapshot', exist_ok=True)
    # a one-time copy of the public feeds so the preview works from any origin (cached files from research/api-cache, refreshed here)
    names = ['bean/census/beans','bean/census','bean/catalog','bean/library','bean/status','bean/town','bean/odds','bean/parade','bean/fieldhour','bean/board','bean/midway','bean/dailies','bean/arcade/leaderboard','bean/arcade/recent','bean/moved-away','bean/sets','bean/shop']
    for n in names:
        fn = re.sub(r'[^\w.-]+', '_', n) + '.json'
        try:
            d = urllib.request.urlopen(urllib.request.Request(f'{LAB}/{n}', headers={'Accept': 'application/json'}), timeout=40).read()
            json.loads(d)
        except Exception as e:
            print('live fetch failed for', n, e, '-> using cached copy'); d = open(f'research/api-cache/{fn}', 'rb').read()
        open(f'{out}/snapshot/{fn}', 'wb').write(d); time.sleep(0.3)
    print('snapshot files:', len(os.listdir(f'{out}/snapshot')))
else:
    # Zip layout mirrors the web root: upload the bean-buddy/ folder, XAPP-SETUP.md is for the site owner and is NOT uploaded.
    with zipfile.ZipFile('bean-buddy-xapp.zip', 'w', zipfile.ZIP_DEFLATED) as z:
        z.write('xapp-src/XAPP-SETUP.md', 'XAPP-SETUP.md')
        for dp, _, fs in os.walk(out):
            for f in sorted(fs):
                full = os.path.join(dp, f); z.write(full, 'bean-buddy/xapp/' + os.path.relpath(full, out))
    print('zip written: bean-buddy-xapp.zip', os.path.getsize('bean-buddy-xapp.zip'), 'bytes')
print('built', out)
