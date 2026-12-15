'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const mediaHandler = require('../api/media');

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

test('license filter blocks NC/ND variants and allows open licenses', () => {
  const { isAllowedLicense } = mediaHandler._internal;

  // Must accept
  assert.equal(isAllowedLicense('CC0'), true);
  assert.equal(isAllowedLicense('CC BY 4.0'), true);
  assert.equal(isAllowedLicense('CC-BY-SA 3.0'), true);
  assert.equal(isAllowedLicense('Public domain'), true);
  assert.equal(isAllowedLicense('GFDL'), true);

  // Must reject (previously bypassed by nc-|nd- regex)
  assert.equal(isAllowedLicense('CC BY-NC 4.0'), false);
  assert.equal(isAllowedLicense('CC BY-ND 4.0'), false);
  assert.equal(isAllowedLicense('CC BY-NC'), false);
  assert.equal(isAllowedLicense('CC BY-ND'), false);
  assert.equal(isAllowedLicense('CC BY NC SA 4.0'), false);
  assert.equal(isAllowedLicense('Creative Commons', 'Non-Commercial only'), false);
  assert.equal(isAllowedLicense('Creative Commons', 'NoDerivs 3.0'), false);
  assert.equal(isAllowedLicense('All rights reserved'), false);
  assert.equal(isAllowedLicense(''), false);
});

test('error responses use no-store Cache-Control, never CDN s-maxage', async () => {
  mediaHandler._internal.resetRateLimits();

  const resMethod = createMockRes();
  await mediaHandler({ method: 'POST', headers: {} }, resMethod);
  assert.equal(resMethod.statusCode, 405);
  assert.equal(resMethod.getHeader('cache-control'), 'no-store');

  const resMissing = createMockRes();
  await mediaHandler({ method: 'GET', headers: { 'x-real-ip': '10.1.0.1' }, query: {} }, resMissing);
  assert.equal(resMissing.statusCode, 400);
  assert.equal(resMissing.getHeader('cache-control'), 'no-store');
});

test('returns only open-licensed https candidates and sets CDN cache on 200', async () => {
  mediaHandler._internal.resetRateLimits();
  const origFetch = global.fetch;
  global.fetch = async () => ({
    ok: true,
    json: async () => ({
      query: {
        pages: {
          1: {
            index: 1,
            title: 'File:Resistor_circuit.jpg',
            imageinfo: [{
              url: 'https://upload.wikimedia.org/a.jpg',
              thumburl: 'https://upload.wikimedia.org/thumb_a.jpg',
              mime: 'image/jpeg',
              width: 640,
              height: 480,
              extmetadata: { LicenseShortName: { value: 'CC BY-SA 4.0' }, Artist: { value: '<b>Alice</b>' } }
            }]
          },
          2: {
            index: 2,
            title: 'File:Restricted_resistor.jpg',
            imageinfo: [{
              url: 'https://upload.wikimedia.org/b.jpg',
              mime: 'image/jpeg',
              width: 640,
              height: 480,
              extmetadata: { LicenseShortName: { value: 'CC BY-NC 4.0' } }
            }]
          },
          3: {
            index: 3,
            title: 'File:Insecure_resistor.jpg',
            imageinfo: [{
              url: 'http://upload.wikimedia.org/c.jpg',
              mime: 'image/jpeg',
              width: 640,
              height: 480,
              extmetadata: { LicenseShortName: { value: 'CC0' } }
            }]
          }
        }
      }
    })
  });

  try {
    const res = createMockRes();
    await mediaHandler({ method: 'GET', headers: { 'x-real-ip': '10.1.0.2' }, query: { q: 'resistor' } }, res);
    assert.equal(res.statusCode, 200);
    assert.match(res.getHeader('cache-control'), /s-maxage=3600/);
    assert.equal(res.body.count, 1);
    assert.equal(res.body.candidates[0].title, 'Resistor circuit');
    assert.equal(res.body.candidates[0].author, 'Alice');
    assert.equal(res.body.candidates[0].verification_status, 'PENDING REVIEW');
  } finally {
    global.fetch = origFetch;
  }
});

test('upstream error returns sanitized 502 with no-store', async () => {
  mediaHandler._internal.resetRateLimits();
  const origFetch = global.fetch;
  const origError = console.error;
  console.error = () => {};
  global.fetch = async () => { throw new Error('internal socket reset details'); };

  try {
    const res = createMockRes();
    await mediaHandler({ method: 'GET', headers: { 'x-real-ip': '10.1.0.3' }, query: { q: 'diode' } }, res);
    assert.equal(res.statusCode, 502);
    assert.equal(res.getHeader('cache-control'), 'no-store');
    assert.equal(res.body.error, 'Wikimedia Commons upstream error');
  } finally {
    global.fetch = origFetch;
    console.error = origError;
  }
});
