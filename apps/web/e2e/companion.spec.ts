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

    const earTime = () =>
      page.evaluate(() => {
        const ear = document.querySelector('[data-slot="companion"] .garden-cat-ear');
        const animation = ear?.getAnimations()[0];
        return animation ? Number(animation.currentTime) : null;
      });
    await page.getByRole('button', { name: 'Pet the cat' }).click();
    await page.waitForTimeout(700);
    await page.getByRole('button', { name: 'Pet the cat' }).click();
    await expect.poll(earTime).not.toBeNull();
    expect(await earTime()).toBeLessThan(500);
  });

  test('the companion stirs now and then on its own, but not with reduced motion', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      Math.random = () => 0.999;
    });
    await page.clock.install();
    await page.goto(`/m/${SLUG}`);
    const cat = page.locator('[data-slot="companion"]');
    await expect(cat).toBeVisible();
    await expect(cat).not.toHaveAttribute('data-stir', /.*/);
    const stirAfter = async (step: number) => {
      await page.clock.runFor(step);
      return cat.getAttribute('data-stir');
    };
    await page.clock.runFor(12_000);
    expect(await cat.getAttribute('data-stir')).toBeNull();
    await expect.poll(() => stirAfter(500)).toBe('a');
    await expect.poll(() => stirAfter(300)).toBeNull();
    await page.clock.runFor(12_000);
    await expect.poll(() => stirAfter(500)).toBe('b');

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.reload();
    await expect(cat).toBeVisible();
    for (let step = 0; step < 20; step += 1) expect(await stirAfter(2_000)).toBeNull();
  });

  test('the owner can choose no companion on the Edit page', async ({ page, supabase }) => {
    supabase.memorials[0]!.owner_id = TEST_USER_ID;
    await supabase.signIn();
    await page.goto(`/m/${SLUG}/edit`);
    const picker = page.locator('[data-companion-picker]');
    await expect(picker.getByRole('radio', { name: /^Cat/ })).toBeChecked();
    await expect(picker.getByRole('radio', { name: 'Calico' })).toBeChecked();
    await picker.getByText('No companion', { exact: true }).click();
    expect(supabase.memorials[0]!.companion).toBe('cat_calico');
    await expectResponsiveLayout(page);
    await page.getByRole('button', { name: 'Save changes' }).click();
    await expect(page.getByText('Changes saved.')).toBeVisible();
    expect(supabase.memorials[0]!.companion).toBe('none');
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
    await page.locator('[data-companion-picker]').getByText('Bird', { exact: true }).click();
    await page.getByRole('button', { name: 'Save changes' }).click();
    await expect(page.getByText('Changes saved.')).toBeVisible();
    expect(supabase.memorials[0]!.companion).toBe('bird_sparrow');
    const bird = page.locator('[data-slot="companion"]');
    await expect(bird).toHaveAttribute('data-companion', 'bird_sparrow');
    const mobile = testInfo.project.name === 'mobile';
    await expect(bird).toHaveAttribute('data-spot', mobile ? 'stone' : 'basket');
    const sparrow = bird.locator('[data-bird="sparrow"]');
    if (mobile) await expect(sparrow).toHaveAttribute('data-tucked', 'true');
    else await expect(sparrow).not.toHaveAttribute('data-tucked', /.*/);
    await expect(page.getByRole('button', { name: 'Pet the cat' })).toHaveCount(0);
    await page.getByRole('button', { name: 'Say hello to the bird' }).click();
    await expect(bird).toHaveAttribute('data-petting', 'true');
  });

  test('the owner can choose a dog, which perks up when petted', async ({
    page,
    supabase,
  }, testInfo) => {
    supabase.memorials[0]!.owner_id = TEST_USER_ID;
    await supabase.signIn();
    await page.goto(`/m/${SLUG}/edit`);
    await page.locator('[data-companion-picker]').getByText('Dog', { exact: true }).click();
    await page.getByRole('button', { name: 'Save changes' }).click();
    await expect(page.getByText('Changes saved.')).toBeVisible();
    expect(supabase.memorials[0]!.companion).toBe('dog_corgi');
    const dog = page.locator('[data-slot="companion"]');
    await expect(dog).toHaveAttribute('data-companion', 'dog_corgi');
    await expect(dog).toHaveAttribute(
      'data-spot',
      testInfo.project.name === 'mobile' ? 'stone' : 'basket',
    );
    await expect(dog.locator('[data-corgi]')).toHaveCount(1);
    await page.getByRole('button', { name: 'Pet the dog' }).click();
    await expect(dog).toHaveAttribute('data-petting', 'true');
  });

  test('the owner picks a stone shape and carving, saved with the form', async ({
    page,
    supabase,
  }) => {
    supabase.memorials[0]!.owner_id = TEST_USER_ID;
    await supabase.signIn();
    await page.goto(`/m/${SLUG}/edit`);
    const picker = page.locator('[data-stone-picker]');
    await expect(picker.getByRole('radio', { name: 'Arch' })).toBeChecked();
    await expect(picker.locator('[data-carving-picker]').getByRole('radio')).toHaveCount(8);
    await picker.getByText('Pillar', { exact: true }).click();
    await picker.getByText('Lotus', { exact: true }).click();
    await expectResponsiveLayout(page);
    await page.getByRole('button', { name: 'Save changes' }).click();
    await expect(page.getByText('Changes saved.')).toBeVisible();
    expect(supabase.memorials[0]!.stone_shape).toBe('pillar');
    expect(supabase.memorials[0]!.stone_carving).toBe('lotus');
    await expect(page.locator('[data-stone-face="pillar"]')).toHaveCount(1);
    await expect(page.locator('[data-carving="lotus"]')).toHaveCount(1);

    await page.goto(`/m/${SLUG}/edit`);
    await picker.getByText('Celtic cross', { exact: true }).click();
    await expect(picker.locator('[data-carving-picker]')).toHaveCount(0);
    await page.getByRole('button', { name: 'Save changes' }).click();
    await expect(page.getByText('Changes saved.')).toBeVisible();
    await expect(page.locator('[data-stone-face="celtic"]')).toHaveCount(1);
    await expect(page.locator('[data-carving]')).toHaveCount(0);
  });

  test('the owner can pick a coat or kind for each animal', async ({ page, supabase }) => {
    supabase.memorials[0]!.owner_id = TEST_USER_ID;
    await supabase.signIn();
    await page.goto(`/m/${SLUG}/edit`);
    const picker = page.locator('[data-companion-picker]');
    const coats = picker.locator('[data-coat-picker]');
    await expect(coats.getByRole('radio')).toHaveCount(6);
    await coats.getByText('Ginger', { exact: true }).click();
    await expect(coats.getByRole('radio', { name: 'Ginger' })).toBeChecked();
    await expectResponsiveLayout(page);

    await picker.getByText('Dog', { exact: true }).click();
    await expect(coats.getByRole('radio')).toHaveCount(13);
    await expect(coats.getByRole('radio', { name: 'Corgi', exact: true })).toBeChecked();
    await coats.getByText('Husky', { exact: true }).click();
    await expect(coats.getByRole('radio', { name: 'Husky' })).toBeChecked();
    await expectResponsiveLayout(page);

    await picker.getByText('Bird', { exact: true }).click();
    await expect(coats.getByRole('radio')).toHaveCount(3);
    await expect(coats.getByRole('radio', { name: 'Sparrow' })).toBeChecked();
    await coats.getByText('Robin', { exact: true }).click();

    await picker.getByText('No companion', { exact: true }).click();
    await expect(coats).toHaveCount(0);
    await picker.getByText('Bird', { exact: true }).click();
    await coats.getByText('Robin', { exact: true }).click();
    expect(supabase.memorials[0]!.companion).toBe('cat_calico');
    await page.getByRole('button', { name: 'Save changes' }).click();
    await expect(page.getByText('Changes saved.')).toBeVisible();
    expect(supabase.memorials[0]!.companion).toBe('bird_robin');

    supabase.memorials[0]!.companion = 'cat_ginger';
    await page.goto(`/m/${SLUG}`);
    await expect(page.locator('[data-slot="companion"] [data-cat="ginger"]')).toHaveCount(1);
    supabase.memorials[0]!.companion = 'dog_corgi_tricolor';
    await page.goto(`/m/${SLUG}`);
    await expect(page.locator('[data-slot="companion"] [data-corgi="tricolor"]')).toHaveCount(1);
    supabase.memorials[0]!.companion = 'dog_husky';
    await page.goto(`/m/${SLUG}`);
    await expect(page.locator('[data-slot="companion"] [data-dog="husky"]')).toHaveCount(1);
    supabase.memorials[0]!.companion = 'bird_bluebird';
    await page.goto(`/m/${SLUG}`);
    await expect(page.locator('[data-slot="companion"] [data-bird="bluebird"]')).toHaveCount(1);
  });

  test('the owner can choose the rabbit, which twitches its ears when petted', async ({
    page,
    supabase,
  }, testInfo) => {
    supabase.memorials[0]!.owner_id = TEST_USER_ID;
    await supabase.signIn();
    await page.goto(`/m/${SLUG}/edit`);
    await page.locator('[data-companion-picker]').getByText('Rabbit', { exact: true }).click();
    const coats = page.locator('[data-coat-picker]');
    await expect(coats.getByRole('radio')).toHaveCount(5);
    await expect(coats.getByRole('radio', { name: 'Brown' })).toBeChecked();
    await coats.getByText('Black and white', { exact: true }).click();
    await page.getByRole('button', { name: 'Save changes' }).click();
    await expect(page.getByText('Changes saved.')).toBeVisible();
    expect(supabase.memorials[0]!.companion).toBe('rabbit_dutch');
    const rabbit = page.locator('[data-slot="companion"]');
    await expect(rabbit).toHaveAttribute('data-companion', 'rabbit_dutch');
    await expect(rabbit).toHaveAttribute(
      'data-spot',
      testInfo.project.name === 'mobile' ? 'stone' : 'basket',
    );
    await page.getByRole('button', { name: 'Pet the rabbit' }).click();
    await expect(rabbit).toHaveAttribute('data-petting', 'true');
  });

  for (const companion of ['cat_calico', 'bird_sparrow', 'dog_corgi', 'rabbit_brown'] as const) {
    test(`the ${companion} companion fits every screen without covering the name`, async ({
      page,
      supabase,
    }) => {
      test.slow();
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
    });
  }
});

test.beforeEach(({ supabase }) => {
  supabase.memorials.push(
    memorialRow({ slug: SLUG, full_name: 'Rosa Martínez', died_date: '2024-07-19' }),
  );
});
