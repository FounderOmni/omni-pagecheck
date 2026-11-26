const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { webcrypto } = require('node:crypto');
const ext = path.join(__dirname, '../extension'),
  id = 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
  sid = '11111111-1111-4111-8111-111111111111';
function setup({
  allow = true,
  respond = () => new Response('ok', { status: 200, headers: { 'content-type': 'text/plain' } }),
  url = 'https://example.org/page',
} = {}) {
  const local = {};
  const store = {},
    calls = [],
    opened = [],
    listeners = [],
    nativeCalls = [];
  const chrome = {
    runtime: {
      id,
      getURL: (p) => 'chrome-extension://' + id + '/' + p,
      onMessage: { addListener: (f) => listeners.push(f) },
      async sendMessage() {},
    },
    storage: {
      local: {
        async get(k) {
          return { [k]: local[k] };
        },
        async set(v) {
          Object.assign(local, v);
        },
      },
      session: {
        async get(k) {
          return k ? { [k]: store[k] } : store;
        },
        async set(v) {
          Object.assign(store, v);
        },
        async remove(ks) {
          for (const k of [].concat(ks)) delete store[k];
        },
      },
    },
    permissions: {
      async contains() {
        return allow;
      },
    },
    tabs: {
      async get() {
        return { id: 7, url };
      },
      async query() {
        return [{ id: 7, url }];
      },
      async create(v) {
        opened.push(v);
      },
    },
    action: { onClicked: { addListener() {} }, async setBadgeText() {}, async setTitle() {} },
    scripting: {
      async getRegisteredContentScripts() {
        return [];
      },
      async registerContentScripts() {},
      async unregisterContentScripts() {},
      async executeScript() {
        nativeCalls.push('collect-or-cleanup');
        return [
          {
            result: {
              url,
              hostname: 'example.org',
              text: 'Hello world',
              lang: 'en',
              headings: [],
              images: [],
              links: [],
              schemas: [],
              hreflangs: [],
            },
            documentId: 'doc1',
          },
        ];
      },
    },
    sidePanel: {
      async setOptions(v) {
        nativeCalls.push({ options: v });
      },
      async open(v) {
        nativeCalls.push({ open: v });
      },
      async close(v) {
        nativeCalls.push({ close: v });
      },
    },
    windows: { async create() {} },
  };
  const context = vm.createContext({
    chrome,
    URL,
    Response,
    TextEncoder,
    TextDecoder,
    AbortSignal,
    AbortController,
    crypto: webcrypto,
    console,
    setTimeout,
    clearTimeout,
    fetch: async (u, o) => {
      calls.push({ url: String(u), options: o });
      return respond(u, o);
    },
  });
  context.importScripts = (...files) => {
    for (const file of files)
      vm.runInContext(fs.readFileSync(path.join(ext, file), 'utf8'), context, { filename: file });
  };
  vm.runInContext(fs.readFileSync(path.join(ext, 'background.js'), 'utf8'), context);
  const s = {
    id: sid,
    tabId: 7,
    documentId: 'doc1',
    url,
    audit: { url, hostname: new URL(url).hostname },
    created: Date.now(),
  };
  const sender = {
    id,
    url: chrome.runtime.getURL('panel.html') + '?session=' + sid,
    tab: { id: 7 },
  };
  return { context, s, sender, store, local, calls, opened, nativeCalls };
}
test('worker requires exact extension UI and matching live session', async () => {
  const { context: c, s, sender, calls } = setup();
  await c.save(s);
  assert.equal((await c.handle({ type: 'ready', session: sid }, sender)).tabId, 7);
  assert.equal(
    (await c.handle({ type: 'ready', session: sid }, { ...sender, id: 'attacker' })).error,
    'Unsupported sender',
  );
  assert.equal(
    (await c.handle({ type: 'ready', session: '22222222-2222-4222-8222-222222222222' }, sender))
      .error,
    'Invalid session',
  );
  assert.equal(
    (await c.handle({ type: 'ready', session: sid }, { ...sender, url: 'https://example.org' }))
      .error,
    'Unsupported sender',
  );
  assert.equal(calls.length, 0);
});
test('worker never fetches optional hosts without permission', async () => {
  const { context: c, s, calls } = setup({ allow: false });
  const result = await c.publicChecks(s, 'page');
  assert.match(result['/robots.txt'].error, /permission/);
  assert.match(result.raw.error, /permission/);
});
test('public checks omit cookies, reject redirects, limit response size and do not transmit audit bodies', async () => {
  const { context: c, s, calls } = setup();
  const r = await c.publicChecks(s, 'page');
  assert.equal(Object.keys(r).length, 4);
  assert.equal(calls.length, 4);
  for (const call of calls) {
    assert.equal(call.options.credentials, 'omit');
    assert.equal(call.options.redirect, 'error');
    assert.equal(call.options.referrerPolicy, 'no-referrer');
    assert.equal(call.options.body, undefined);
    assert.ok(call.url.startsWith('https://example.org/'));
  }
  const big = setup({ respond: () => new Response('x'.repeat(1000001)) });
  await assert.rejects(() => big.context.bounded('https://example.org/file'), /limit/);
});
test('navigation change and local host fail before any remote request', async () => {
  let t = setup({ url: 'https://example.org/other' });
  t.s.url = 'https://example.org/old';
  await assert.rejects(() => t.context.publicChecks(t.s, 'page'), /changed/);
  assert.equal(t.calls.length, 0);
  t = setup({ url: 'http://127.0.0.1/' });
  await assert.rejects(() => t.context.publicChecks(t.s, 'page'), /private/);
  assert.equal(t.calls.length, 0);
});
test('Tranco response is validated, cache avoids requests and rate-limit errors surface honestly', async () => {
  let t = setup({
    respond: () =>
      Response.json({
        ranks: [
          { date: '2026-11-10', rank: 123 },
          { date: 'bad', rank: -5 },
        ],
      }),
  });
  const r = await t.context.provider(t.s, 'tranco');
  assert.equal(r.ranks.length, 1);
  assert.equal(r.ranks[0].rank, 123);
  await t.context.provider(t.s, 'tranco');
  assert.equal(t.calls.length, 1);
  t = setup({ respond: () => new Response('{}', { status: 429 }) });
  await assert.rejects(() => t.context.provider(t.s, 'tranco'), /HTTP 429/);
});
test('DNS queries six record types with client subnet disabled', async () => {
  const t = setup({
    respond: () =>
      Response.json({
        Status: 0,
        AD: true,
        Answer: [{ name: 'example.org.', type: 1, TTL: 60, data: '192.0.2.1' }],
      }),
  });
  const r = await t.context.provider(t.s, 'dns');
  assert.equal(r.records.length, 6);
  for (const call of t.calls) {
    const u = new URL(call.url);
    assert.equal(u.hostname, 'dns.google');
    assert.equal(u.searchParams.get('name'), 'example.org');
    assert.equal(u.searchParams.get('edns_client_subnet'), '0.0.0.0/0');
  }
});
test('Spotlight source is independent of page content and product links are attributed', async () => {
  const card = {
    id: sid,
    version: 1,
    companyName: 'Example',
    companyUrl: 'https://example.com',
    founderName: 'Alex',
    founderUrl: 'https://x.com/Alex',
  };
  const t = setup({
    respond: (u, o) => {
      const b = JSON.parse(o.body);
      return Response.json({
        productId: b.productId,
        placementId: b.placementId,
        batchId: '22222222-2222-4222-8222-222222222222',
        cards: [card],
        capacity: 40,
        eligibleCount: 1,
        expiresAt: new Date(Date.now() + 900000).toISOString(),
      });
    },
  });
  await t.context.save(t.s);
  await t.context.handle({ type: 'spotlight:join', session: sid }, t.sender);
  assert.equal(new URL(t.opened[0].url).searchParams.get('utm_source'), 'omni_pagecheck');
  await t.context.handle({ type: 'spotlight:next', session: sid }, t.sender).catch(() => {});
  const b = JSON.parse(t.calls[0].options.body);
  assert.equal(b.productId, 'omni_pagecheck');
  assert.equal(b.placementId, 'audit_panel');
  assert.equal(b.url, undefined);
  assert.equal(b.audit, undefined);
});
test('session cleanup retains five reports and evicts the in-memory copy too', async () => {
  const t = setup();
  for (let i = 0; i < 6; i++)
    await t.context.save({
      ...t.s,
      id: '00000000-0000-4000-8000-' + String(i).padStart(12, '0'),
      created: Date.now() - i,
    });
  await t.context.cleanup();
  assert.equal(Object.keys(t.store).length, 5);
  await assert.rejects(() => t.context.session('00000000-0000-4000-8000-000000000005'), /expired/);
});

