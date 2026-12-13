import { expect, memorialRow, TEST_USER_ID, test } from './fixtures';
test.use({ reducedMotion: 'reduce' });
test('shots', async ({ page, supabase }) => {
  supabase.memorials.push(
    memorialRow({
      slug: 'rosa',
      full_name: 'Rosa Martínez',
      died_date: '2024-07-19',
      owner_id: TEST_USER_ID,
      stone_shape: 'stele',
      stone_carving: 'lotus',
    }),
    memorialRow({
      slug: 'rosa-g',
      full_name: 'Rosalind Grey',
      died_date: '2019-01-01',
      stone_shape: 'celtic',
      stone_carving: 'none',
    }),
    memorialRow({
      slug: 'rosa-p',
      full_name: 'Rosa Park',
      died_date: '2021-03-01',
      stone_shape: 'pillar',
      stone_carving: 'om',
    }),
    memorialRow({
      slug: 'rosa-a',
      full_name: 'Rose Abrams',
      died_date: '2015-05-01',
      stone_carving: 'star_of_david',
    }),
  );
  await supabase.signIn();
  await page.setViewportSize({ width: 375, height: 760 });
  await page.goto('/browse?q=ros');
  await expect(page.locator('[data-memorial-card]')).toHaveCount(4);
  await page.screenshot({ path: '/tmp/stones/shot-search.png', fullPage: true });
  await page.goto('/m/rosa/edit');
  await page.locator('[data-stone-picker]').scrollIntoViewIfNeeded();
  await page.locator('[data-stone-picker]').screenshot({ path: '/tmp/stones/shot-picker.png' });
});
