import { expect, test } from '@playwright/test';
import fs from 'node:fs';

const seed = async (page: import('@playwright/test').Page) => {
  await page.addInitScript(() => {
    window.localStorage.setItem(
      'scenechat-studio:v3.1.0',
      JSON.stringify({ prefs: { autoReply: false, showInspector: false } }),
    );
  });
};

const settle = async (page: import('@playwright/test').Page) => {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(350);
  await page.addStyleTag({
    content:
      '*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}',
  });
  await page.waitForTimeout(120);
};

test.describe('captures premium', () => {
  test('desktop, tablette, mobile et thème Papier', async ({ browser }) => {
    test.skip(test.info().project.name !== 'desktop', 'les contextes explicites pilotent les formats');
    test.setTimeout(90_000);
    fs.mkdirSync('.shots', { recursive: true });

    const desktop = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 1,
      reducedMotion: 'reduce',
    });
    const page = await desktop.newPage();
    await seed(page);
    await page.goto('/');
    await expect(page.locator('.scene-intro')).toBeVisible();
    await settle(page);
    await page.screenshot({ path: '.shots/01-desktop-conversation.png' });
    await page.evaluate(() => {
      const scroller = document.querySelector('.chat-scroll') as HTMLElement;
      scroller.scrollTop = 0;
    });
    await page.waitForTimeout(150);
    await page.screenshot({ path: '.shots/02-desktop-intro.png' });

    await page.getByRole('button', { name: 'Direction artistique' }).click();
    await page.getByRole('tab', { name: 'Apparence' }).click();
    await page.locator('.theme-card.papier').click();
    await page.waitForTimeout(300);
    await page.screenshot({ path: '.shots/03-desktop-papier.png' });

    await page.locator('.chat-head-actions').getByRole('button', { name: 'Exporter la scène' }).click();
    await expect(page.getByRole('dialog', { name: /Exporter la scène/ })).toBeVisible();
    await page.waitForTimeout(180);
    await page.screenshot({ path: '.shots/04-export-modal.png' });
    await page.getByRole('button', { name: 'Fermer l’export' }).click();

    const tablet = await browser.newContext({
      viewport: { width: 1024, height: 768 },
      deviceScaleFactor: 1,
      reducedMotion: 'reduce',
    });
    const tabletPage = await tablet.newPage();
    await seed(tabletPage);
    await tabletPage.goto('/');
    await settle(tabletPage);
    await tabletPage.screenshot({ path: '.shots/05-tablette-1024.png' });

    const mobile = await browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 1,
      reducedMotion: 'reduce',
    });
    const mobilePage = await mobile.newPage();
    await seed(mobilePage);
    await mobilePage.goto('/');
    await expect(mobilePage.locator('.scene-intro')).toBeVisible();
    await settle(mobilePage);
    await mobilePage.screenshot({ path: '.shots/06-mobile-conversation.png' });
    await mobilePage.evaluate(() => {
      const scroller = document.querySelector('.chat-scroll') as HTMLElement;
      scroller.scrollTop = 0;
    });
    await mobilePage.waitForTimeout(150);
    await mobilePage.screenshot({ path: '.shots/07-mobile-intro.png' });

    await mobilePage.getByRole('button', { name: 'Ouvrir les conversations' }).click();
    await mobilePage.waitForTimeout(380);
    await mobilePage.screenshot({ path: '.shots/08-mobile-conversations.png' });
    await mobilePage.locator('.mobile-scrim').click({ position: { x: 382, y: 12 } });

    await mobilePage.getByRole('button', { name: 'Direction artistique' }).click();
    await mobilePage.waitForTimeout(380);
    await mobilePage.screenshot({ path: '.shots/09-mobile-inspector.png' });

    await desktop.close();
    await tablet.close();
    await mobile.close();
  });
});
