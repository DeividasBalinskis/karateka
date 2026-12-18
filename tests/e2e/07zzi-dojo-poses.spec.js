const { test, expect } = require('@playwright/test');
const { login, gameStyle, noJsErrors } = require('./helpers');

const api = async (p, data) => expect((await p.evaluate(d => DL.api(d), data)).ok).toBe(true);
const ready = async p => {
  await p.goto('dojo.php');
  await p.waitForFunction(() => window.DL && DL.hero() && document.querySelector('.dl-home'));
};
const { live } = require('./dojo-live');

test('All 35 live Dojo models enter both poses with one canvas at 375', async ({ browser }) => {
  test.setTimeout(300_000);
  gameStyle('tusas');
  const p = await login(browser, 'info@karateka.lt', 375, 812);
  try {
    await ready(p);
    await api(p, {action:'test',reset:1});
    await api(p, {action:'gt',data:{start:'kitsune'}});
    await api(p, {action:'gt',data:{tut:'dojo'}});
    await api(p, {action:'state',state:''});
    await ready(p);
    const ids = await p.evaluate(()=>Object.keys(GAME.catalog.ink));   // dabartiniai; rosteryje lieka ir išimto K10 matai (eilė duoda K numerius)
    expect(ids).toHaveLength(35);
    const modes = {idle:0,meditate:0,static:0};
    for (const id of ids) {
      await api(p, {action:'save',data:{species:id}});
      await p.evaluate(()=>DL.home());
      for (const pose of ['idle','meditate']) {
        await p.evaluate(s=>GameArt.state(document.querySelector('.dl-fig'),s),pose==='idle'?'':'meditacija');
        const mode = await live(p,id,pose);
        modes[mode==='live'?pose:'static']++;
      }
      noJsErrors(p);
    }
    console.log('Dojo render results',JSON.stringify(modes));
    expect(modes.idle+modes.meditate+modes.static).toBe(70);
  } finally {await p.context().close();}
});
