import {BrowserContext} from '@playwright/test';
import * as fs from 'fs';

/**
 * Sets up a hermetic test environment by blocking external tracking and
 * Google Fonts requests. All UI and chart fonts are bundled locally by Vite.
 */
export async function setupHermeticEnvironment(
  context: BrowserContext,
): Promise<void> {
  await context.route('**/*google-analytics.com/**', (route) => route.abort());
  await context.route('**/*googletagmanager.com/**', (route) => route.abort());
  await context.route('**/*fonts.googleapis.com/**', (route) => route.abort());
  await context.route('**/*fonts.gstatic.com/**', (route) => route.abort());
}

/**
 * Mocks the endpoint for GEDCOM file requests using the provided GEDCOM content string.
 */
export async function mockGedcomResponse(
  context: BrowserContext,
  gedcomContent: string,
): Promise<void> {
  await context.route('**/family.ged', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'text/plain',
      headers: {'Access-Control-Allow-Origin': '*'},
      body: gedcomContent,
    });
  });
}

/**
 * Sets up interception for raw GEDCOM requests, fulfills them with cached test data
 * and sets up CORS proxy checks and analytics blocking.
 */
export async function setupGedcomRoute(context: BrowserContext): Promise<void> {
  const gedcomContent = fs.readFileSync(
    'src/datasource/testdata/test.ged',
    'utf-8',
  );

  await mockGedcomResponse(context, gedcomContent);
}