test('Google search messages require opt-in, exact origin/path, top frame and extension sender', async () => {
  const t = setup({
    url: 'https://www.google.com/search?q=PRIVATE_QUERY',
    respond: (url) => {
      if (String(url).startsWith('chrome-extension:'))
        return Response.json({ services: [[['com'], ['https://rdap.example.com/']]] });
      if (String(url).startsWith('https://tranco-list.eu/')) return Response.json({ ranks: [] });
      return Response.json({ ldhName: 'example.com', events: [] });
    },
  });
  const sender = {
    id,
    url: 'https://www.google.com/search?q=PRIVATE_QUERY',
    frameId: 0,
    tab: { id: 7 },
    documentId: 'doc1',
  };
  await assert.rejects(
    () => t.context.handle({ type: 'search-lookup', host: 'example.com' }, sender),
    /disabled/,
  );
  assert.equal(t.calls.length, 0);
  t.local.pagecheckSettings = { searchBadges: true };
  for (const bad of [
    { ...sender, id: 'other' },
    { ...sender, frameId: 1 },
    { ...sender, url: 'https://www.google.com/other' },
    { ...sender, url: 'https://www.google.com.evil.com/search' },
  ])
    await assert.rejects(
      () => t.context.handle({ type: 'search-lookup', host: 'example.com' }, bad),
      /sender/,
    );
  assert.equal(t.calls.length, 0);
  const result = await t.context.handle(
    { type: 'search-lookup', host: 'example.com', query: 'DO_NOT_SEND' },
    sender,
  );
  assert.equal(result.domain, 'example.com');
  assert.equal(result.rank.ranks.length, 0);
  assert.equal(result.registration.registered, null);
  for (const call of t.calls) {
    assert.ok(!call.url.includes('PRIVATE_QUERY'));
    assert.ok(!call.url.includes('DO_NOT_SEND'));
    assert.equal(call.options?.body, undefined);
  }
});
test('search registration CORS has no cookies and cannot be chosen as an arbitrary URL by a message', async () => {
  const t = setup({ allow: false });
  await assert.rejects(() => t.context.bounded('https://example.com'), /permission/);
  assert.equal(t.calls.length, 0);
  await t.context.bounded('https://example.com', { publicCors: true });
  assert.equal(t.calls[0].options.mode, 'cors');
  assert.equal(t.calls[0].options.credentials, 'omit');
  await assert.rejects(() => t.context.bounded('http://127.0.0.1', { publicCors: true }), /public/);
});

