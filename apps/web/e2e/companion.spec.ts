import { expect, memorialRow, TEST_USER_ID, test } from './fixtures';
import { expectResponsiveLayout } from './responsive';
import { TEST_VIEWPORTS } from './viewports';

const SLUG = 'rosa-martinez-2024';

test.describe('companion', () => {
  test('every garden has a calico cat that stirs when petted', async ({ page }, testInfo) => {
    await page.goto(`/m/${SLUG}`);
    const cat = page.locator('[data-slot="companion"]');
    await expect(cat).toHaveAttribute(
      'data-spot',
      testInfo.project.name === 'mobile' ? 'stone' : 'basket',
    );
    await page.getByRole('button', { name: 'Pet the cat' }).click();
    await expect(cat).toHaveAttribute('data-petting', 'true');
    await expect(cat).not.toHaveAttribute('data-petting', /.*/, { timeout: 4000 });
  });

  test('the owner can choose no companion on the Edit page', async ({ page, supabase }) => {
    supabase.memorials[0]!.owner_id = TEST_USER_ID;
    await supabase.signIn();
    await page.goto(`/m/${SLUG}/edit`);
    const picker = page.locator('[data-companion-picker]');
    await expect(picker.getByRole('radio', { name: /Calico cat/ })).toBeChecked();
    await picker.getByText('No companion', { exact: true }).click();
    await expect(page.getByText('Companion saved.')).toBeVisible();
    expect(supabase.memorials[0]!.companion).toBe('none');
    await expectResponsiveLayout(page);
    await page.goto(`/m/${SLUG}`);
    await expect(page.getByRole('heading', { level: 1, name: 'Rosa Martínez' })).toBeVisible();
    await expect(page.locator('[data-slot="companion"]')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Pet the cat' })).toHaveCount(0);
  });

  test('the owner can choose the sparrow, which hops when greeted', async ({
    page,
    supabase,
  }, testInfo) => {
    supabase.memorials[0]!.owner_id = TEST_USER_ID;
    await supabase.signIn();
    await page.goto(`/m/${SLUG}/edit`);
    await page.locator('[data-companion-picker]').getByText('Sparrow', { exact: true }).click();
    await expect(page.getByText('Companion saved.')).toBeVisible();
    expect(supabase.memorials[0]!.companion).toBe('bird_sparrow');
    await page.goto(`/m/${SLUG}`);
    const bird = page.locator('[data-slot="companion"]');
    await expect(bird).toHaveAttribute('data-companion', 'bird_sparrow');
    const mobile = testInfo.project.name === 'mobile';
    await expect(bird).toHaveAttribute('data-spot', mobile ? 'stone' : 'basket');
    const sparrow = bird.locator('[data-bird="sparrow"]');
    if (mobile) await expect(sparrow).toHaveAttribute('data-tucked', 'true');
    else await expect(sparrow).not.toHaveAttribute('data-tucked', /.*/);
    await expect(page.getByRole('button', { name: 'Pet the cat' })).toHaveCount(0);
    await page.getByRole('button', { name: 'Say hello to the sparrow' }).click();
    await expect(bird).toHaveAttribute('data-petting', 'true');
  });

  test('the owner can choose the corgi, which perks up when petted', async ({
    page,
    supabase,
  }, testInfo) => {
    supabase.memorials[0]!.owner_id = TEST_USER_ID;
    await supabase.signIn();
    await page.goto(`/m/${SLUG}/edit`);
    await page.locator('[data-companion-picker]').getByText('Corgi', { exact: true }).click();
    await expect(page.getByText('Companion saved.')).toBeVisible();
    expect(supabase.memorials[0]!.companion).toBe('dog_corgi');
    await page.goto(`/m/${SLUG}`);
    const dog = page.locator('[data-slot="companion"]');
    await expect(dog).toHaveAttribute('data-companion', 'dog_corgi');
    await expect(dog).toHaveAttribute(
      'data-spot',
      testInfo.project.name === 'mobile' ? 'stone' : 'basket',
    );
    await expect(dog.locator('[data-corgi]')).toHaveCount(1);
    await page.getByRole('button', { name: 'Pet the corgi' }).click();
    await expect(dog).toHaveAttribute('data-petting', 'true');
  });

  test('every companion fits every screen without covering the name', async ({
    page,
    supabase,
  }) => {
    test.slow();
    for (const companion of ['cat_calico', 'bird_sparrow', 'dog_corgi'] as const) {
      supabase.memorials[0]!.companion = companion;
      for (const viewport of TEST_VIEWPORTS) {
        await page.setViewportSize(viewport);
        await page.goto(`/m/${SLUG}`);
        const pet = (await page.locator('[data-slot="companion"]').boundingBox())!;
        const name = (await page.locator('[data-stone-name]').boundingBox())!;
        const frame = (await page.locator('[data-garden]').boundingBox())!;
        expect(pet.y + pet.height <= name.y || pet.y >= name.y + name.height).toBe(true);
        expect(pet.x).toBeGreaterThanOrEqual(frame.x);
        expect(pet.x + pet.width).toBeLessThanOrEqual(frame.x + frame.width + 1);
        await expectResponsiveLayout(page);
      }
    }
  });
});

test.beforeEach(({ supabase }) => {
  supabase.memorials.push(
    memorialRow({ slug: SLUG, full_name: 'Rosa Martínez', died_date: '2024-07-19' }),
  );
});
