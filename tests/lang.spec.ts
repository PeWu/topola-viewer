import {expect, test} from '@playwright/test';
import {setupGedcomRoute, setupHermeticEnvironment} from './helpers';

test.describe('Language URL parameter (lang)', () => {
  test.beforeEach(async ({context}) => {
    await setupHermeticEnvironment(context);
    await setupGedcomRoute(context);
  });

  test('overrides UI language and dates via hash lang parameter', async ({
    page,
  }) => {
    await page.goto('/#/view?url=https://example.org/family.ged&lang=pl');
    await page.locator('#chart .person-region').first().waitFor();

    await expect(page.locator('html')).toHaveAttribute('lang', 'pl');
    await expect(page.getByRole('button', {name: 'Drukuj'})).toBeVisible();
    await expect(page.locator('#content')).toContainText('Narodziny');
    // Side panel formats 18 JUN 1970 with Polish long month name.
    await expect(page.locator('#content')).toContainText('18 czerwca 1970');
    // Chart SVG formats 18 JUN 1970 with Polish short month name.
    await expect(page.locator('#chart')).toContainText('18 cze 1970');
  });

  test('supports top-level ?lang= query parameter', async ({page}) => {
    await page.goto('/?lang=de#/view?url=https://example.org/family.ged');
    await page.locator('#chart .person-region').first().waitFor();

    await expect(page.locator('html')).toHaveAttribute('lang', 'de');
    await expect(page.getByRole('button', {name: 'Drucken'})).toBeVisible();
    await expect(page.locator('#content')).toContainText('Geburt');
    await expect(page.locator('#content')).toContainText('18. Juni 1970');
  });

  test('handles full locale tags (de-DE, nl_NL, and unsupported fallback)', async ({
    page,
  }) => {
    await page.goto('/#/view?url=https://example.org/family.ged&lang=de-DE');
    await page.locator('#chart .person-region').first().waitFor();

    await expect(page.locator('html')).toHaveAttribute('lang', 'de');
    await expect(page.getByRole('button', {name: 'Drucken'})).toBeVisible();

    // Underscore-separated tag for a supported language (Dutch).
    await page.goto('/#/view?url=https://example.org/family.ged&lang=nl_NL');
    await expect(page.locator('html')).toHaveAttribute('lang', 'nl');
    await expect(page.getByRole('button', {name: 'Afdrukken'})).toBeVisible();
    await expect(page.locator('#content')).toContainText('Geboorte');

    // Unsupported locale tag with underscore falls back to English.
    await page.goto('/#/view?url=https://example.org/family.ged&lang=ja_JP');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.getByRole('button', {name: 'Print'})).toBeVisible();
    await expect(page.locator('#content')).toContainText('Birth');
  });

  test('reacts dynamically when lang changes via hash routing', async ({
    page,
  }) => {
    await page.goto('/#/view?url=https://example.org/family.ged&lang=en');
    await page.locator('#chart .person-region').first().waitFor();

    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.getByRole('button', {name: 'Print'})).toBeVisible();
    await expect(page.locator('#chart')).toContainText('18 Jun 1970');

    // Change only the hash without reloading the page.
    await page.evaluate(() => {
      window.location.hash =
        '#/view?url=https://example.org/family.ged&lang=pl';
    });

    await expect(page.locator('html')).toHaveAttribute('lang', 'pl');
    await expect(page.getByRole('button', {name: 'Drukuj'})).toBeVisible();
    await expect(page.locator('#content')).toContainText('Narodziny');
    await expect(page.locator('#content')).toContainText('18 czerwca 1970');
    await expect(page.locator('#chart')).toContainText('18 cze 1970');
  });

  test('preserves lang across in-app navigation', async ({page}) => {
    await page.goto('/#/view?url=https://example.org/family.ged&lang=pl');
    await page.locator('#chart .person-region').first().waitFor();

    // 1. Selecting another person preserves lang=pl.
    await page.getByText('Radobod').click({force: true});
    await expect(page).toHaveURL(/lang=pl/);
    await expect(page.getByRole('button', {name: 'Drukuj'})).toBeVisible();

    // 2. Switching chart type via View menu preserves lang=pl.
    await page.getByText('Widok', {exact: true}).click();
    await page.getByText('Wszyscy krewni', {exact: true}).click();
    await expect(page).toHaveURL(/view=relatives/);
    await expect(page).toHaveURL(/lang=pl/);
    await expect(page.getByRole('button', {name: 'Drukuj'})).toBeVisible();

    // 3. Clicking the title navigates to Intro page while preserving lang=pl.
    await page.getByRole('link', {name: 'Topola Genealogy'}).click();
    await expect(page).toHaveURL(/#\/\?lang=pl$/);
    await expect(page.getByText('Przykłady')).toBeVisible();
    await expect(page.getByText('Otwórz plik', {exact: true})).toBeVisible();
  });
});

test.describe('Language override in non-English browser locale', () => {
  test.use({locale: 'pl-PL'});

  test.beforeEach(async ({context}) => {
    await setupHermeticEnvironment(context);
    await setupGedcomRoute(context);
  });

  test('falls back to navigator.language and allows explicit lang=en / lang=en-GB override', async ({
    page,
  }) => {
    // Without lang parameter, uses browser's Polish locale.
    await page.goto('/#/view?url=https://example.org/family.ged');
    await page.locator('#chart .person-region').first().waitFor();
    await expect(page.locator('html')).toHaveAttribute('lang', 'pl');
    await expect(page.getByRole('button', {name: 'Drukuj'})).toBeVisible();

    // Explicit lang=en overrides Polish browser locale.
    await page.goto('/#/view?url=https://example.org/family.ged&lang=en');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.getByRole('button', {name: 'Print'})).toBeVisible();
    await expect(page.locator('#content')).toContainText('Birth');
    await expect(page.locator('#chart')).toContainText('18 Jun 1970');

    // Explicit lang=en-GB also overrides Polish browser locale.
    await page.goto('/#/view?url=https://example.org/family.ged&lang=en-GB');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.getByRole('button', {name: 'Print'})).toBeVisible();
  });
});
