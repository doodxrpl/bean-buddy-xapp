/* Bean Buddy xApp boot. Loads the official Xaman JS SDK (vendored next to this file, MIT) ONLY when the page is opened inside
   Xaman (User-Agent "xumm/xapp:..."). In a normal browser nothing else is loaded. Added to <head> so the SDK is in place before the
   page's `load` event, which the SDK needs for its xApp calls (openBrowser, ready). No other outside scripts, no analytics. */
(function () {
  var ua = navigator.userAgent || '';
  var inXaman = /xumm\/xapp/i.test(ua) || /xAppBuilder/i.test(ua) || /[?&]xAppToken=00000000-1337-4000-9000-000000000000/i.test(location.search || '');
  if (!inXaman) return;
  var base = document.currentScript && document.currentScript.src ? document.currentScript.src.replace(/[^\/]*$/, '') : './vendor/';
  window.__xummLoaded = new Promise(function (resolve) {
    var s = document.createElement('script');
    s.src = base + 'xumm.min.js';
    s.onload = function () { resolve(true); };
    s.onerror = function () { resolve(false); };
    document.head.appendChild(s);
  });
})();