test('toolbar opens native side panel before any asynchronous collection and never creates a report window', async () => {
  const t = setup();
  await t.context.actionClicked({ id: 7, url: 'https://example.org/page' });
  assert.equal(t.nativeCalls[0].open.tabId, 7);
  const options = t.nativeCalls.find((x) => x.options)?.options;
  assert.equal(options.tabId, 7);
  assert.match(options.path, /surface=sidepanel/);
  assert.ok(!t.nativeCalls.some((x) => x.options?.path.includes('error=')));
  const report = Object.values(t.store).find((x) => x?.audit);
  assert.equal(report.surface, 'sidepanel');
  await t.context.handle(
    { type: 'close', session: report.id },
    {
      ...t.sender,
      url: 'chrome-extension://' + id + '/panel.html?session=' + report.id + '&surface=sidepanel',
    },
  );
  assert.ok(t.nativeCalls.some((x) => x.close?.tabId === 7));
});

test('on-demand popularity uses public CORS without host permission and transmits only the domain', async () => {
  const t = setup({
    allow: false,
    respond: () => Response.json({ ranks: [{ date: '2026-11-10', rank: 100 }] }),
  });
  const result = await t.context.provider(t.s, 'tranco');
  assert.equal(result.ranks[0].rank, 100);
  assert.equal(t.calls.length, 1);
  assert.equal(t.calls[0].url, 'https://tranco-list.eu/api/ranks/domain/example.org');
  assert.equal(t.calls[0].options.mode, 'cors');
  assert.equal(t.calls[0].options.credentials, 'omit');
  assert.equal(t.calls[0].options.body, undefined);
});

