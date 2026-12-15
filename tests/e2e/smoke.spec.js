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

  test('serves /api/news with valid bulletin JSON', async ({ request }) => {
    const resp = await request.get('/api/news');
    expect(resp.status()).toBe(200);
    const data = await resp.json();
    expect(Array.isArray(data.items)).toBe(true);
    expect(data.items.length).toBeGreaterThan(0);
  });
});
