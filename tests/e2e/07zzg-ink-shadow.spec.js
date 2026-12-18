const { test, expect } = require('@playwright/test');
const { login, gameStyle, noJsErrors } = require('./helpers');

const api = async (p, data) => expect((await p.evaluate(d => DL.api(d), data)).ok).toBe(true);
const ready = async p => {
  await p.goto('dojo.php');
  await p.waitForFunction(() => window.DL && DL.hero() && document.querySelector('.dl-home'));
};
const gear = p => p.evaluate(() => DL.hero().gt.gear);
const { live } = require('./dojo-live');

for (const [w, h] of [[375, 812], [1440, 900]]) {
  test('Ink Shadow · start, meditation, mirror and chest · ' + w, async ({ browser }) => {
    test.setTimeout(100_000);
    gameStyle('tusas');
    const p = await login(browser, 'info@karateka.lt', w, h);
    try {
      await ready(p);
      await api(p, { action: 'test', reset: 1 });
      await api(p, { action: 'gt', data: { tut: 'dojo' } });
      await api(p, { action: 'state', state: '' });
      await ready(p);
      const starters = p.locator('.dl-over [data-start]'), enter = p.locator('.dl-over [data-startok]');
      await expect(starters).toHaveCount(3);
      expect(await starters.evaluateAll(els => els.map(el => el.dataset.start))).toEqual(['kitsune', 'icepanda', 'hedgehog']);
      await expect(enter).toBeDisabled();
      await p.locator('[data-start="hedgehog"]').click();
      await enter.click();
      await expect(p.locator('.dl-over')).toBeHidden();
      await live(p, 'hedgehog', 'idle');
      const meditate = p.locator('.dl-st [data-state="meditacija"]');
      await meditate.click();
      await live(p, 'hedgehog', 'meditate');
      await meditate.click();
      await live(p, 'hedgehog', 'idle');

      // Admin access must already work before granting test items and unlocking the collection.
      await p.locator('.dl-mirror').click();
      await expect(p.locator('.dl-sheet[data-tab="chars"]')).toBeVisible();
      const picks = p.locator('.iv-r [data-pick]');
      await expect(picks).toHaveCount(35);   // K10 išimtas 2026-12-18
      await expect(p.locator('.iv-r [data-pick].no')).toHaveCount(0);
      await p.locator('.iv-r [data-pick="shark"]').click();
      await p.locator('.iv-l [data-use="shark"]').click();
      await expect.poll(() => p.evaluate(() => DL.hero().species)).toBe('shark');
      if (await p.locator('.dl-sheet').isVisible()) await p.locator('.dl-x').click();
      await api(p, { action: 'test', all_items: 1 });
      await ready(p);
      await live(p, 'shark', 'idle');

      await p.locator('.dl-chest').click();
      await expect(p.locator('.dl-sheet[data-tab="items"]')).toBeVisible();
      const slots = p.locator('.dl-eq .eq-s[data-sq]');
      await expect(slots).toHaveCount(5);
      expect(await slots.evaluateAll(els => els.map(el => el.dataset.sq).sort())).toEqual(['desine', 'galva', 'kaire', 'krutine', 'kunas']);
      await expect(p.locator('.dl-eq .eq-p[data-s="pets"]')).toBeVisible();
      await p.locator('.dl-eq [data-sq="galva"]').click();
      await expect(p.locator('.iv-r [data-pick="s_puodas"]')).toBeVisible();
      await expect(p.locator('.iv-r [data-pick="s_lazda"]')).toHaveCount(0);
      await p.locator('.gh-q [data-sq=""]').click();

      const wear = async (key, slot, off = false) => {
        const tile = p.locator('.iv-r [data-pick="' + key + '"]');
        if (await tile.getAttribute('aria-pressed') !== 'true') await tile.click();
        await p.locator('.iv-l ' + (off ? '[data-goff="' + slot + '"]' : '[data-gput="' + key + '"][data-gsq="' + slot + '"]')).click();
        await expect.poll(async () => (await gear(p)).sq[slot] || '').toBe(off ? '' : key);
        await expect(p.locator('.dl-eq [data-sq="' + slot + '"]' + (off ? ':not(.has)' : '.has'))).toBeVisible();
      };
      const kimono = await p.evaluate(() => Object.keys(DL.C.items).find(k => DL.C.items[k][0] === 'kimono' && DL.hero().gt.owned[k]));
      expect(kimono).toBeTruthy();
      await wear('s_puodas', 'galva');
      await wear('s_amuletas', 'krutine', true);
      await wear('s_amuletas', 'krutine');
      await wear(kimono, 'kunas');
      await wear('s_pagalys', 'desine');
      await wear('s_pagalys', 'kaire');
      expect((await gear(p)).style).toBe('dual');
      await wear('s_lazda', 'desine');
      expect((await gear(p)).style).toBe('staff');
      await expect(p.locator('.dl-eq .two[data-sq="kaire"]')).toBeVisible();
      await wear('s_lazda', 'desine', true);
      await wear('s_kardas', 'desine');
      await wear('s_lenta', 'kaire');
      await ready(p);
      expect(await gear(p)).toMatchObject({ style: 'shield', sq: { galva: 's_puodas', krutine: 's_amuletas', kunas: kimono, desine: 's_kardas', kaire: 's_lenta' } });
      noJsErrors(p);
    } finally { await p.context().close(); }
  });
}
