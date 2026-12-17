const { test, expect } = require('@playwright/test');
const { login, gameStyle, noJsErrors } = require('./helpers');

const api = async (p, data) => expect((await p.evaluate(d => DL.api(d), data)).ok).toBe(true);
const ready = async p => {
  await p.goto('dojo.php');
  await p.waitForFunction(() => window.DL && DL.hero() && document.querySelector('.dl-home'));
};
const gear = p => p.evaluate(() => DL.hero().gt.gear);
const live = async (p, id, pose) => {
  const b = p.locator('.dl-hero canvas.ink-hero'), c = p.locator('.dl-hero canvas.ink-live');
  await expect(b).toHaveAttribute('data-ink', id);
  await expect(c).toHaveCount(1);
  await expect(c).toHaveAttribute('data-ink', id);
  await expect(c).toHaveAttribute('data-pose', pose);
  await expect(c).toHaveAttribute('data-cover', '1', { timeout: 15_000 });
  await expect(c).toBeVisible();
  const status = await b.evaluate(async el => {
    const stop = el._liveOff;
    const mode = await stop?.ready;
    return { mode, error: stop?.error || '' };
  });
  // A static fallback is valid only on devices with no WebGL. A missing file or invalid rig must fail.
  if (status.mode === 'static') {
    expect(status.error).toBe('WebGL unavailable');
    expect(await p.evaluate(() => !!document.createElement('canvas').getContext('webgl'))).toBe(false);
  } else {
    expect(status.mode).toBe('live');
    const changed = await c.evaluate(async el => {
      const px = document.createElement('canvas');
      px.width = px.height = 96;
      const ctx = px.getContext('2d');
      const read = () => {
        ctx.clearRect(0, 0, 96, 96);
        ctx.drawImage(el, 0, 0, 96, 96);
        return ctx.getImageData(0, 0, 96, 96).data;
      };
      const a = read();
      await new Promise(resolve => setTimeout(resolve, 420));
      return read().some((v, i) => Math.abs(v - a[i]) > 3);
    });
    expect(changed).toBe(true);
  }
  console.log(id, pose, status.mode);
  await expect(c).toHaveCSS('pointer-events', 'none');
  await expect.poll(() => c.evaluate(el => {
    const sample = document.createElement('canvas');
    sample.width = sample.height = 64;
    const ctx = sample.getContext('2d');
    ctx.drawImage(el, 0, 0, 64, 64);
    return ctx.getImageData(0, 0, 64, 64).data.filter((v, i) => i % 4 === 3 && v > 32).length;
  })).toBeGreaterThan(100);
};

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
      await expect(picks).toHaveCount(36);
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