test('first-open default side panel waits for collection and routes to the matching active-tab audit', async () => {
  const t = setup();
  let release;
  t.context.chrome.sidePanel.open = () =>
    new Promise((resolve) => {
      release = resolve;
    });
  const launch = t.context.actionClicked({ id: 7, url: 'https://example.org/page' });
  const sender = { id, url: t.context.chrome.runtime.getURL('panel.html') };
  let resolved = false;
  const routed = t.context.handle({ type: 'panel-bootstrap', windowId: 1 }, sender).then((r) => {
    resolved = true;
    return r;
  });
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(resolved, false);
  release();
  await launch;
  const result = await routed;
  assert.match(result.path, /^panel\.html\?session=[-a-f0-9]{36}&surface=sidepanel$/);
  const sessionId = new URL('https://extension/' + result.path).searchParams.get('session');
  assert.equal((await t.context.session(sessionId)).audit.url, 'https://example.org/page');
  assert.equal(
    (
      await t.context.handle(
        { type: 'panel-bootstrap', windowId: 1 },
        { ...sender, id: 'attacker' },
      )
    ).error,
    'Unsupported sender',
  );
  assert.equal(
    (
      await t.context.handle(
        { type: 'panel-bootstrap', windowId: 1 },
        { ...sender, tab: { id: 99 } },
      )
    ).error,
    'Unsupported sender',
  );
  assert.equal(
    (await t.context.handle({ type: 'panel-bootstrap', windowId: -1 }, sender)).error,
    'Invalid window',
  );
  t.context.chrome.tabs.query = async () => [{ id: 9, url: 'https://other.org/' }];
  assert.equal(
    (await t.context.handle({ type: 'panel-bootstrap', windowId: 1 }, sender)).path,
    undefined,
  );
});

test('default panel does not expose an audit when active tab changes during bootstrap', async () => {
  const t = setup();
  await t.context.actionClicked({ id: 7, url: 'https://example.org/page' });
  let calls = 0;
  t.context.chrome.tabs.query = async () =>
    ++calls === 1
      ? [{ id: 7, url: 'https://example.org/page' }]
      : [{ id: 9, url: 'https://other.org/' }];
  const result = await t.context.handle(
    { type: 'panel-bootstrap', windowId: 1 },
    { id, url: t.context.chrome.runtime.getURL('panel.html') },
  );
  assert.equal(result.path, undefined);
});

test('same-origin source checks use the selected document, omit credentials and need no new host grant', async () => {
  const t = setup({ allow: false });
  t.context.location = { href: t.s.url, origin: new URL(t.s.url).origin };
  t.context.chrome.scripting.executeScript = async (v) => {
    assert.equal(v.target.tabId, 7);
    assert.deepEqual(Array.from(v.target.documentIds), ['doc1']);
    return [{ result: await v.func(...v.args), documentId: 'doc1' }];
  };
  const r = await t.context.pageLocalChecks(t.s);
  assert.equal(Object.keys(r).length, 4);
  assert.equal(t.calls.length, 4);
  for (const call of t.calls) {
    assert.equal(new URL(call.url).origin, 'https://example.org');
    assert.equal(call.options.credentials, 'omit');
    assert.equal(call.options.redirect, 'error');
    assert.equal(call.options.body, undefined);
    assert.equal(call.options.referrerPolicy, 'no-referrer');
  }
  t.context.location.href = 'https://example.org/other';
  await assert.rejects(() => t.context.pageLocalChecks(t.s), /page changed/);
  assert.equal(t.calls.length, 4);
});

test('same-origin source check reports a bounded read failure without following other origins', async () => {
  const t = setup({ allow: false, respond: () => new Response('x'.repeat(1000001)) });
  t.context.location = { href: t.s.url, origin: new URL(t.s.url).origin };
  t.context.chrome.scripting.executeScript = async (v) => [
    { result: await v.func(...v.args), documentId: 'doc1' },
  ];
  const r = await t.context.pageLocalChecks(t.s);
  assert.ok(Object.values(r).every((x) => /1 MB/.test(x.error)));
});

