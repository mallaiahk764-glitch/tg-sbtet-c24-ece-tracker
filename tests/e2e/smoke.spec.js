'use strict';

const { test, expect } = require('@playwright/test');

test.describe('Topic Studio E2E Smoke Suite', () => {
  test('loads simple SBTET-free Topic Studio cleanly with zero errors or CSP violations', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));
    await page.addInitScript(() => {
      window.__cspViolations = [];
      document.addEventListener('securitypolicyviolation', (e) => {
        window.__cspViolations.push(`${e.violatedDirective}: ${e.blockedURI}`);
      });
    });

    await page.goto('/');
    await expect(page).toHaveTitle(/^Topic Studio/i);
    await expect(page.locator('#mainContent')).toBeVisible();
    await expect(page.locator('a.skip-link')).toHaveAttribute('href', '#mainContent');
    await expect(page.locator('#pageTitle')).toHaveText('Topic Studio');
    await expect(page.locator('#btnTheme')).toBeVisible();

    // All legacy SBTET/tracker chrome stays hidden on the simple landing page
    for (const sel of [
      '.sidebar',
      '#t4CtxBar',
      '#t4GlobalBanner',
      '#aiFabBtn',
      '#aiDrawer',
      '#v13MobNav',
      '#bookLegacyWrap',
      '#xpTopbarPill',
      '#miniTimerPill',
      '#btnExportProgress',
      '#btnBackup',
      '#btnOpenTopicStudio',
      '#pageSub'
    ]) {
      await expect(page.locator(sel)).toBeHidden();
    }

    // Zero visible SBTET / C-24 / Telangana / Diploma / course-code chrome
    const visibleText = await page.evaluate(() => document.body.innerText);
    expect(visibleText).not.toMatch(/\b(TG SBTET|SBTET|C-24|Telangana|Diploma|Circulars|CGPA|EC-406|EC-106)\b/i);

    expect(errors).toEqual([]);
    expect(await page.evaluate(() => window.__cspViolations)).toEqual([]);
  });

  test('Ctrl+K focuses the clean Topic Studio search bar instead of opening legacy modals', async ({ page }) => {
    await page.goto('/');
    await page.keyboard.press('Control+k');
    await expect(page.locator('#tsHomeInput')).toBeFocused();
    await expect(page.locator('#v14SearchInput')).toBeHidden();
  });

  test('toggles light and dark themes', async ({ page }) => {
    await page.goto('/');
    const before = await page.locator('html').getAttribute('data-theme');
    await page.locator('#btnTheme').click();
    const after = await page.locator('html').getAttribute('data-theme');
    expect(after).not.toBe(before);
  });

  test('searches topics with step-by-step explainer, SVG, 3D, recommendations, patterns & silent feedback', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));
    await page.addInitScript(() => {
      window.__cspViolations = [];
      document.addEventListener('securitypolicyviolation', (e) => {
        window.__cspViolations.push(`${e.violatedDirective}: ${e.blockedURI}`);
      });
    });

    await page.goto('/');
    await expect(page.locator('#tsHomeWidget')).toBeVisible();
    await expect(page.locator('#bookLegacyWrap')).toBeHidden();
    await expect(page.locator('#tsIntelHost')).toContainText('Recommended For You');
    await expect(page.locator('#tsIntelHost')).toContainText('Your Search Patterns');
    await expect(page.locator('#tsIntelHost')).toContainText('Auto-Feedback & Future Update Queue');
    await expect(page.locator('#tsHomeWidget')).not.toContainText('Popular:');

    await page.locator('#tsHomeInput').fill('half wave rectifier');
    await page.locator('#tsHomeInput').press('Enter');
    await expect(page.locator('#tsInlineResults .ts-res-title')).toBeVisible();
    await expect(page.locator('#tsInlineResults')).toContainText('Complete Step-by-Step Explanation');
    await expect(page.locator('#tsInlineResults svg').first()).toBeVisible();
    await expect(page.locator('#tsInlineResults')).toContainText('3D Available');
    await expect(page.locator('#tsInlineResults')).not.toContainText('Open Full Unit in Book');
    await expect(page.locator('#tsInlineResults')).not.toContainText(/\b(TG SBTET|SBTET|C-24|SLO\s+\d)\b/i);

    await expect(page.locator('#tsInlineResults .ts-pulse')).toBeVisible();
    await page.locator('#tsInlineResults .ts-pulse-btn').first().click();
    await expect(page.locator('#tsInlineResults')).toContainText('future recommendations will prioritize');

    await page.locator('#tsHomeInput').fill('CMOS Fabrication');
    await page.locator('#tsHomeInput').press('Enter');
    await expect(page.locator('#tsInlineResults')).toContainText('Electronics');
    await expect(page.locator('#tsInlineResults')).not.toContainText('EC-406');
    await expect(page.locator('#tsInlineResults')).not.toContainText(/\b(TG SBTET|SBTET|C-24)\b/i);
    await expect(page.locator('#tsInlineResults')).toContainText('3D Available');
    await expect(page.locator('#tsIntelHost')).toContainText('Adapted from your');

    // Clicking the Topic Studio hero brand clears results back to the calm landing view
    await page.locator('.ts-simple-brand').click();
    await expect(page.locator('#tsInlineResults')).toBeEmpty();

    expect(errors).toEqual([]);
    expect(await page.evaluate(() => window.__cspViolations)).toEqual([]);
  });

  test('serves /api/news with valid bulletin JSON and removes /api/media', async ({ request }) => {
    const resp = await request.get('/api/news');
    expect(resp.status()).toBe(200);
    const data = await resp.json();
    expect(Array.isArray(data.items)).toBe(true);
    expect(data.items.length).toBeGreaterThan(0);

    const mediaResp = await request.get('/api/media?q=diode');
    expect(mediaResp.status()).toBe(404);
  });
});
