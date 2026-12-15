'use strict';

const { test, expect } = require('@playwright/test');

test.describe('TG SBTET Study Hub E2E Smoke Suite', () => {
  test('loads home dashboard cleanly with zero page errors or CSP violations', async ({ page }) => {
    const errors = [];
    const cspViolations = [];
    page.on('pageerror', (err) => errors.push(err.message));
    await page.addInitScript(() => {
      window.__cspViolations = [];
      document.addEventListener('securitypolicyviolation', (e) => {
        window.__cspViolations.push(`${e.violatedDirective}: ${e.blockedURI}`);
      });
    });

    await page.goto('/');
    await expect(page).toHaveTitle(/TG SBTET/i);
    await expect(page.locator('#mainContent')).toBeVisible();
    await expect(page.locator('a.skip-link')).toHaveAttribute('href', '#mainContent');
    expect(errors).toEqual([]);
    const v = await page.evaluate(() => window.__cspViolations);
    cspViolations.push(...v);
    expect(cspViolations).toEqual([]);
  });

  test('opens global search via Ctrl+K and returns matching topics', async ({ page }) => {
    await page.goto('/');
    await page.keyboard.press('Control+k');
    const input = page.locator('#v14SearchInput');
    await expect(input).toBeVisible();
    await input.fill('resistor');
    await expect(page.locator('#v14SearchResults')).not.toBeEmpty();
    await page.keyboard.press('Escape');
  });

  test('switches between primary tabs without runtime errors or CSP violations', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));
    await page.addInitScript(() => {
      window.__cspViolations = [];
      document.addEventListener('securitypolicyviolation', (e) => {
        window.__cspViolations.push(`${e.violatedDirective}: ${e.blockedURI}`);
      });
    });

    await page.goto('/');
    await page.locator('.nav-btn[data-tab="book"]').click();
    await expect(page.locator('#tab-book')).toBeVisible();

    await page.locator('.nav-btn[data-tab="media"]').click();
    await expect(page.locator('#mainContent #tab-media')).toBeVisible();

    await page.locator('.nav-btn[data-tab="papers"]').click();
    await expect(page.locator('#tab-papers')).toBeVisible();
    expect(errors).toEqual([]);
    expect(await page.evaluate(() => window.__cspViolations)).toEqual([]);
  });

  test('toggles light and dark themes', async ({ page }) => {
    await page.goto('/');
    const before = await page.locator('html').getAttribute('data-theme');
    await page.locator('#btnTheme').click();
    const after = await page.locator('html').getAttribute('data-theme');
    expect(after).not.toBe(before);
  });

  test('loads ME, AI, and provisional CH branch units without crashes or Custom Added Unit', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/');
    await page.locator('.nav-btn[data-tab="book"]').click();
    await expect(page.locator('#tab-book')).toBeVisible();

    await page.evaluate(async () => {
      window.v13SetBranch('ME');
      await window.__loadV19Branch('ME');
      window.selectBookUnit('me302', 0);
    });
    await expect(page.locator('#bookReaderPane .book-section').first()).toBeVisible();
    await expect(page.locator('#bookReaderPane')).not.toContainText('Custom Added Unit');

    const aiStats = await page.evaluate(async () => {
      await window.__loadV19Branch('AI');
      const cs = window.t4GetBranchCourses('AI', 0);
      const bd = window.__v13BookData();
      return {
        total: cs.length,
        missing: cs.filter((c) => !bd[c.id] || Object.keys(bd[c.id]).length === 0).length
      };
    });
    expect(aiStats).toEqual({ total: 30, missing: 0 });

    await page.evaluate(() => {
      window.v13SetBranch('EC');
      window.selectBookUnit('sc102', 0);
    });
    await expect(page.locator('#bookReaderPane .v21-pane-3d')).toHaveCount(0);
    await expect(page.locator('#bookReaderPane')).not.toContainText('Circuit model unavailable');
    await expect(page.locator('#bookReaderPane .v8-shell').first()).toBeVisible();
    await expect(page.locator('#bookReaderPane .tb-companion-card')).toBeVisible();
    await expect(page.locator('#bookBranchBar')).toContainText('separate syllabus');

    await page.evaluate(() => {
      window.v13SetBranch('EC');
      window.selectBookUnit('ec406', 0);
    });
    await expect(page.locator('#bookReaderPane')).toContainText('Full Textbook (AI)');
    await expect(page.locator('#bookReaderPane')).toContainText('Table 1.6');
    await expect(page.locator('#bookReaderPane')).toContainText('Score 6/8+');
    await expect(page.locator('#bookReaderPane')).not.toContainText('Common-Emitter');

    await page.evaluate(() => {
      window.v13SetBranch('CH');
      window.selectBookUnit('ch302', 0);
    });
    await expect(page.locator('#bookReaderPane')).toContainText('Syllabus Topics');
    await expect(page.locator('#bookReaderPane')).not.toContainText('Custom Added Unit');

    expect(errors).toEqual([]);
  });

  test('Universal Topic Studio searches across branches and shows step-by-step explainer, SVG & 3D', async ({ page }) => {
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
    await expect(page.locator('#tsInlineResults .ts-pulse')).toBeVisible();
    await page.locator('#tsInlineResults .ts-pulse-btn').first().click();
    await expect(page.locator('#tsInlineResults')).toContainText('future recommendations will prioritize');

    await page.locator('#tsHomeInput').fill('CMOS Fabrication');
    await page.locator('#tsHomeInput').press('Enter');
    await expect(page.locator('#tsInlineResults')).toContainText('EC-406');
    await expect(page.locator('#tsInlineResults')).toContainText('3D Available');
    await expect(page.locator('#tsIntelHost')).toContainText('Adapted from your');

    expect(errors).toEqual([]);
    expect(await page.evaluate(() => window.__cspViolations)).toEqual([]);
  });

  test('serves /api/news with valid bulletin JSON', async ({ request }) => {
    const resp = await request.get('/api/news');
    expect(resp.status()).toBe(200);
    const data = await resp.json();
    expect(Array.isArray(data.items)).toBe(true);
    expect(data.items.length).toBeGreaterThan(0);
  });
});
