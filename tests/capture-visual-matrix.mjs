// Run after `npm run build` with `playwright-core` and Chrome available.
// Captures screenshots and verifies local world interactions in local-preview mode.
import { chromium } from 'playwright-core';
import { preview } from 'vite';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const origin = 'http://127.0.0.1:4187';
const outputDirectory = resolve('artifacts/visual-qa');
const viewports = [
  { name: 'mobile', width: 390, height: 844 },
  { name: 'desktop', width: 1440, height: 960 },
];
const additionalSceneWidths = [320, 375, 430, 768, 1024, 1920];
const rooms = ['Bedroom', 'Kitchen', 'Library', 'Fitness Studio', 'Study', 'Garden', 'Spiritual Sanctuary'];
const pages = [
  'Dashboard', 'Habits', 'Nourishment', 'Wellness', 'Fitness', 'Focus', 'Journal',
  'Planner', 'Library', 'Finance', 'Chapters', 'Sanctuary', 'Personal Life', 'Settings',
];

mkdirSync(outputDirectory, { recursive: true });
const server = await preview({ preview: { host: '127.0.0.1', port: 4187, strictPort: true } });
let browser;
try {
  browser = await chromium.launch({ channel: 'chrome' });
  for (const viewport of viewports) {
    const page = await browser.newPage({ viewport, serviceWorkers: 'block' });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.route('**/*', (route) =>
      new URL(route.request().url()).origin === origin ? route.continue() : route.abort(),
    );
    page.setDefaultTimeout(8000);
    await page.goto(origin);
    await page.getByRole('region', { name: 'My Little World' }).waitFor();
    const assertNoHorizontalOverflow = async (label) => {
      const dimensions = await page.evaluate(() => ({
        clientWidth: document.documentElement.clientWidth,
        scrollWidth: document.documentElement.scrollWidth,
      }));
      assert.equal(dimensions.scrollWidth, dimensions.clientWidth, `${viewport.name} ${label} has horizontal overflow`);
    };
    const capture = async (name) => {
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.waitForTimeout(700);
      await page.screenshot({ path: resolve(outputDirectory, name) });
    };

    for (const room of rooms) {
      await page.getByRole('navigation', { name: 'Explore the rooms in your world' })
        .getByText(room, { exact: true }).click();
      await capture(`${viewport.name}-room-${room.toLowerCase().replaceAll(' ', '-')}.png`);
      await assertNoHorizontalOverflow(`room ${room}`);
    }

    for (const label of pages) {
      if (viewport.width < 1024) {
        await page.getByRole('button', { name: 'Open menu' }).click();
        await page.getByRole('dialog', { name: 'Explore Dear, Life' })
          .getByRole('button', { name: label, exact: true }).click();
      } else {
        await page.getByRole('navigation', { name: 'Main navigation' })
          .getByRole('button', { name: label, exact: true }).click();
      }
      await capture(`${viewport.name}-page-${label.toLowerCase().replaceAll(' ', '-')}.png`);
      await assertNoHorizontalOverflow(`page ${label}`);
    }

    assert.deepEqual(errors, [], `${viewport.name} browser page errors`);
    await page.close();
  }

  for (const width of additionalSceneWidths) {
    const height = width >= 1920 ? 1200 : 844;
    const page = await browser.newPage({ viewport: { width, height }, serviceWorkers: 'block' });
    await page.route('**/*', (route) =>
      new URL(route.request().url()).origin === origin ? route.continue() : route.abort(),
    );
    page.setDefaultTimeout(8000);
    await page.goto(origin);
    await page.getByRole('region', { name: 'My Little World' }).waitFor();
    for (const room of rooms) {
      await page.getByRole('navigation', { name: 'Explore the rooms in your world' })
        .getByText(room, { exact: true }).click();
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.waitForTimeout(500);
      await page.screenshot({
        path: resolve(outputDirectory, `${width}px-room-${room.toLowerCase().replaceAll(' ', '-')}.png`),
      });
      const dimensions = await page.evaluate(() => ({
        clientWidth: document.documentElement.clientWidth,
        scrollWidth: document.documentElement.scrollWidth,
      }));
      assert.equal(dimensions.scrollWidth, dimensions.clientWidth, `${width}px room ${room} has horizontal overflow`);
    }
    await page.close();
  }

  const persistencePage = await browser.newPage({ viewport: viewports[1], serviceWorkers: 'block' });
  await persistencePage.route('**/*', (route) =>
    new URL(route.request().url()).origin === origin ? route.continue() : route.abort(),
  );
  persistencePage.setDefaultTimeout(8000);
  await persistencePage.goto(origin);
  await persistencePage.getByRole('region', { name: 'My Little World' }).waitFor();
  await persistencePage.getByText('Character & outfit', { exact: true }).click();
  await persistencePage.locator('#world-hair').selectOption('bun');
  await persistencePage.getByRole('button', { name: 'Walk right' }).click();
  await persistencePage.locator('#world-hair').selectOption('curls');
  await persistencePage.waitForFunction(() => {
    const character = document.querySelector('.world-character');
    return character?.getAttribute('style')?.includes('left: 55%') ||
      character?.getAttribute('style')?.includes('left: 56%');
  });
  await persistencePage.waitForTimeout(300);
  assert.match(await persistencePage.locator('.world-character-art').getAttribute('aria-label'), /curls hair/);
  await persistencePage.getByRole('button', { name: 'Walk up' }).click();
  await persistencePage.waitForFunction(() =>
    document.querySelector('.world-character')?.getAttribute('style')?.includes('top: 74%'),
  );
  await persistencePage.getByRole('button', { name: 'Arrange this room' }).click();
  await persistencePage.locator('#world-inventory').selectOption('plant');
  await persistencePage.getByRole('button', { name: 'Place in room' }).click();
  await persistencePage.getByRole('button', { name: 'Rotate selected furniture' }).click();
  assert.equal(await persistencePage.locator('.world-hotspot').count(), 4);
  const stageBox = await persistencePage.locator('.world-stage').boundingBox();
  const furnitureBox = await persistencePage.locator('.world-hotspot').last().boundingBox();
  assert.ok(stageBox && furnitureBox);
  await persistencePage.mouse.move(furnitureBox.x + furnitureBox.width / 2, furnitureBox.y + furnitureBox.height / 2);
  await persistencePage.mouse.down();
  await persistencePage.mouse.move(stageBox.x + stageBox.width * 0.6, stageBox.y + stageBox.height * 0.6, { steps: 4 });
  await persistencePage.mouse.up();
  assert.match(await persistencePage.locator('.world-hotspot').last().getAttribute('style'), /left: 60%/);
  await persistencePage.getByRole('button', { name: 'Finish arranging' }).click();
  await persistencePage.reload();
  await persistencePage.getByRole('region', { name: 'My Little World' }).waitFor();
  assert.match(await persistencePage.locator('.world-character-art').getAttribute('aria-label'), /curls hair/);
  assert.equal(await persistencePage.locator('.world-hotspot').count(), 4);
  assert.ok((await persistencePage.locator('.world-hotspot').evaluateAll((buttons) =>
    buttons.some((button) => button.getAttribute('style')?.includes('rotate(15deg)')),
  )));
  assert.match(await persistencePage.locator('.world-hotspot').last().getAttribute('style'), /left: 60%/);
  await persistencePage.close();

  const legacyPage = await browser.newPage({ viewport: viewports[1], serviceWorkers: 'block' });
  await legacyPage.addInitScript(() => {
    localStorage.setItem('dear-life-world-room', 'garden');
    localStorage.setItem('dear-life-world-avatar-v2', JSON.stringify({ hair: 'bun' }));
  });
  await legacyPage.route('**/*', (route) =>
    new URL(route.request().url()).origin === origin ? route.continue() : route.abort(),
  );
  await legacyPage.goto(origin);
  await legacyPage.getByRole('region', { name: 'My Little World' }).waitFor();
  await legacyPage.waitForFunction(() =>
    document.querySelector('.world-stage-caption strong')?.textContent === 'Garden',
  );
  assert.match(await legacyPage.locator('.world-character-art').getAttribute('aria-label'), /bun hair/);
  assert.equal(await legacyPage.evaluate(() => localStorage.getItem('dear-life-world-legacy-migrated-owner')), 'local-preview');
  await legacyPage.close();

  const isolatedPage = await browser.newPage({ viewport: viewports[1], serviceWorkers: 'block' });
  await isolatedPage.addInitScript(() => {
    localStorage.setItem('dear-life-world-room', 'garden');
    localStorage.setItem('dear-life-world-legacy-migrated-owner', 'another-account');
  });
  await isolatedPage.route('**/*', (route) =>
    new URL(route.request().url()).origin === origin ? route.continue() : route.abort(),
  );
  await isolatedPage.goto(origin);
  await isolatedPage.getByRole('region', { name: 'My Little World' }).waitFor();
  assert.equal(await isolatedPage.locator('.world-stage-caption strong').textContent(), 'Bedroom');
  assert.match(await isolatedPage.locator('.world-character-art').getAttribute('aria-label'), /waves hair/);
  await isolatedPage.close();

  const decorOnlyPage = await browser.newPage({ viewport: viewports[1], serviceWorkers: 'block' });
  await decorOnlyPage.addInitScript(() => {
    localStorage.setItem('dear-life-world-decor-v1', JSON.stringify({ bedroom: '#987654' }));
  });
  await decorOnlyPage.route('**/*', (route) =>
    new URL(route.request().url()).origin === origin ? route.continue() : route.abort(),
  );
  await decorOnlyPage.goto(origin);
  await decorOnlyPage.getByRole('region', { name: 'My Little World' }).waitFor();
  await decorOnlyPage.locator('.world-stage.has-wall-decor').waitFor();
  assert.equal(await decorOnlyPage.evaluate(() => localStorage.getItem('dear-life-world-legacy-migrated-owner')), 'local-preview');
  await decorOnlyPage.close();

  const offlinePage = await browser.newPage({ viewport: viewports[1] });
  offlinePage.setDefaultTimeout(10000);
  await offlinePage.route('**/*', (route) =>
    new URL(route.request().url()).origin === origin ? route.continue() : route.abort(),
  );
  await offlinePage.goto(origin);
  await offlinePage.getByRole('region', { name: 'My Little World' }).waitFor();
  await offlinePage.evaluate(() => navigator.serviceWorker.ready);
  await offlinePage.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  const manifest = await offlinePage.evaluate(async () => {
    const manifestUrl = document.querySelector('link[rel="manifest"]')?.getAttribute('href');
    if (!manifestUrl) throw new Error('Built PWA manifest link is missing');
    const response = await fetch(manifestUrl);
    if (!response.ok) throw new Error(`PWA manifest request failed: ${response.status}`);
    return response.json();
  });
  assert.equal(manifest.theme_color, '#B9A3E3');
  assert.equal(manifest.background_color, '#FFF8EF');
  await offlinePage.context().setOffline(true);
  await offlinePage.reload();
  await offlinePage.getByRole('region', { name: 'My Little World' }).waitFor();
  assert.ok(await offlinePage.evaluate(() => Boolean(navigator.serviceWorker.controller)));
  await offlinePage.context().setOffline(false);
  await offlinePage.close();

  console.log(`Captured ${viewports.length * (rooms.length + pages.length) + additionalSceneWidths.length * rooms.length} screenshots in ${outputDirectory}`);
} finally {
  await browser?.close();
  server.httpServer.close();
}
