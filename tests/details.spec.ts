import {expect, test} from '@playwright/test';
import dedent from 'dedent';
import {mockGedcomResponse} from './helpers';

test.describe('Details panel', () => {
  test('ignores a family that is not in the file', async ({page, context}) => {
    await mockGedcomResponse(
      context,
      dedent`
        0 HEAD
        1 GEDC
        2 VERS 7.0
        0 @I1@ INDI
        1 NAME Bonifacy /Gibbs/
        1 FAMS @VOID@
        1 FAMS @F1@
        0 @I2@ INDI
        1 NAME Marie /Gibbs/
        1 FAMC @F1@
        0 @F1@ FAM
        1 HUSB @I1@
        1 CHIL @I2@
        0 TRLR
      `,
    );
    await page.goto('/#/view?url=https://example.org/family.ged&indi=I1');

    const details = page.getByTestId('details');
    await expect(details).toContainText('Bonifacy Gibbs');
    await expect(
      details.getByRole('link', {name: 'Marie Gibbs'}),
    ).toBeVisible();
  });
});
