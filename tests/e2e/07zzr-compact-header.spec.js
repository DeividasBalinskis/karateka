// Narrow windows should still leave space for the last button and its badge.
const { test, expect } = require('@playwright/test');
const { login, sql, noJsErrors } = require('./helpers');
test.use({ trace: 'off', screenshot: 'off', video: 'off' });

async function fits(page, control) {
  await expect(control).toBeVisible();
  expect(await control.evaluate(el => {
    const b = el.getBoundingClientRect(), doc = document.documentElement;
    return b.left >= 0 && b.right <= doc.clientWidth + 1 && doc.scrollWidth <= innerWidth + 1;
  })).toBe(true);
}

test('Compact navigation · trial, language and menu fit in all three languages', async ({ browser }) => {
  for (const language of ['lt','en','ru']) {
    const p = await login(browser, null, 320, 568, undefined, language);
    try {
      await p.goto('index.php');
      for (const width of [320,375,412]) {
        await p.setViewportSize({width,height:812});
        const menu = p.locator('#burgerBtn');
        await fits(p,menu);
        await fits(p,p.locator('.site-header .nav-cta.mobile-only'));
        await menu.click();
        await expect(p.locator('#navList')).toBeVisible();
        await menu.click();
        await expect(p.locator('#navList')).toBeHidden();
      }
      noJsErrors(p);
    } finally { await p.context().close(); }
  }
});

test('Compact navigation · club switcher fits a narrow staff screen', async ({browser}) => {
  const admin = sql("SELECT email FROM accounts WHERE role='admin' AND status='active' ORDER BY id LIMIT 1");
  const p = await login(browser,admin,320,568);
  try {
    await p.goto('admin/');
    const switcher = p.locator('.site-header .site-switch > summary');
    await fits(p,switcher);
    await switcher.click();
    await fits(p,p.locator('.site-header .ss-panel'));
    await switcher.click();
    await expect(p.locator('.site-header .ss-panel')).toBeHidden();
    const bell = p.locator('.site-header .ntf-bell');
    if (await bell.count()) await fits(p,bell);
    noJsErrors(p);
  } finally { await p.context().close(); }
});
