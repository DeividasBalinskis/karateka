// The original multi-frame sheets use different contact points and a two-stroke
// petting sequence. Run their geometry tests against the actual fallback only.
// Current art has independent coverage in 07zz3, 07zzb and 07zzg.
//
// The site's sw.js answers page navigations itself; page.route never sees those requests,
// so the changed page would silently not be used. Both helpers therefore first remove the
// service worker of this page and stop it from registering again on this page (tests only).
async function noServiceWorker(page) {
  await page.addInitScript(() => { if (navigator.serviceWorker) navigator.serviceWorker.register = () => Promise.reject(new Error('service worker off in this test')); });
  await page.evaluate(async () => { if (navigator.serviceWorker) for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister(); }).catch(() => {});
}
/** Serves dojo.php with the window.GAME catalog changed by edit(catalog); throws if the catalog is not in the page */
async function editCatalog(page, edit, what) {
  await noServiceWorker(page);
  const match = /\/dojo\.php(?:\?.*)?$/;
  const handler = async route => {
    const response = await route.fetch();
    const html = await response.text();
    const body = html.replace(/window\.GAME=(\{[^<]+\});<\/script>/, (_, json) => {
      const cfg = JSON.parse(json);
      edit(cfg.catalog);
      return 'window.GAME=' + JSON.stringify(cfg).replaceAll('<', '\\u003C') + ';</script>';
    });
    if (html === body) throw Error('Expected the Dojo catalog in the page before testing ' + what);
    await route.fulfill({ response, body });
  };
  await page.route(match, handler);
  return () => page.unroute(match, handler);
}
/** Oldest sheets: no roster at all */
const legacySheets = page => editCatalog(page, c => { delete c.roster; delete c.rosterPets; }, 'the legacy fallback');
/** Current drawings, but the frame players are off (no cels, no K25 player): every fighter moves the old way (lunge, knock-back).
    Works for any fighter, also when all of them get frames later */
const noFrames = page => editCatalog(page, c => { c.cels = {}; c.k25 = 0; }, 'the old movement path');
/** Puslapio laikas, kurį galima sustabdyti ir stumti rankomis; paleistas (go) tęsiasi nuo ten, kur sustojo */
const clock = () => { const own = performance.now.bind(performance), raf = window.requestAnimationFrame.bind(window), real = () => own() + off; let at = null, off = 0; window.FT = { real, set(v) { at = v; }, go() { if (at != null) off += Math.max(0, at - real()); at = null; } }; performance.now = () => at == null ? real() : at; window.requestAnimationFrame = f => raf(t => f(at == null ? t + off : at)); };
module.exports = { legacySheets, noFrames, clock };
