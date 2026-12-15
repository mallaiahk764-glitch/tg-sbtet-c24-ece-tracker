'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const newsHandler = require('../api/news');

function createMockRes() {
  const headers = {};
  return {
    statusCode: 200,
    body: undefined,
    headers,
    setHeader(k, v) { headers[String(k).toLowerCase()] = v; },
    getHeader(k) { return headers[String(k).toLowerCase()]; },
    status(code) { this.statusCode = code; return this; },
    json(payload) { this.body = payload; return this; },
    end() { return this; }
  };
}

test('getIstDateISO converts late UTC time to next IST date', () => {
  // 2026-12-15T20:00:00Z is 2026-12-16 01:30 IST
  const d = new Date('2026-12-15T20:00:00.000Z');
  assert.equal(newsHandler._internal.getIstDateISO(d), '2026-12-16');
});

test('extractLiveNotices decodes entities, handles nested tags, resolves href, and blocks unsafe URLs', () => {
  const html = `
    <nav><a href="/results">Results</a></nav>
    <a href="/notices/c24-fee.pdf"><span>C-24 Semester Exam Fee &amp; Timetable Notification</span></a>
    <a href="javascript:alert(1)">Important Admission Circular &amp; Schedule Notice</a>
    <a href="/notices/c24-fee.pdf">C-24 Semester Exam Fee &amp; Timetable Notification</a>
  `;
  const notices = newsHandler._internal.extractLiveNotices(html, 4);
  assert.equal(notices.length, 2);
  assert.equal(notices[0].title, 'C-24 Semester Exam Fee & Timetable Notification');
  assert.equal(notices[0].link, 'https://sbtet.telangana.gov.in/notices/c24-fee.pdf');
  assert.equal(notices[1].link, 'https://sbtet.telangana.gov.in');
});

test('live response caches for 6h and fallback caches for 30m', async () => {
  const origFetch = global.fetch;

  // Live
  global.fetch = async () => ({
    ok: true,
    text: async () => '<a href="/pdf/notice1.pdf">SBTET Diploma Semester Examination Timetable 2026</a>'
  });
  try {
    const resLive = createMockRes();
    await newsHandler({ method: 'GET', headers: {} }, resLive);
    assert.equal(resLive.statusCode, 200);
    assert.equal(resLive.body.live, true);
    assert.match(resLive.getHeader('cache-control'), /s-maxage=21600/);
    assert.equal(resLive.body.items[0].tag, 'Live notice');
    assert.equal(resLive.body.items[0].link, 'https://sbtet.telangana.gov.in/pdf/notice1.pdf');
  } finally {
    global.fetch = origFetch;
  }

  // Fallback on upstream failure
  global.fetch = async () => { throw new Error('network down'); };
  try {
    const resFb = createMockRes();
    await newsHandler({ method: 'GET', headers: {} }, resFb);
    assert.equal(resFb.statusCode, 200);
    assert.equal(resFb.body.live, false);
    assert.match(resFb.getHeader('cache-control'), /s-maxage=1800/);
    assert.equal(resFb.body.items.length, newsHandler._internal.CURRICULUM_BULLETIN.length);
  } finally {
    global.fetch = origFetch;
  }
});

test('non-GET returns 405', async () => {
  const res = createMockRes();
  await newsHandler({ method: 'POST', headers: {} }, res);
  assert.equal(res.statusCode, 405);
});
