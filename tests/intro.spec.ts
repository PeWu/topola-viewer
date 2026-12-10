import {expect, test} from '@playwright/test';
import {setupHermeticEnvironment} from './helpers';

test.describe('Intro page', () => {
  test.beforeEach(async ({page, context}) => {
    await setupHermeticEnvironment(context);
    await page.goto('/');
  });

  test('displays intro text', async ({page}) => {
    await expect(page.getByText('Examples')).toBeVisible();
  });

  test('displays menu', async ({page}) => {
    await expect(page.getByText('Open file', {exact: true})).toBeVisible();
    await expect(page.getByText('Load from URL', {exact: true})).toBeVisible();
  });

  test('displays dismissible v4 banner that persists dismissal', async ({
    page,
  }) => {
    const banner = page.getByTestId('v4-banner');
    await expect(banner).toBeVisible();
    await expect(
      banner.getByRole('link', {name: /previous version \(v3\)/i}),
    ).toHaveAttribute('href', /\/v3\/$/);

    await banner.getByRole('button', {name: 'Dismiss banner'}).click();
    await expect(banner).toBeHidden();

    await page.reload();
    await expect(banner).toBeHidden();
  });
});
