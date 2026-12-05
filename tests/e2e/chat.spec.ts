import { expect, test } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const disableAutoReply = async (page: import('@playwright/test').Page) => {
  await page.addInitScript(() => {
    window.localStorage.setItem(
      'scenechat-studio:v3.1.0',
      JSON.stringify({ prefs: { autoReply: false, showInspector: false } }),
    );
  });
};

test.describe('conversation premium', () => {
  test('affiche tous les types de messages et ne produit aucune erreur', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });

    await disableAutoReply(page);
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Le Dernier Métro', level: 1 })).toBeVisible();
    await expect(page.locator('.message')).toHaveCount(11);

    await expect(page.getByRole('img', { name: 'Rame vide, lumière chaude au bout du quai' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Lire la vidéo' })).toBeVisible();
    await expect(page.getByRole('button', { name: /Écouter Note vocale de 0:14/ })).toBeVisible();
    await expect(page.getByText('storyboard_quai_v4.pdf')).toBeVisible();
    await expect(page.getByText('Dossier de production — Les heures creuses')).toBeVisible();
    await expect(page.getByText(/Garder le plan large/)).toBeVisible();
    await expect(page.getByText(/SIMULATION FICTIVE — les conversations ne sont jamais transmises/)).toBeVisible();
    await expect(page.getByTestId('simulation-badge').first()).toBeVisible();

    const metrics = await page.evaluate(() => {
      const scroller = document.querySelector('.chat-scroll') as HTMLElement;
      return {
        documentOverflow: document.documentElement.scrollWidth - window.innerWidth,
        stageOverflow: scroller.scrollWidth - scroller.clientWidth,
      };
    });
    expect(metrics.documentOverflow).toBeLessThanOrEqual(1);
    expect(metrics.stageOverflow).toBeLessThanOrEqual(1);
    expect(errors).toEqual([]);
  });

  test('réagit, répond et suit les accusés de livraison', async ({ page }) => {
    await disableAutoReply(page);
    await page.goto('/');
    const mobile = (page.viewportSize()?.width ?? 1440) < 700;

    const first = page.getByTestId('message-m1');
    if (mobile) {
      await first.locator('.bubble').dblclick();
      await expect(first.getByRole('button', { name: '❤️' })).toHaveAttribute('aria-pressed', 'true');
    } else {
      await first.hover();
      await first.getByRole('button', { name: 'Réagir au message' }).click();
      await page.getByRole('menuitem', { name: 'Réagir 🔥' }).click();
      await expect(first.getByRole('button', { name: '🔥' })).toHaveAttribute('aria-pressed', 'true');
    }

    const source = page.getByTestId('message-m3');
    if (!mobile) await source.hover();
    await source.getByRole('button', { name: 'Répondre au message' }).click();
    await expect(page.locator('.reply-banner')).toContainText('Réponse à Camille');

    const composer = page.getByLabel('Écrire un message');
    await composer.fill('Bien reçu, on garde le silence.');
    await composer.press('Enter');

    const answer = page.locator('article.message').filter({ hasText: 'Bien reçu, on garde le silence.' });
    await expect(answer).toHaveCount(1);
    await expect(answer.locator('.reply-quote')).toContainText('Je le garde. On coupe juste après');
    await expect(answer.locator('.status')).toHaveAttribute('title', 'Envoyé');
    await expect(answer.locator('.status')).toHaveAttribute('title', 'Lu', { timeout: 5_000 });
    await expect(composer).toHaveValue('');
  });

  test('compose une note de production et une note vocale fictive', async ({ page }) => {
    await disableAutoReply(page);
    await page.goto('/');

    const composer = page.getByLabel('Écrire un message');
    await page.getByRole('button', { name: 'Choisir un emoji' }).click();
    await page.getByRole('button', { name: 'Insérer 🎬' }).click();
    await expect(composer).toHaveValue('🎬');

    await page.getByRole('button', { name: 'Insérer une note de production' }).click();
    await composer.fill('Plan de coupe sur la valise.');
    await composer.press('Enter');
    const note = page.locator('article.message').filter({ hasText: 'Plan de coupe sur la valise.' });
    await expect(note.locator('.note-block')).toBeVisible();
    await expect(note.getByText('NOTE', { exact: true })).toBeVisible();

    await page.getByRole('button', { name: 'Enregistrer une note vocale fictive' }).click();
    await expect(page.locator('.recording-bar')).toBeVisible();
    await page.getByRole('button', { name: 'Terminer' }).click();
    await expect(page.locator('.pending-attachment')).toContainText('Note vocale');
    await page.getByRole('button', { name: 'Envoyer le message' }).click();
    const voice = page.locator('article.message').filter({ has: page.locator('.voice-player') }).last();
    await expect(voice).toBeVisible();
    await expect(voice.getByRole('button', { name: /Écouter Note vocale de 0:\d\d/ })).toBeVisible();
  });

  test('exporte un PNG et un HTML avec le filigrane verrouillé', async ({ page }) => {
    test.setTimeout(90_000);
    await disableAutoReply(page);
    await page.goto('/');
    fs.mkdirSync('.shots/exports', { recursive: true });

    await page.locator('.chat-head-actions').getByRole('button', { name: 'Exporter la scène' }).click();
    await expect(page.getByRole('dialog', { name: /Exporter la scène/ })).toBeVisible();
    await expect(page.getByText('Filigrane verrouillé.')).toBeVisible();

    const pngPromise = page.waitForEvent('download', { timeout: 30_000 });
    await page.getByRole('button', { name: 'Exporter en PNG' }).click();
    const png = await pngPromise;
    const pngName = png.suggestedFilename();
    expect(pngName).toMatch(/_simulation-fictive\.png$/);
    const pngPath = path.join('.shots/exports', pngName);
    await png.saveAs(pngPath);
    expect(fs.statSync(pngPath).size).toBeGreaterThan(20_000);

    await page.getByRole('radio', { name: /Page HTML/ }).click();
    const htmlPromise = page.waitForEvent('download', { timeout: 30_000 });
    await page.getByRole('button', { name: 'Exporter en HTML' }).click();
    const htmlDownload = await htmlPromise;
    const htmlPath = path.join('.shots/exports', htmlDownload.suggestedFilename());
    await htmlDownload.saveAs(htmlPath);
    const html = fs.readFileSync(htmlPath, 'utf8');
    expect(html).toContain('SIMULATION FICTIVE — MAQUETTE NON OFFICIELLE');
    expect(html).toContain('class="watermark"');
    expect(html).toContain('@media print{.watermark{position:fixed}');
    expect(html).not.toContain('src="/media/');

    const exported = await page.context().newPage();
    await exported.setContent(html, { waitUntil: 'load' });
    await expect(exported.locator('.watermark')).toBeVisible();
    await expect(exported.locator('.watermark')).toContainText('SIMULATION FICTIVE — MAQUETTE NON OFFICIELLE');
    await expect(exported.locator('img').first()).toBeVisible();
    expect(await exported.locator('img').first().evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
    await exported.screenshot({ path: '.shots/export-html-standalone.png' });
    await exported.close();
  });

  test('ouvre une nouvelle scène avec un personnage fictif', async ({ page }) => {
    await disableAutoReply(page);
    await page.goto('/');
    if ((page.viewportSize()?.width ?? 1440) <= 980) {
      await page.getByRole('button', { name: 'Ouvrir les conversations' }).click();
      await page.waitForTimeout(350);
    }
    await page.locator('.sidebar .new-scene').click();
    await page.getByLabel('Titre de la scène').fill('Rappel de nuit');
    await page.getByLabel('Slug de scène').fill('Scène 04 · Parking');
    await page.getByLabel('Personnage fictif').fill('Lou');
    await page.getByRole('button', { name: 'Ouvrir la scène' }).click();

    await expect(page.getByRole('heading', { name: 'Rappel de nuit', level: 1 })).toBeVisible();
    await expect(
      page.locator('article.message').filter({ hasText: 'La scène est ouverte. On commence quand tu veux.' }),
    ).toBeVisible();
    await expect(page.getByText(/Avec Lou/)).toBeVisible();
    await expect(page.getByTestId('simulation-badge').first()).toBeVisible();
  });

  test('applique le thème Papier et un accent personnalisé', async ({ page }) => {
    await disableAutoReply(page);
    await page.goto('/');

    await page.getByRole('button', { name: 'Direction artistique' }).click();
    await page.getByRole('tab', { name: 'Apparence' }).click();
    await page.locator('.theme-card.papier').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'papier');
    await page.getByRole('radio', { name: 'Menthe studio' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-accent', 'menthe');
    await page.getByRole('button', { name: /Technique/ }).click();
    await expect(page.locator('html')).toHaveAttribute('data-font', 'technique');
  });
});
