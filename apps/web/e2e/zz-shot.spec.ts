import { test } from './fixtures';
test.use({ reducedMotion: 'reduce', deviceScaleFactor: 2 });
for (const [name, query] of [
  ['stone', 'habitat=bed&spot=stone'],
  ['front', 'habitat=bed&spot=front'],
]) {
  test(`shot ${name}`, async ({ page }, info) => {
    test.skip(info.project.name !== 'mobile');
    await page.goto(`/dev/companions?${query}`);
    await page.waitForTimeout(1200);
    await page.screenshot({ path: `/tmp/shots/spot-${name}-phone.png` });
  });
}
