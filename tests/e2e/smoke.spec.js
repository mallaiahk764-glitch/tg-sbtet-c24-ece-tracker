'use strict';

const { test, expect } = require('@playwright/test');

test.describe('Topic Studio Hard E2E & Protection Suite', () => {
  test('serves full security headers and blocks malformed, dotfile, traversal, and removed routes', async ({ request }) => {
    const home = await request.get('/');
    expect(home.status()).toBe(200);
    const h = home.headers();
    expect(h['x-content-type-options']).toBe('nosniff');
    expect(h['referrer-policy']).toBe('strict-origin-when-cross-origin');
    expect(h['x-frame-options']).toBe('SAMEORIGIN');
    expect(h['cross-origin-opener-policy']).toBe('same-origin');
    expect(h['cross-origin-resource-policy']).toBe('same-origin');
    expect(h['x-dns-prefetch-control']).toBe('off');
    expect(h['x-permitted-cross-domain-policies']).toBe('none');
    expect(h['permissions-policy']).toContain('camera=()');
    expect(h['content-security-policy']).toContain("frame-ancestors 'self'");
    expect(h['content-security-policy']).not.toContain('unsafe-eval');
    expect(h['content-security-policy']).not.toContain('wikimedia');

    const malformed = await request.get('/%E0%A4%A');
    expect(malformed.status()).toBe(400);

    const nullByte = await request.get('/index.html%00.png');
    expect(nullByte.status()).toBe(400);

    const dotEnv = await request.get('/.env');
    expect(dotEnv.status()).toBe(403);

    const traversal = await request.get('/..%2fpackage.json');
    expect([400, 403, 404]).toContain(traversal.status());

    const wrongMethod = await request.post('/index.html');
    expect(wrongMethod.status()).toBe(405);

    const mediaResp = await request.get('/api/media?q=diode');
    expect(mediaResp.status()).toBe(404);

    const newsResp = await request.get('/api/news');
    expect(newsResp.status()).toBe(200);
    const newsJson = await newsResp.json();
    expect(Array.isArray(newsJson.items)).toBe(true);
    expect(newsJson.items.length).toBeGreaterThan(0);
    expect(newsResp.headers()['x-content-type-options']).toBe('nosniff');

    const fbGet = await request.get('/api/feedback');
    expect(fbGet.status()).toBe(403);
    const fbPost = await request.post('/api/feedback', {
      data: { type: 'missing_topic', query: 'e2e test topic', hits: 0, tag: '', rating: 0 }
    });
    expect(fbPost.status()).toBe(202);

    const healthResp = await request.get('/api/health');
    expect(healthResp.status()).toBe(200);
    const healthJson = await healthResp.json();
    expect(healthJson.status).toBe('ok');

    const favResp = await request.get('/favicon.ico');
    expect(favResp.status()).toBe(200);

    const nfResp = await request.get('/does-not-exist-check');
    expect(nfResp.status()).toBe(404);
    expect(await nfResp.text()).toContain('Topic Studio');
  });

  test('loads simple SBTET-free Topic Studio with all legacy chrome hidden', async ({ page }) => {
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

    const visibleText = await page.evaluate(() => document.body.innerText);
    expect(visibleText).not.toMatch(/\b(TG SBTET|SBTET|C-24|Telangana|Diploma|Circulars|CGPA|EC-406|EC-106)\b/i);

    const crawlerText = await page.evaluate(() => document.getElementById('bookLegacyWrap').textContent);
    expect(crawlerText).not.toMatch(/\b(EC-501|TG SBTET|C-24|Management Practices)\b/i);

    await page.keyboard.press('Control+k');
    await expect(page.locator('#tsHomeInput')).toBeFocused();
    await expect(page.locator('#v14SearchInput')).toBeHidden();

    expect(errors).toEqual([]);
    expect(await page.evaluate(() => window.__cspViolations)).toEqual([]);
  });

  test('clicks every button, verifies download/reset, and survives XSS + 10k paste + rapid search stress test', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));
    await page.addInitScript(() => {
      window.__cspViolations = [];
      window.__xss = false;
      document.addEventListener('securitypolicyviolation', (e) => {
        window.__cspViolations.push(`${e.violatedDirective}: ${e.blockedURI}`);
      });
    });

    await page.goto('/');
    await expect(page.locator('#tsHomeWidget')).toBeVisible();
    await expect(page.locator('#tsIntelHost')).toContainText('Recommended For You');
    await expect(page.locator('#tsIntelHost')).not.toContainText('Your Search Patterns');
    await expect(page.locator('#tsIntelHost')).not.toContainText('Auto-Feedback & Future Update Queue');
    await expect(page.locator('#tsTelemetryOptIn')).toHaveCount(0);
    await expect(page.locator('#tsHomeWidget')).not.toContainText('Popular:');

    // 1. Theme toggle round-trip
    const themeBefore = await page.locator('html').getAttribute('data-theme');
    await page.locator('#btnTheme').click();
    expect(await page.locator('html').getAttribute('data-theme')).not.toBe(themeBefore);
    await page.locator('#btnTheme').click();
    expect(await page.locator('html').getAttribute('data-theme')).toBe(themeBefore);

    // 2. Empty search button click stays safe
    await page.getByRole('button', { name: 'Search →' }).click();
    await expect(page.locator('#tsInlineResults')).toBeEmpty();

    // 3. Click first starter recommendation card
    await page.locator('.ts-rec-card').first().click();
    await expect(page.locator('#tsInlineResults .ts-res-title')).toBeVisible();

    // 4. Search button click with half wave rectifier -> check SVG, 3D, no SBTET text
    await page.locator('#tsHomeInput').fill('half wave rectifier');
    await page.getByRole('button', { name: 'Search →' }).click();
    await expect(page.locator('#tsInlineResults')).toContainText('Complete Step-by-Step Explanation');
    await expect(page.locator('#tsInlineResults svg').first()).toBeVisible();
    await expect(page.locator('#tsInlineResults')).toContainText('3D Available');
    await expect(page.locator('#tsInlineResults')).not.toContainText('Open Full Unit in Book');
    await expect(page.locator('#tsInlineResults')).not.toContainText(/\b(TG SBTET|SBTET|C-24|SLO\s+\d)\b/i);

    // 5. Click topic switcher pill, related topic card, and QA accordion
    const pills = page.locator('#tsInlineResults .ts-pill-row .ts-pill');
    if ((await pills.count()) > 1) {
      await pills.nth(1).click();
      await expect(page.locator('#tsInlineResults .ts-res-title')).toBeVisible();
    }
    const qas = page.locator('#tsInlineResults details.ts-qa summary');
    if ((await qas.count()) > 0) {
      await qas.first().click();
      await qas.first().click();
    }

    // 6. Click feedback pulse "Needs more" + all 4 reason tags
    await page.getByRole('button', { name: '👎 Needs more' }).click();
    for (const tag of ['Needs 3D', 'More detail', 'Needs circuit', 'Wrong match']) {
      await page.getByRole('button', { name: tag }).click();
      await expect(page.locator('#tsInlineResults .ts-chip.active')).toHaveText(tag);
    }

    // 7. Search CMOS Fabrication -> verify clean label + "Helpful" pulse
    await page.locator('#tsHomeInput').fill('CMOS Fabrication');
    await page.locator('#tsHomeInput').press('Enter');
    await expect(page.locator('#tsInlineResults')).toContainText('Electronics');
    await expect(page.locator('#tsInlineResults')).not.toContainText('EC-406');
    await expect(page.locator('#tsInlineResults')).toContainText('3D Available');
    await page.getByRole('button', { name: '👍 Helpful' }).click();
    await expect(page.locator('#tsInlineResults')).toContainText('future recommendations will prioritize');
    await expect(page.locator('#tsIntelHost')).toContainText('Adapted from your');

    // 8. Click learning objective row if present
    const sloRows = page.locator('#tsInlineResults .ts-slo-row');
    if ((await sloRows.count()) > 0) {
      await sloRows.first().click();
      await expect(page.locator('#tsInlineResults')).toBeVisible();
    }

    // 9. Click Clear button and brand button
    await page.locator('#tsHomeInput').fill('Transformer');
    await page.locator('#tsHomeInput').press('Enter');
    await expect(page.locator('#tsInlineResults .ts-res-title')).toBeVisible();
    await page.getByRole('button', { name: '✕ Clear' }).click();
    await expect(page.locator('#tsInlineResults')).toBeEmpty();
    await page.locator('.ts-rec-card').first().click();
    await expect(page.locator('#tsInlineResults .ts-res-title')).toBeVisible();
    await page.locator('.ts-simple-brand').click();
    await expect(page.locator('#tsInlineResults')).toBeEmpty();

    // 10. XSS + 10k paste + rapid multi-query stress test
    await page.locator('#tsHomeInput').fill('<img src=x onerror="window.__xss=true">');
    await page.locator('#tsHomeInput').press('Enter');
    expect(await page.evaluate(() => window.__xss)).toBe(false);

    await page.locator('#tsHomeInput').fill('X'.repeat(10000));
    expect((await page.locator('#tsHomeInput').inputValue()).length).toBeLessThanOrEqual(200);

    for (const q of ['PN Junction Diode', 'Optical Fiber', '8051 Microcontroller', 'Mohr Circle', 'Carnot Cycle', 'Neural Network', 'K-Map', 'AVL Tree']) {
      await page.locator('#tsHomeInput').fill(q);
      await page.locator('#tsHomeInput').press('Enter');
      await expect(page.locator('#tsInlineResults')).not.toBeEmpty();
    }

    // 11. Open separate /insights.html page: verify Search Patterns, Auto-Feedback Queue, Export JSON, opt-in toggle & Reset Local Data
    await page.goto('/insights.html');
    await expect(page.locator('#tsInsightsHost')).toContainText('Your Search Patterns');
    await expect(page.locator('#tsInsightsHost')).toContainText('Auto-Feedback & Future Update Queue');
    await expect(page.locator('#tsTelemetryOptIn')).not.toBeChecked();
    await page.locator('#tsTelemetryOptIn').check();
    await expect(page.locator('#tsTelemetryOptIn')).toBeChecked();
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: /Export Update Log/i }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/^topic-studio-feedback-\d{4}-\d{2}-\d{2}\.json$/);
    await page.getByRole('button', { name: /Reset Local Data/i }).click();
    await expect(page.locator('#tsInsightsHost .ts-stat-strip')).toContainText('0');

    expect(errors).toEqual([]);
    expect(await page.evaluate(() => window.__cspViolations)).toEqual([]);
  });

  test('Pro enhancements: fuzzy typeahead, vs compare, calculators, live SVG waveforms, depth levels, bookmarks & deep links', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));
    await page.addInitScript(() => {
      window.__cspViolations = [];
      document.addEventListener('securitypolicyviolation', (e) => {
        window.__cspViolations.push(`${e.violatedDirective}: ${e.blockedURI}`);
      });
    });

    // Deep link ?q=&level= loads topic & depth level automatically
    await page.goto('/?q=Half-Wave+Rectifier&level=deep');
    await expect(page.locator('#tsInlineResults .ts-result-shell')).toHaveClass(/ts-lvl-deep/);
    await expect(page.locator('#tsInlineResults .ts-calc')).toBeVisible();
    await expect(page.locator('#tsInlineResults .ts-wave-lab svg')).toBeVisible();

    // Switch live waveform mode & explanation depth
    await page.locator('#tswMode').selectOption('full');
    await expect(page.locator('#tsWaveSvgHost')).toContainText('Full-Wave');
    await page.locator('.ts-lvl-btn[data-lvl="simple"]').click();
    await expect(page.locator('#tsInlineResults .ts-result-shell')).toHaveClass(/ts-lvl-simple/);

    // Bookmark toggle & Share button
    await page.locator('#tsBookmarkBtn').click();
    await expect(page.locator('#tsBookmarkBtn')).toHaveText('★ Saved');
    await expect(page.locator('#tsProStrip')).toContainText('Saved Topics:');
    await page.getByRole('button', { name: /Share/i }).click();

    // Telemetry opt-in checkbox is hidden from the main user view (lives on /insights.html)
    await expect(page.locator('#tsTelemetryOptIn')).toHaveCount(0);

    // Fuzzy typo typeahead suggests Rectifier for "rectifer"
    await page.locator('#tsHomeInput').fill('rectifer');
    await expect(page.locator('#tsSuggestBox')).toBeVisible();
    await expect(page.locator('#tsSuggestBox')).toContainText(/Rectifier/i);
    await page.locator('#tsSuggestBox .ts-sugg-item').first().click();
    await expect(page.locator('#tsInlineResults .ts-res-title')).toBeVisible();

    // Comparison mode (X vs Y)
    await page.locator('#tsHomeInput').fill('BJT vs MOSFET');
    await page.locator('#tsHomeInput').press('Enter');
    await expect(page.locator('#tsInlineResults .ts-compare-card')).toBeVisible();
    await expect(page.locator('#tsInlineResults .ts-compare-table')).toContainText(/Side-by-Side|MOSFET|BJT/i);

    // Topic of the day chip exists and is clickable
    await expect(page.locator('#tsTotd')).toBeVisible();

    // Extras: Flashcards flip + Quick Quiz score
    await page.locator('#tsExtrasBar').getByRole('button', { name: /Flashcards/i }).click();
    await expect(page.locator('#tsExModal.open .ts-flashcard')).toBeVisible();
    await page.locator('#tsExModal .ts-flashcard').click();
    await expect(page.locator('#tsExModal .ts-fc-ans')).toBeVisible();
    await page.locator('#tsExModal').getByRole('button', { name: /Quick Quiz/i }).click();
    await page.locator('#tsExModal .ts-quiz-opt').first().click();
    await expect(page.locator('#tsExModal .ts-quiz-exp')).toBeVisible();
    await page.locator('#tsExModal').getByRole('button', { name: /Close/i }).click();

    // Extras: Multi-language UI switch (EN -> తెలుగు -> हिन्दी -> EN)
    await page.locator('.ts-lang-btn[data-lang="te"]').click();
    await expect(page.locator('#tsHomeWidget .ts-hero-sub')).toContainText('కాలిక్యులేటర్లు');
    await page.locator('.ts-lang-btn[data-lang="hi"]').click();
    await expect(page.locator('#tsHomeWidget .ts-hero-sub')).toContainText('कैलकुलेटर');
    await page.locator('.ts-lang-btn[data-lang="en"]').click();
    await expect(page.locator('#tsHomeWidget .ts-hero-sub')).toContainText('step-by-step explanations');

    // Extras: Sync modal + Footer Shortcuts, Privacy, About & Live Status
    await page.locator('#tsExtrasBar').getByRole('button', { name: /Sync/i }).click();
    await expect(page.locator('#tsSyncCode')).toBeVisible();
    await page.locator('#tsExModal').getByRole('button', { name: /Close/i }).click();
    await page.locator('#tsFooter').getByRole('button', { name: /Shortcuts/i }).click();
    await expect(page.locator('#tsExModalBody')).toContainText('Ctrl+K');
    await page.locator('#tsExModal').getByRole('button', { name: /Close/i }).click();
    await page.locator('#tsFooter').getByRole('button', { name: /Privacy/i }).click();
    await expect(page.locator('#tsExModalBody')).toContainText('OFF by default');
    await page.locator('#tsExModal').getByRole('button', { name: /Close/i }).click();
    await page.locator('#tsFooter').getByRole('button', { name: /About/i }).click();
    await expect(page.locator('#tsHealthBox')).toContainText(/Status:\s*ok/i);
    await page.locator('#tsExModal').getByRole('button', { name: /Close/i }).click();

    expect(errors).toEqual([]);
    expect(await page.evaluate(() => window.__cspViolations)).toEqual([]);
  });
});