test('overlay mounts into the selected document and closes native only after rendered acknowledgement', async () => {
  const t = setup();
  await t.context.save({ ...t.s, surface: 'sidepanel' });
  const scripts = [];
  t.context.chrome.scripting.executeScript = async (v) => {
    scripts.push(v);
    return [{ result: true }];
  };
  const native = { ...t.sender, url: t.sender.url + '&surface=sidepanel' };
  await t.context.handle(
    { type: 'overlay', session: sid, view: 'headings', pageType: 'article' },
    native,
  );
  assert.equal(scripts[0].target.tabId, 7);
  assert.deepEqual(Array.from(scripts[0].target.documentIds), ['doc1']);
  assert.equal(scripts[0].args[0], native.url.replace('&surface=sidepanel', '&surface=overlay'));
  assert.equal(scripts[0].args[2], 520);
  assert.equal(
    t.nativeCalls.some((x) => x.close),
    false,
  );
  const frame = { ...t.sender, url: t.sender.url + '&surface=overlay' };
  assert.equal(
    (await t.context.handle({ type: 'overlay-mounted', session: sid }, native)).error,
    'Wrong surface',
  );
  await t.context.handle({ type: 'overlay-mounted', session: sid }, frame);
  assert.equal(t.nativeCalls.filter((x) => x.close?.tabId === 7).length, 1);
  const ready = await t.context.handle({ type: 'ready', session: sid }, frame);
  assert.equal(ready.ui.view, 'headings');
  assert.equal(ready.ui.pageType, 'article');
});

test('Chrome 145+ global native panel closes in its source window after overlay acknowledgement', async () => {
  const t = setup();
  await t.context.save({ ...t.s, surface: 'overlay', overlayFromNative: true });
  t.context.chrome.tabs.get = async () => ({ id: 7, url: t.s.url, windowId: 12 });
  t.context.chrome.tabs.query = async (options) => {
    assert.equal(options.windowId, 12);
    assert.equal(options.active, true);
    return [{ id: 7 }];
  };
  const closes = [];
  t.context.chrome.sidePanel.close = async (options) => {
    closes.push(options);
    if (options.tabId) throw Error('No tab-specific panel is open');
  };
  const result = await t.context.handle(
    { type: 'overlay-mounted', session: sid },
    { ...t.sender, url: t.sender.url + '&surface=overlay' },
  );
  assert.equal(result.ok, true);
  assert.equal(closes.length, 2);
  assert.equal(closes[0].tabId, 7);
  assert.equal(closes[1].windowId, 12);
});
test('native close handles both scopes even when tab close succeeds', async () => {
  const t = setup();
  t.context.chrome.tabs.get = async () => ({ id: 7, url: t.s.url, windowId: 12 });
  t.context.chrome.tabs.query = async () => [{ id: 7 }];
  const calls = [];
  t.context.chrome.sidePanel.close = async (o) => calls.push(o);
  const result = await t.context.closeNativePanel(t.s);
  assert.equal(calls.length, 2);
  assert.equal(calls[0].tabId, 7);
  assert.equal(calls[1].windowId, 12);
  assert.deepEqual(
    Array.from(result.attempts, (x) => x.scope),
    ['tab', 'window'],
  );
});
test('failed native closure returns diagnostics rather than a false success', async () => {
  const t = setup();
  await t.context.save({ ...t.s, surface: 'overlay', overlayFromNative: true });
  t.context.chrome.tabs.get = async () => ({ id: 7, url: t.s.url, windowId: 12 });
  t.context.chrome.tabs.query = async () => [{ id: 7 }];
  t.context.chrome.sidePanel.close = async () => {
    throw Error('Unavailable in this context');
  };
  const r = await t.context.handle(
    { type: 'overlay-mounted', session: sid },
    { ...t.sender, url: t.sender.url + '&surface=overlay' },
  );
  assert.equal(r.ok, true);
  assert.match(r.nativeClose.error, /Unavailable/);
});
test('global close recovery never closes the window panel after the user switches tabs', async () => {
  const t = setup();
  t.context.chrome.tabs.get = async () => ({ id: 7, url: t.s.url, windowId: 12 });
  t.context.chrome.tabs.query = async () => [{ id: 8 }];
  const closes = [];
  t.context.chrome.sidePanel.close = async (options) => {
    closes.push(options);
    throw Error('No tab-specific panel is open');
  };
  await assert.rejects(() => t.context.closeNativePanel(t.s), /active tab changed/);
  assert.equal(closes.length, 1);
  assert.equal(closes[0].tabId, 7);
});
test('native close recovery rechecks the source URL before closing a global panel', async () => {
  const t = setup();
  t.context.chrome.tabs.get = async () => ({
    id: 7,
    url: 'https://example.org/another-page',
    windowId: 12,
  });
  const closes = [];
  t.context.chrome.sidePanel.close = async (options) => {
    closes.push(options);
    throw Error('No tab-specific panel is open');
  };
  await assert.rejects(() => t.context.closeNativePanel(t.s), /page has changed/);
  assert.equal(closes.length, 1);
});

