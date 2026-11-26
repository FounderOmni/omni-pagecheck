const { test } = require('node:test');
const assert = require('node:assert/strict');
const D = require('../extension/domain-rating.js');
const C = require('../extension/core.js');
const clock = Date.parse('2026-11-11T00:00:00Z');
function setup(read) {
  const store = {},
    calls = [];
  let time = clock;
  const storage = {
    get: async (k) => ({ [k]: structuredClone(store[k]) }),
    set: async (v) => Object.assign(store, structuredClone(v)),
    remove: async (k) => delete store[k],
  };
  const api = D.create({
    core: C,
    storage,
    now: () => time,
    read: async (u, o) => {
      calls.push({ u, o });
      return read
        ? read(u, o)
        : Response.json({
            domain: JSON.parse(o.body).domain,
            domain_rating: 0,
            version: 'dr3',
            checked_at: new Date(time).toISOString(),
          });
    },
  });
  return { api, calls, store, advance: (ms) => (time += ms) };
}
test('DR is a real bounded numeric provider value; mismatched domains, strings and future dates are rejected', () => {
  const value = {
    domain: 'example.org',
    domain_rating: 42.5,
    version: 'dr3',
    checked_at: new Date(clock).toISOString(),
  };
  assert.equal(D.validate(value, 'example.org', clock).score, 42.5);
  for (const changes of [
    { domain: 'other.org' },
    { domain_rating: '42' },
    { domain_rating: -1 },
    { domain_rating: 101 },
    { domain_rating: null },
    { version: 'dr4' },
    { checked_at: new Date(clock + 120000).toISOString() },
  ])
    assert.throws(() => D.validate({ ...value, ...changes }, 'example.org', clock));
});
test('DR transmits only hostname to fixed adapter, coalesces and caches real zero, expires, clears', async () => {
  const t = setup();
  const [a, b] = await Promise.all([t.api.rating('example.org'), t.api.rating('example.org')]);
  assert.equal(a.score, 0);
  assert.deepEqual(a, b);
  assert.equal(t.calls.length, 1);
  assert.equal(t.calls[0].u, D.ENDPOINT);
  assert.deepEqual(JSON.parse(t.calls[0].o.body), { domain: 'example.org' });
  assert.equal(t.calls[0].o.credentials, 'omit');
  assert.equal(t.calls[0].o.redirect, 'error');
  assert.deepEqual(t.calls[0].o.headers, { 'Content-Type': 'application/json' });
  assert.equal(D.ENDPOINT, 'https://api.founderomni.com/v1/domain-rating');
  await t.api.rating('example.org');
  assert.equal(t.calls.length, 1);
  t.advance(86400001);
  await t.api.rating('example.org');
  assert.equal(t.calls.length, 2);
  await t.api.clear();
  assert.equal(t.store.pagecheckDomainRatingCache, undefined);
});
test('DR rejects private hosts and checks the user scope before network and cached results', async () => {
  const t = setup();
  for (const host of [
    'localhost',
    '192.168.1.2',
    'https://example.org/path',
    'example.org?q=secret',
  ])
    await assert.rejects(() => t.api.rating(host));
  await assert.rejects(
    () =>
      t.api.rating('example.org', async () => {
        throw Error('disabled');
      }),
    /disabled/,
  );
  assert.equal(t.calls.length, 0);
  await t.api.rating('example.org');
  await assert.rejects(
    () =>
      t.api.rating('example.org', async () => {
        throw Error('disabled');
      }),
    /disabled/,
  );
  assert.equal(t.calls.length, 1);
});
test('unconfigured DR and throttling cool down across domains without inventing scores', async () => {
  for (const [status, code] of [
    [503, 'not_configured'],
    [429, 'rate_limited'],
  ]) {
    const t = setup(() => Response.json({ code }, { status }));
    await assert.rejects(() => t.api.rating('example.org'));
    await assert.rejects(() => t.api.rating('example.com'));
    assert.equal(t.calls.length, 1);
    assert.equal(t.store.pagecheckDomainRatingCache, undefined);
    t.advance(60001);
    await assert.rejects(() => t.api.rating('example.com'));
    assert.equal(t.calls.length, 2);
  }
});
test('clear while a DR request is in flight prevents it repopulating the cleared cache', async () => {
  let resolve, started;
  const ready = new Promise((r) => (started = r));
  const t = setup(
    () =>
      new Promise((r) => {
        resolve = r;
        started();
      }),
  );
  const result = t.api.rating('example.org');
  await ready;
  await t.api.clear();
  resolve(
    Response.json({
      domain: 'example.org',
      domain_rating: 52,
      version: 'dr3',
      checked_at: new Date(clock).toISOString(),
    }),
  );
  await result;
  assert.equal(t.store.pagecheckDomainRatingCache, undefined);
});
test('oversized or malformed DR bodies fail instead of returning zero', async () => {
  for (const data of [
    'x'.repeat(16001),
    'not json',
    JSON.stringify({ domain: 'example.org', domain_rating: '7' }),
  ]) {
    const t = setup(() => new Response(data));
    await assert.rejects(() => t.api.rating('example.org'));
    assert.equal(t.store.pagecheckDomainRatingCache, undefined);
  }
});
