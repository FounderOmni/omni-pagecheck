const { test } = require('node:test');
const assert = require('node:assert/strict');
const P = require('../extension/public-data.js');
const C = require('../extension/core.js');
const parser = require('../extension/vendor/tldts.js');
function setup(response) {
  let clock = Date.parse('2026-11-11T00:00:00Z');
  const values = {},
    calls = [],
    waits = [];
  const api = P.create({
    core: C,
    parser,
    now: () => clock,
    sleep: async (ms) => {
      waits.push(ms);
      clock += ms;
    },
    bootstrap: async () => ({
      services: [
        [['com'], ['https://rdap.example.com/']],
        [['uk'], ['https://rdap.example.net/']],
      ],
    }),
    storage: {
      get: async (k) => ({ [k]: structuredClone(values[k]) }),
      set: async (v) => Object.assign(values, structuredClone(v)),
      remove: async (k) => delete values[k],
    },
    read: async (url, options) => {
      calls.push({ url, options, at: clock });
      return response
        ? response(url)
        : {
            ok: true,
            status: 200,
            text: {
              ranks: [
                { date: '2026-11-09', rank: 50 },
                { date: '2026-11-10', rank: 30 },
                { date: 'bad', rank: -1 },
              ],
            },
          };
    },
  });
  return { api, values, calls, waits, advance: (ms) => (clock += ms) };
}
test('search scope is exact Google.com /search, not lookalikes, other pages, HTTP or country sites', () => {
  assert.equal(P.isGoogleSearch('https://www.google.com/search?q=private+query'), true);
  for (const u of [
    'https://google.com/search',
    'https://www.google.com/searching',
    'http://www.google.com/search',
    'https://www.google.com.evil.org/search',
    'https://www.google.co.uk/search',
  ])
    assert.equal(P.isGoogleSearch(u), false);
});
test('public suffix parsing handles co.uk, hosting tenants, IDN and rejects private/local/malformed hosts', async () => {
  const t = setup();
  assert.equal(t.api.domain('blog.example.co.uk'), 'example.co.uk');
  assert.equal((await t.api.target('blog.example.co.uk')).domain, 'example.co.uk');
  assert.equal(t.api.domain('alice.github.io'), 'alice.github.io');
  assert.equal(t.api.domain('xn--bcher-kva.com'), 'xn--bcher-kva.com');
  for (const host of [
    '127.0.0.1',
    'private.internal',
    'example.com/path',
    'user:pw@example.com',
    'not-real.badunknownsuffix',
    'co.uk',
    '-a.com',
    'EXAMPLE.COM',
  ])
    assert.throws(() => t.api.domain(host));
});
test('Tranco coalesces domains, queues at 1.1 seconds, sorts/validates history and uses session cache', async () => {
  const t = setup();
  const [a, b, c] = await Promise.all([
    t.api.tranco('www.example.com'),
    t.api.tranco('example.com'),
    t.api.tranco('other.com'),
  ]);
  assert.deepEqual(a, b);
  assert.equal(a.host, 'example.com');
  assert.equal(a.ranks.length, 2);
  assert.equal(a.ranks[0].rank, 30);
  assert.equal(t.calls.length, 2);
  assert.ok(t.calls.every((c) => c.options.publicCors === true));
  assert.ok(t.calls[1].at - t.calls[0].at >= 1100);
  assert.ok(t.calls.every((c) => !c.url.includes('?')));
  await t.api.tranco('example.com');
  assert.equal(t.calls.length, 2);
  t.advance(3600001);
  await t.api.tranco('example.com');
  assert.equal(t.calls.length, 3);
});
test('queued lookups recheck authorization before reaching a provider', async () => {
  const t = setup();
  let allowed = true;
  const check = async () => {
    if (!allowed) throw Error('revoked');
  };
  await t.api.tranco('example.com', check);
  allowed = false;
  await assert.rejects(() => t.api.tranco('other.com', check), /revoked/);
  assert.equal(t.calls.length, 1);
});
test('Tranco honors Retry-After, does not fabricate malformed data and unranked is an empty list', async () => {
  const t = setup(() => ({ ok: false, status: 429, retryAfter: '300', text: {} }));
  await assert.rejects(() => t.api.tranco('example.com'), /HTTP 429/);
  await assert.rejects(() => t.api.tranco('other.com'), /rate limited/);
  assert.equal(t.calls.length, 1);
  const b = setup(() => ({ ok: true, status: 200, text: { visits: 123 } }));
  await assert.rejects(() => b.api.tranco('example.com'), /Invalid/);
  const c = setup(() => ({ ok: true, status: 200, text: { ranks: [] } }));
  assert.deepEqual((await c.api.tranco('example.com')).ranks, []);
});
test('registration uses only IANA target, CORS, matching domain and a real nonfuture date', async () => {
  const t = setup(() => ({
    ok: true,
    status: 200,
    text: {
      ldhName: 'EXAMPLE.COM',
      events: [{ eventAction: 'registration', eventDate: '1995-08-14T04:00:00Z' }],
    },
  }));
  const r = await t.api.registration('www.example.com');
  assert.equal(r.domain, 'example.com');
  assert.equal(r.registered, '1995-08-14T04:00:00Z');
  assert.equal(t.calls[0].url, 'https://rdap.example.com/domain/example.com');
  assert.equal(t.calls[0].options.publicCors, true);
  await t.api.registration('example.com');
  assert.equal(t.calls.length, 1);
  const b = setup(() => ({
    ok: true,
    status: 200,
    text: {
      ldhName: 'example.com',
      events: [{ eventAction: 'registration', eventDate: '2999-01-01' }],
    },
  }));
  assert.equal((await b.api.registration('example.com')).registered, null);
  const c = setup(() => ({ ok: true, status: 200, text: { ldhName: 'evil.com', events: [] } }));
  await assert.rejects(() => c.api.registration('example.com'), /match/);
});
test('cache retains at most 200 entries and merges overlapping domain writes', async () => {
  const t = setup();
  t.values.pagecheckPublicCache = Object.fromEntries(
    Array.from({ length: 200 }, (_, i) => [
      'tranco:old' + i + '.com',
      { at: Date.parse('2026-11-10T23:59:00Z'), value: {} },
    ]),
  );
  await Promise.all([t.api.tranco('first.com'), t.api.tranco('second.com')]);
  assert.equal(Object.keys(t.values.pagecheckPublicCache).length, 200);
  assert.ok(t.values.pagecheckPublicCache['tranco:first.com']);
  assert.ok(t.values.pagecheckPublicCache['tranco:second.com']);
});