test('overlay width accepts only two UI modes; docking removes overlay without closing the newly opened native panel', async () => {
  const t = setup();
  await t.context.save({ ...t.s, surface: 'overlay' });
  const scripts = [];
  t.context.chrome.scripting.executeScript = async (v) => {
    scripts.push(v);
    return [{ result: true }];
  };
  const sender = { ...t.sender, url: t.sender.url + '&surface=overlay' };
  assert.equal(
    (await t.context.handle({ type: 'panel-width', session: sid, width: 52000 }, sender)).error,
    'Unsupported panel width',
  );
  assert.equal(scripts.length, 0);
  assert.equal(
    (await t.context.handle({ type: 'panel-width', session: sid, width: 360 }, sender)).ok,
    true,
  );
  assert.equal(scripts[0].args[1], 360);
  await t.context.handle(
    { type: 'dock', session: sid, view: 'invalid', pageType: 'invalid' },
    sender,
  );
  const ready = await t.context.handle({ type: 'ready', session: sid }, sender);
  assert.equal(ready.surface, 'sidepanel');
  assert.equal(ready.ui.view, 'overview');
  assert.equal(ready.ui.pageType, 'auto');
  assert.equal(
    t.nativeCalls.some((x) => x.close),
    false,
  );
});

test('overlay refuses a navigated source before executing mount', async () => {
  const t = setup({ url: 'https://example.org/other' });
  await t.context.save({ ...t.s, url: 'https://example.org/old', surface: 'sidepanel' });
  await assert.rejects(
    () => t.context.handle({ type: 'overlay', session: sid }, t.sender),
    /page has changed/,
  );
  assert.equal(t.nativeCalls.length, 0);
});

test('blocked overlay recovers to existing native panel without opening a popup', async () => {
  const t = setup();
  await t.context.save({ ...t.s, surface: 'sidepanel' });
  const timers = [],
    messages = [];
  t.context.setTimeout = (fn, ms) => {
    if (ms === 5000) timers.push(fn);
    return 0;
  };
  t.context.chrome.runtime.sendMessage = async (m) => {
    messages.push(m);
  };
  await t.context.handle(
    { type: 'overlay', session: sid, view: 'overview' },
    { ...t.sender, url: t.sender.url + '&surface=sidepanel' },
  );
  assert.equal(timers.length, 1);
  await timers[0]();
  const ready = await t.context.handle({ type: 'ready', session: sid }, t.sender);
  assert.equal(ready.surface, 'sidepanel');
  assert.equal(
    t.nativeCalls.some((x) => x.close),
    false,
  );
  assert.equal(messages[0].type, 'pagecheck-overlay-unavailable');
  assert.equal(t.opened.length, 0);
});

test('a rejected overlay injection restores native surface state', async () => {
  const t = setup();
  await t.context.save({ ...t.s, surface: 'sidepanel' });
  t.context.chrome.scripting.executeScript = async () => {
    throw Error('Document access expired');
  };
  await assert.rejects(
    () =>
      t.context.handle(
        { type: 'overlay', session: sid },
        { ...t.sender, url: t.sender.url + '&surface=sidepanel' },
      ),
    /access expired/,
  );
  assert.equal(
    (await t.context.handle({ type: 'ready', session: sid }, t.sender)).surface,
    'sidepanel',
  );
  assert.equal(
    t.nativeCalls.some((x) => x.close),
    false,
  );
});

test('an already-open native audit can route to the latest active-tab report, while embedded/report-window senders cannot', async () => {
  const t = setup();
  await t.context.save({ ...t.s, surface: 'sidepanel' });
  const sender = { id, url: t.sender.url + '&surface=sidepanel' };
  const result = await t.context.handle({ type: 'panel-bootstrap', windowId: 1 }, sender);
  assert.equal(result.path, 'panel.html?session=' + sid + '&surface=sidepanel');
  for (const bad of [
    { ...sender, tab: { id: 7 } },
    { id, url: t.sender.url + '&surface=overlay' },
    { id, url: t.sender.url + '&window=1' },
    { id, url: sender.url + '&extra=1' },
  ])
    assert.equal(
      (await t.context.handle({ type: 'panel-bootstrap', windowId: 1 }, bad)).error,
      'Unsupported sender',
    );
  t.context.chrome.tabs.query = async () => [{ id: 9, url: 'https://other.org/' }];
  assert.equal(
    (await t.context.handle({ type: 'panel-bootstrap', windowId: 1 }, sender)).path,
    undefined,
  );
});

