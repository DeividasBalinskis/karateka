// The original multi-frame sheets use different contact points and a two-stroke
// petting sequence. Run their geometry tests against the actual fallback only.
// Current art has independent coverage in 07zz3, 07zzb and 07zzg.
async function legacySheets(page) {
  const match = /\/dojo\.php(?:\?.*)?$/;
  const handler = async route => {
    const response = await route.fetch();
    const html = await response.text();
    const body = html.replace(/window\.GAME=(\{[^<]+\});<\/script>/, (_, json) => {
      const cfg = JSON.parse(json);
      delete cfg.catalog.roster;
      delete cfg.catalog.rosterPets;
      return 'window.GAME=' + JSON.stringify(cfg).replaceAll('<', '\\u003C') + ';</script>';
    });
    if (html === body) throw Error('Expected the Dojo roster in the page before testing the legacy fallback');
    await route.fulfill({ response, body });
  };
  await page.route(match, handler);
  return () => page.unroute(match, handler);
}
module.exports = { legacySheets };