test('registration dates preserve registry expiration without guessing a missing date', async () => {
  const t = setup(() => ({
    ok: true,
    status: 200,
    text: {
      ldhName: 'example.com',
      events: [
        { eventAction: 'registration', eventDate: '1995-08-14T04:00:00Z' },
        { eventAction: 'expiration', eventDate: '2030-08-14T04:00:00Z' },
      ],
    },
  }));
  const r = await t.api.registration('example.com');
  assert.equal(r.expires, '2030-08-14T04:00:00Z');
  assert.equal(r.registered, '1995-08-14T04:00:00Z');
  const b = setup(() => ({ ok: true, status: 200, text: { ldhName: 'example.com', events: [] } }));
  assert.equal((await b.api.registration('example.com')).expires, null);
});

test('clearing the cache prevents an in-flight lookup from repopulating it', async () => {
  let release;
  const t = setup(() => new Promise((resolve) => (release = resolve)));
  const request = t.api.tranco('example.com');
  while (!release) await new Promise((r) => setImmediate(r));
  await t.api.clear();
  release({ ok: true, status: 200, text: { ranks: [] } });
  await request;
  assert.equal(t.values.pagecheckPublicCache, undefined);
});

test('automatic RDAP summary projects registrar fields without contacts and keeps unknown dates/DNSSEC unknown', () => {
  const now = Date.parse('2026-11-11');
  const summary = P.registrationDetails(
    {
      events: [
        { eventAction: 'registration', eventDate: '2001-02-03T00:00:00Z' },
        { eventAction: 'expiration', eventDate: '2030-01-01' },
        { eventAction: 'last changed', eventDate: '2026-01-01' },
        { eventAction: 'last changed', eventDate: '2026-02-01' },
      ],
      entities: [
        {
          roles: ['registrant'],
          vcardArray: [
            'vcard',
            [
              ['fn', {}, 'text', 'PRIVATE PERSON'],
              ['email', {}, 'text', 'private@example.org'],
            ],
          ],
        },
        {
          roles: ['registrar'],
          publicIds: [{ type: 'IANA Registrar ID', identifier: '3862' }],
          vcardArray: [
            'vcard',
            [
              ['fn', {}, 'text', 'Example Registrar'],
              ['email', {}, 'text', 'private-support@example.org'],
            ],
          ],
          entities: [
            { roles: ['abuse'], vcardArray: ['vcard', [['tel', {}, 'text', 'PRIVATE PHONE']]] },
          ],
        },
      ],
      status: ['client transfer prohibited'],
      nameservers: [{ ldhName: 'ns1.example.org' }],
      secureDNS: { delegationSigned: true },
    },
    now,
  );
  assert.equal(summary.registrar, 'Example Registrar');
  assert.equal(summary.registrarId, '3862');
  assert.equal(summary.changed, '2026-02-01');
  assert.deepEqual(summary.nameservers, ['ns1.example.org']);
  assert.equal(summary.dnssec, true);
  assert.ok(!/PRIVATE|private@|private-support/.test(JSON.stringify(summary)));
  const unknown = P.registrationDetails(
    { events: [{ eventAction: 'registration', eventDate: '2999-01-01' }], secureDNS: {} },
    now,
  );
  assert.equal(unknown.registered, null);
  assert.equal(unknown.expires, null);
  assert.equal(unknown.dnssec, null);
  assert.doesNotThrow(() =>
    P.registrationDetails({ events: {}, entities: {}, nameservers: {} }, now),
  );
});
