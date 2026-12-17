// Karate kova v3: ką laikai rankose, tas ir keičia kovą. Du ginklai - du smūgiai į skirtingas vietas, ilgas ginklas - vienas stipresnis, skydas - dar viena saugoma vieta.
// Taisyklės tikrinamos be naršyklės (tests/setup/kovos-v3.php), pusiausvyra - tools/zaidimo-balansas.php budai. Naršyklėje - ar pasirinkimai aiškūs telefone ir dideliame ekrane.
const { test } = require('@playwright/test');
const path = require('path'), { execFileSync } = require('child_process');
const { check } = require('./helpers');

const ROOT = path.join(__dirname, '..', '..');
const php = (args, ms) => execFileSync('php', args, { cwd: ROOT, timeout: ms || 120_000, maxBuffer: 8 << 20 }).toString();

test('v3 rules on the server: two weapons, staff, shield, perks, bots, old fights', () => {
  const list = JSON.parse(php([path.join(ROOT, 'tests', 'setup', 'kovos-v3.php')]).split(/\r?\n/).pop());
  check('all rules were really tried', list.length >= 40, String(list.length)); list.forEach(([name, good, got]) => check(name, good, got));
});

test('balance: every way of fighting wins 45-55 % against one weapon and against each other; perks within ±5 %', () => {
  test.setTimeout(300_000); const out = php([path.join(ROOT, 'tools', 'zaidimo-balansas.php'), 'budai', '10000'], 290_000), q = JSON.parse(out.trim().split(/\r?\n/).pop()), T = q.tab; console.log(out);   // lentelė - į ataskaitą
  for (const x of ['dual', 'staff', 'shield']) for (const y of ['one', 'dual', 'staff', 'shield']) if (x !== y) check(`${x} against ${y}: ${T[x][y].toFixed(1)} %`, T[x][y] >= 45 && T[x][y] <= 55);
  for (const [k, v] of Object.entries(q.perk)) check(`perk ${k} against none: ${v.toFixed(1)} %`, v >= 45 && v <= 55);
});

const { expect } = require('@playwright/test');
const { login, gameStyle, noJsErrors, PASSWORD } = require('./helpers');
const api = (p, data) => p.evaluate(d => DL.api(d), data);
const ranks = (p, group) => p.locator('[data-' + group + '][aria-pressed="true"]').evaluateAll((buttons, key) =>
  buttons.map(b => [b.dataset[key], b.dataset.rank || '']).sort((a, b) => a[1].localeCompare(b[1])), group);

