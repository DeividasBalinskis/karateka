const { expect } = require('@playwright/test');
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
  return status.mode;
  await expect(c).toHaveCSS('pointer-events', 'none');
  await expect.poll(() => c.evaluate(el => {
    const sample = document.createElement('canvas');
    sample.width = sample.height = 64;
    const ctx = sample.getContext('2d');
    ctx.drawImage(el, 0, 0, 64, 64);
    return ctx.getImageData(0, 0, 64, 64).data.filter((v, i) => i % 4 === 3 && v > 32).length;
  })).toBeGreaterThan(100);
};
module.exports = { live };