test('sharing image reads are bound to declared metadata and public source origin', async () => {
  const t = setup();
  t.s.audit.social = [
    { key: 'og:image', value: '/share.png' },
    { key: 'twitter:image', value: 'https://cdn.example.net/share.png' },
  ];
  let executions = 0;
  t.context.chrome.scripting.executeScript = async (config) => {
    executions++;
    assert.equal(config.args[1], 'https://example.org/share.png');
    assert.equal(config.target.documentIds[0], t.s.documentId);
    return [
      {
        documentId: t.s.documentId,
        result: { state: 'checked', url: config.args[1], dataUrl: 'data:image/webp;base64,YQ==' },
      },
    ];
  };
  assert.equal((await t.context.socialImage(t.s, 'og:image')).state, 'checked');
  await t.context.socialImage(t.s, 'og:image');
  assert.equal(executions, 1);
  assert.equal((await t.context.socialImage(t.s, 'twitter:image')).state, 'fallback');
  assert.equal(executions, 1);
  await assert.rejects(() => t.context.socialImage(t.s, 'https://private.example/'), /Unsupported/);
  t.s.audit.social = [{ key: 'og:image', value: 'http://127.0.0.1/private' }];
  await assert.rejects(() => t.context.socialImage(t.s, 'og:image'), /public sharing/);
  assert.equal(executions, 1);
});
test('sharing image source requests omit cookies/referrer and reject oversized images', async () => {
  const t = setup();
  t.s.audit.social = [{ key: 'og:image', value: '/large.png' }];
  const requests = [];
  t.context.chrome.scripting.executeScript = async (config) => {
    const result = await vm.runInNewContext('(' + config.func.toString() + ')(...args)', {
      args: config.args,
      location: { href: t.s.url },
      URL,
      AbortSignal,
      fetch: async (url, options) => {
        requests.push({ url, options });
        return new Response('x', {
          headers: { 'content-type': 'image/png', 'content-length': '2000001' },
        });
      },
    });
    return [{ documentId: t.s.documentId, result }];
  };
  const r = await t.context.socialImage(t.s, 'og:image');
  assert.equal(r.state, 'unavailable');
  assert.match(r.error, /2 MB/);
  assert.equal(requests[0].options.credentials, 'omit');
  assert.equal(requests[0].options.referrerPolicy, 'no-referrer');
  assert.equal(requests[0].options.redirect, 'error');
  assert.equal(t.calls.length, 0);
});

test('Google DR obeys the same opt-in, top-frame and document guards; payload never includes search terms or paths', async () => {
  const url = 'https://www.google.com/search?q=PRIVATE_QUERY';
  const t = setup({
    url,
    respond: (u, o) =>
      Response.json({
        domain: JSON.parse(o.body).domain,
        domain_rating: 35,
        version: 'dr3',
        checked_at: new Date().toISOString(),
      }),
  });
  const sender = { id, frameId: 0, documentId: 'google-doc', url, tab: { id: 7 } };
  await assert.rejects(
    () => t.context.handle({ type: 'search-rating', host: 'example.org' }, sender),
    /disabled/,
  );
  t.local.pagecheckSettings = { searchBadges: true };
  await assert.rejects(
    () =>
      t.context.handle({ type: 'search-rating', host: 'example.org' }, { ...sender, frameId: 1 }),
    /sender/,
  );
  assert.equal(t.calls.length, 0);
  const result = await t.context.handle(
    { type: 'search-rating', host: 'example.org', query: 'DO_NOT_SEND', path: '/secret' },
    sender,
  );
  assert.equal(result.score, 35);
  assert.equal(t.calls.length, 1);
  assert.deepEqual(JSON.parse(t.calls[0].options.body), { domain: 'example.org' });
  assert.ok(!JSON.stringify(t.calls).includes('PRIVATE_QUERY'));
  assert.ok(!JSON.stringify(t.calls).includes('DO_NOT_SEND'));
});
