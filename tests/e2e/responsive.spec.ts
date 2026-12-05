import { expect, test } from '@playwright/test';

const viewports = [
  { name: 'mobile-360', width: 360, height: 780, mobile: true },
  { name: 'mobile-390', width: 390, height: 844, mobile: true },
  { name: 'tablette-768', width: 768, height: 1024, mobile: true },
  { name: 'petit-portable-1024', width: 1024, height: 768, mobile: false },
  { name: 'bureau-1440', width: 1440, height: 900, mobile: false },
] as const;

const overflowOf = (page: import('@playwright/test').Page) =>
  page.evaluate(() => {
    const scroller = document.querySelector('.chat-scroll') as HTMLElement;
    const composer = document.querySelector('.composer') as HTMLElement;
    return {
      document: document.documentElement.scrollWidth - window.innerWidth,
      stage: scroller.scrollWidth - scroller.clientWidth,
      composerBottom: composer.getBoundingClientRect().bottom,
      viewport: window.innerHeight,
    };
  });

test.describe('responsive sans débordement', () => {
  for (const size of viewports) {
    test(`${size.name} reste utilisable et sans débordement horizontal`, async ({ browser }) => {
      test.skip(test.info().project.name !== 'desktop', 'les contextes explicites couvrent tous les formats');
      test.setTimeout(90_000);

      const context = await browser.newContext({
        viewport: { width: size.width, height: size.height },
        isMobile: size.mobile,
        hasTouch: size.mobile,
        deviceScaleFactor: 1,
        reducedMotion: 'reduce',
      });
      const page = await context.newPage();
      await page.addInitScript(() => {
        window.localStorage.setItem(
          'scenechat-studio:v3.1.0',
          JSON.stringify({ prefs: { autoReply: false, showInspector: false } }),
        );
      });
      await page.goto('/', { timeout: 60_000 });
      await expect(page.locator('.scene-intro')).toBeVisible({ timeout: 20_000 });
      await expect(page.getByLabel('Écrire un message')).toBeVisible({ timeout: 20_000 });

      const metrics = await overflowOf(page);
      expect(metrics.document).toBeLessThanOrEqual(1);
      expect(metrics.stage).toBeLessThanOrEqual(1);
      expect(metrics.composerBottom).toBeLessThanOrEqual(size.height + 1);

      const menu = page.getByRole('button', { name: 'Ouvrir les conversations' });
      if (size.width <= 980) {
        await expect(menu).toBeVisible();
        await menu.click();
        await expect(page.locator('.app-shell')).toHaveAttribute('data-sidebar', 'open');
        const sidebar = page.locator('.sidebar');
        await expect(sidebar).toHaveCSS('transform', 'none');
        const sidebarBox = await sidebar.boundingBox();
        expect(sidebarBox).not.toBeNull();
        expect(sidebarBox!.x).toBeGreaterThanOrEqual(-1);
        expect(sidebarBox!.x + sidebarBox!.width).toBeLessThanOrEqual(size.width + 1);

        await page.locator('.mobile-scrim').click({ position: { x: size.width - 8, y: 12 } });
        await expect(page.locator('.mobile-scrim')).toHaveCount(0);
        await expect(page.locator('.app-shell')).toHaveAttribute('data-sidebar', 'closed');
      } else {
        await expect(menu).toBeHidden();
        await expect(page.locator('.sidebar')).toBeVisible();
      }

      await page.getByRole('button', { name: 'Direction artistique' }).click();
      const inspector = page.getByRole('complementary', { name: 'Direction artistique' });
      await expect(inspector).toBeVisible();
      await expect(inspector).toHaveCSS('transform', 'none');
      await expect(inspector).toHaveCSS('opacity', '1');
      const inspectorBox = await inspector.boundingBox();
      expect(inspectorBox).not.toBeNull();
      expect(inspectorBox!.x).toBeGreaterThanOrEqual(-1);
      expect(inspectorBox!.x + inspectorBox!.width).toBeLessThanOrEqual(size.width + 1);
      await expect(page.getByRole('button', { name: 'Fermer la direction artistique' })).toBeVisible();
      await page.getByRole('button', { name: 'Fermer la direction artistique' }).click();

      const after = await overflowOf(page);
      expect(after.document).toBeLessThanOrEqual(1);
      await context.close();
    });
  }
});