for (const [mode, width, height, language, right, left] of [
  ['one', 1440, 900, 'lt', 's_pagalys', ''],
  ['shield', 375, 812, 'lt', 's_kardas', 's_lenta'],
  ['dual', 375, 812, 'en', 's_pagalys', 's_pagalys'],
  ['staff', 1440, 900, 'ru', 's_lazda', ''],
]) {
  test('v3 ' + mode + ' · player choices, protected zones and server strike order (' + language + ', ' + width + ' px)', async ({ browser }) => {
    test.setTimeout(75_000);
    gameStyle('tusas');
    const p = await login(browser, 'info@karateka.lt', width, height, PASSWORD, language);
    let id;
    try {
      await p.goto('dojo.php'); await p.waitForFunction(() => window.DL && DL.hero());
      const gt = async data => expect((await api(p, { action: 'gt', data })).ok).toBe(true);
      for (const tut of ['dojo', 'kova']) await gt({ tut });
      expect((await api(p, { action: 'test', try: 'shark' })).ok).toBe(true);
      await gt({ gear: { sq: 'kaire', k: '' } });
      await gt({ gear: { sq: 'desine', k: right } });
      if (left) await gt({ gear: { sq: 'kaire', k: left } });
      await p.reload(); await p.waitForFunction(() => window.DL && DL.start && DL.hero());
      expect(await p.evaluate(() => DL.hero().gt.gear.style)).toBe(mode);
      await p.evaluate(() => DL.start('kova', 'easy'));
      const fight = p.locator('.kv.kv-v3'), go = p.locator('[data-go]');
      await expect(fight).toBeVisible();
      id = Number(new URL(p.url()).searchParams.get('m'));
      expect(id).toBeGreaterThan(0);
      const frozen = (await api(p, { match: id })).match.state;
      expect(frozen.v).toBe(3);
      expect(frozen.r.zones).toBe(1);
      expect(frozen.r.k.shield).toBe(.5);
      expect(frozen.r.k).toMatchObject(await p.evaluate(() => DL.C.gear.k));
      expect(frozen.sides.a.gear).toMatchObject({ style: mode, sq: { desine: right, kaire: left } });
      expect(await p.locator('.kg.my [data-kg]').evaluateAll(els => els.map(el => el.dataset.kg).sort()))
        .toEqual(['desine', 'galva', 'kaire', 'krutine', 'kunas']);
      const item = p.locator('.kg.my [data-kg="desine"]');
      await item.click();
      await expect(p.locator('.kg-c')).toContainText(await p.evaluate(k => DL.C.gear.kit[k][1], right));
      // Clicking an attack must remain possible while the equipment hint is visible.
      await expect(fight.locator('[data-att]')).toHaveCount(4);
      await expect(fight.locator('[data-def]')).toHaveCount(4);
      const attack = k => fight.locator('[data-att="' + k + '"]'), block = k => fight.locator('[data-def="' + k + '"]');
      await attack('kizami').click();
      await expect(p.locator('.kg-c')).toHaveCount(0);
      await expect(go).toBeDisabled();
      const zones = sel => p.locator(sel).evaluateAll(els => els.map(e => e.dataset.z).sort());
      if (mode === 'one') {
        for (const z of ['galva', 'krutine', 'pilvas', 'kojos']) {
          await block(z).click();
          expect(await zones('.kv-z.on')).toEqual([z]);
          await expect.poll(() => zones('.kz.on')).toEqual([z]);
        }
      }
      await block('galva').click();
      expect(await zones('.kv-z.on')).toEqual(['galva']);
      if (mode === 'shield' || mode === 'dual') {
        await expect(go).toBeDisabled();
        const dual = mode === 'dual', second = dual ? attack('barai') : block('kojos');
        await second.click();
        await expect(go).toBeEnabled();
        expect(await ranks(p, dual ? 'att' : 'def')).toEqual([[dual ? 'kizami' : 'galva', '1'], [dual ? 'barai' : 'kojos', '2']]);
        await expect(second).toHaveAttribute('aria-label', dual ? /Second strike/ : /Skydas.*Pusė žalos/);
        if (!dual) {
          expect(await zones('.kv-z.on:not(.half)')).toEqual(['galva']);
          expect(await zones('.kv-z.on.half')).toEqual(['kojos']);
          await expect.poll(() => zones('.kz.on.half')).toEqual(['kojos']);
        }
        await second.click(); await expect(go).toBeDisabled();
        expect(await ranks(p, dual ? 'att' : 'def')).toHaveLength(1);
        await second.click();
      } else {
        expect(await zones('.kv-z.half')).toEqual([]);
        await expect(fight.locator('[data-rank="2"]')).toHaveCount(0);
      }
      await expect(go).toBeEnabled();
      const response = p.waitForResponse(r => r.url().includes('zaidimas.php') && r.request().method() === 'POST' && r.request().postDataJSON().action === 'turn');
      await go.click();
      const result = await (await response).json();
      expect(result.ok).toBe(true);
      const last = result.match.state.last;
      expect(last.a.att).toBe('kizami');
      expect(last.a.def).toBe('galva');
      expect(last.a.att2).toBe(mode === 'dual' ? 'barai' : undefined);
      expect(last.a.def2).toBe(mode === 'shield' ? 'kojos' : undefined);
      expect(last.blows.a.map(b => b.att)).toEqual(mode === 'dual' ? ['kizami', 'barai'] : ['kizami']);
      await expect(fight.locator('[aria-pressed="true"]')).toHaveCount(0, { timeout: 20_000 });
      await expect(p.locator('.dl-game')).not.toHaveClass(/\bbusy\b/, { timeout: 20_000 });
      await expect(go).toBeDisabled();
      noJsErrors(p);
    } finally {
      if (id) await api(p, { action: 'forfeit', match: id });
      await p.context().close();
    }
  });
}
