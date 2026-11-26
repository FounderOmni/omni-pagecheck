'use strict';
importScripts(
  'onboarding.js',
  'core.js',
  'vendor/tldts.js',
  'public-data.js',
  'domain-rating.js',
  'referral.js',
  'spotlight-worker.js',
);
const PREFIX = 'pagecheck:session:',
  PANEL = chrome.runtime.getURL('panel.html'),
  MAX_AGE = 2 * 60 * 60 * 1000;
const sessions = new Map(),
  searchDocuments = new Map(),
  panelLaunches = new Map();
const publicData = PageCheckPublicData.create({
  core: PageCheckCore,
  parser: tldts,
  read: (...args) => bounded(...args),
  bootstrap: async () => (await fetch(chrome.runtime.getURL('data/rdap-dns.json'))).json(),
  storage: chrome.storage.session,
});
const domainRating = PageCheckDomainRating.create({
  core: PageCheckCore,
  storage: chrome.storage.session,
  read: (...args) => fetch(...args),
});
const spotlight = FounderOmniSpotlightWorker.create({
  chrome,
  fetch: (...args) => fetch(...args),
  productId: 'omni_pagecheck',
  placementId: 'audit_panel',
  isAllowedSender: (s) => s.id === chrome.runtime.id && s.pageCheckTrusted === true,
});
async function session(id) {
  if (typeof id !== 'string' || !/^[-a-f0-9]{36}$/.test(id)) throw Error('Invalid session');
  let s = sessions.get(id);
  if (!s) s = (await chrome.storage.session.get(PREFIX + id))[PREFIX + id];
  if (!s || Date.now() - s.created > MAX_AGE)
    throw Error('Audit session expired. Click the toolbar icon to audit again.');
  sessions.set(id, s);
  return s;
}
async function save(s) {
  sessions.set(s.id, s);
  await chrome.storage.session.set({ [PREFIX + s.id]: s });
}
async function collect(tabId) {
  await chrome.scripting.executeScript({ target: { tabId }, files: ['core.js', 'collector.js'] });
  const [r] = await chrome.scripting.executeScript({
    target: { tabId },
    func: () => OmniPageCollector.collect(),
  });
  if (!r?.result) throw Error('This page cannot be inspected. Try a normal http/https page.');
  const a = r.result;
  let bytes = new TextEncoder().encode(JSON.stringify(a)).length;
  while (bytes > 1400000) {
    a.truncated = true;
    for (const key of ['headings', 'images', 'links', 'schemas', 'hreflangs'])
      if (a[key]?.length > 1) a[key] = a[key].slice(0, Math.ceil(a[key].length / 2));
    if (a.text?.length > 100000) a.text = a.text.slice(0, Math.ceil(a.text.length / 2));
    const next = new TextEncoder().encode(JSON.stringify(a)).length;
    if (next >= bytes) throw Error('This page exceeds safe report limits. Try a smaller page.');
    bytes = next;
  }
  a.wordCount = PageCheckCore.words(a.text, a.lang).length;
  return r;
}
async function cleanup() {
  const all = await chrome.storage.session.get(null);
  const keys = Object.keys(all)
    .filter((k) => k.startsWith(PREFIX))
    .sort((a, b) => (all[b]?.created || 0) - (all[a]?.created || 0));
  const removed = keys.filter((k, i) => i >= 5 || Date.now() - (all[k]?.created || 0) > MAX_AGE);
  await chrome.storage.session.remove(removed);
  for (const key of removed) sessions.delete(key.slice(PREFIX.length));
}
async function start(tab, { surface = 'sidepanel' } = {}) {
  if (!tab?.id || !/^https?:/.test(tab.url || '')) {
    await chrome.action.setBadgeText({ tabId: tab?.id, text: '!' });
    await chrome.action.setTitle({
      tabId: tab?.id,
      title:
        'Open a normal http/https page to audit. Chrome internal pages and Store pages are protected.',
    });
    return;
  }
  try {
    const r = await collect(tab.id),
      s = {
        id: crypto.randomUUID(),
        tabId: tab.id,
        documentId: r.documentId,
        url: r.result.url,
        audit: r.result,
        created: Date.now(),
        surface,
      };
    await save(s);
    await cleanup();
    await chrome.action.setBadgeText({ tabId: tab.id, text: '' });
    await chrome.action.setTitle({ tabId: tab.id, title: 'Audit this page with Omni PageCheck' });
    await chrome.sidePanel.setOptions({
      tabId: tab.id,
      path: 'panel.html?session=' + s.id + '&surface=sidepanel',
      enabled: true,
    });
    if (surface === 'sidepanel') {
      await removeLegacyOverlay(tab.id);
      // Chrome can keep its already-open global/default panel when a tab-specific
      // panel is first configured. Wake its packaged router instead of opening twice.
      chrome.runtime
        .sendMessage({ type: 'pagecheck-panel-available', tabId: tab.id, windowId: tab.windowId })
        .catch(() => {});
      return s;
    }
    // Retained only for isolated legacy-overlay regression fixtures; toolbar uses native side panel.
    const preferences = await chrome.storage.local.get([
      'pagecheckOverlayWidth',
      'pagecheckNarrowLayoutVersion',
    ]);
    const panelWidth =
      preferences.pagecheckNarrowLayoutVersion === 1
        ? (preferences.pagecheckOverlayWidth ?? 520)
        : 520;
    if (preferences.pagecheckNarrowLayoutVersion !== 1)
      await chrome.storage.local.set({
        pagecheckOverlayWidth: 520,
        pagecheckNarrowLayoutVersion: 1,
      });
    await chrome.scripting.executeScript({
      target: { tabId: tab.id, documentIds: undefined },
      func: mount,
      args: [PANEL + '?session=' + s.id, s.id, panelWidth],
    });
    setTimeout(async () => {
      try {
        const fresh = await session(s.id);
        if (!fresh.ready)
          await chrome.windows.create({
            url: PANEL + '?session=' + s.id + '&window=1',
            type: 'popup',
            width: 540,
            height: 850,
          });
      } catch {}
    }, 1800);
  } catch (e) {
    await chrome.action.setBadgeText({ tabId: tab.id, text: '!' });
    await chrome.action.setTitle({
      tabId: tab.id,
      title: 'Audit unavailable: ' + String(e.message).slice(0, 180),
    });
    if (surface === 'sidepanel')
      await chrome.sidePanel
        .setOptions({
          tabId: tab.id,
          enabled: true,
          path: 'panel.html?error=' + encodeURIComponent(String(e.message).slice(0, 180)),
        })
        .catch(() => {});
    return { error: String(e.message).slice(0, 180) };
  }
}
function panelState(m) {
  const views = [
    'overview',
    'traffic',
    'adsense',
    'issues',
    'geo',
    'serp',
    'density',
    'headings',
    'images',
    'links',
    'social',
    'hreflangs',
    'structured',
    'whois',
    'settings',
  ];
  return {
    view: views.includes(m.view) ? m.view : 'overview',
    pageType: ['auto', 'homepage', 'article', 'product', 'docs', 'general'].includes(m.pageType)
      ? m.pageType
      : 'auto',
  };
}
async function presentOverlay(s, m) {
  await current(s);
  const previousSurface = s.surface;
  s.ui = panelState(m);
  s.surface = 'overlay';
  s.overlayReady = false;
  s.overlayFromNative = new URL(m.senderUrl).searchParams.get('surface') === 'sidepanel';
  const attempt = crypto.randomUUID();
  s.overlayAttempt = attempt;
  await save(s);
  try {
    await chrome.scripting.executeScript({
      target: { tabId: s.tabId, documentIds: s.documentId ? [s.documentId] : undefined },
      func: mount,
      args: [PANEL + '?session=' + s.id + '&surface=overlay', s.id, 520],
    });
  } catch (e) {
    s.surface = previousSurface;
    s.overlayAttempt = null;
    await save(s);
    throw e;
  }
  // Keep the existing native panel until the overlay has actually rendered.
  // If the site/browser refuses embedding, remove the blank surface instead of opening a popup.
  setTimeout(async () => {
    try {
      const fresh = await session(s.id);
      if (fresh.overlayAttempt !== attempt || fresh.overlayReady) return;
      await current(fresh);
      await removeLegacyOverlay(fresh.tabId);
      fresh.surface = 'sidepanel';
      await save(fresh);
      chrome.runtime
        .sendMessage({ type: 'pagecheck-overlay-unavailable', session: s.id })
        .catch(() => {});
    } catch {}
  }, 5000);
  return { ok: true };
}
async function closeNativePanel(s) {
  if (typeof chrome.sidePanel.close !== 'function')
    throw Error('Use Chrome’s side-panel close button.');
  const attempts = [];
  try {
    await chrome.sidePanel.close({ tabId: s.tabId });
    attempts.push({ scope: 'tab', accepted: true });
  } catch (error) {
    attempts.push({ scope: 'tab', accepted: false, error: String(error.message).slice(0, 180) });
  }
  // The initial global panel and a subsequently configured tab panel can coexist.
  // A successful tab close is not proof that the global panel was dismissed.
  const tab = await current(s);
  if (Number.isInteger(tab.windowId)) {
    const [active] = await chrome.tabs.query({ active: true, windowId: tab.windowId });
    if (active?.id !== s.tabId)
      throw Error('The active tab changed; native window close was skipped.');
    try {
      await chrome.sidePanel.close({ windowId: tab.windowId });
      attempts.push({ scope: 'window', accepted: true });
    } catch (error) {
      attempts.push({
        scope: 'window',
        accepted: false,
        error: String(error.message).slice(0, 180),
      });
    }
  }
  s.nativeClose = { attempts, checkedAt: Date.now() };
  await save(s);
  if (!attempts.some((x) => x.accepted))
    throw Error(attempts.map((x) => x.scope + ': ' + x.error).join('; '));
  return s.nativeClose;
}
function mount(url, id, preferredWidth) {
  globalThis.OmniPageHost?.destroy();
  const existing = document.querySelector('[data-omni-pagecheck-host]');
  if (existing) existing.remove();
  const host = document.createElement('div');
  host.setAttribute('data-omni-pagecheck-host', id);
  let width = Number.isFinite(preferredWidth) ? preferredWidth : 520,
    peeking = false;
  const maxWidth = () => Math.max(280, Math.min(1200, innerWidth - 24));
  const minWidth = () => Math.min(360, maxWidth());
  width = Math.min(maxWidth(), Math.max(minWidth(), width));
  host.style.cssText =
    'position:fixed!important;right:0!important;top:0!important;width:' +
    width +
    'px!important;height:100vh!important;z-index:2147483647!important;display:block!important;';
  const shadow = host.attachShadow({ mode: 'closed' }),
    frame = document.createElement('iframe');
  // This surface only loads our packaged document. An empty srcdoc wins over src,
  // leaving about:srcdoc instead of the report (observed in owner Chrome on Ahrefs).
  // Repair that exact interference once; never change another frame or page policy.
  let repairedEmptyDocument = false;
  const recoverEmptyDocument = () => {
    if (
      repairedEmptyDocument ||
      frame.getAttribute('src') !== url ||
      frame.getAttribute('srcdoc') !== ''
    )
      return;
    repairedEmptyDocument = true;
    frame.removeAttribute('srcdoc');
    host.dataset.pagecheckFrameRecovery = 'empty-srcdoc';
  };
  const frameObserver = new MutationObserver(recoverEmptyDocument);
  frameObserver.observe(frame, { attributes: true, attributeFilter: ['srcdoc'] });
  const recoveryTimer = setTimeout(() => frameObserver.disconnect(), 4500);
  frame.src = url;
  recoverEmptyDocument();
  frame.title = 'Omni PageCheck — SEO and GEO audit';
  frame.style.cssText =
    'width:100%;height:100%;border:0;border-left:1px solid #ccd7d0;border-radius:0;box-shadow:-6px 0 24px #172e281a;background:#f6f7f8;';
  const grip = document.createElement('div'),
    line = document.createElement('span'),
    back = document.createElement('button');
  grip.setAttribute('role', 'separator');
  grip.tabIndex = 0;
  grip.setAttribute('aria-label', 'Resize audit panel');
  grip.setAttribute('aria-orientation', 'vertical');
  grip.style.cssText =
    'position:absolute;left:-6px;top:20px;bottom:20px;width:12px;cursor:ew-resize;touch-action:none;display:grid;place-items:center;outline-offset:2px;';
  line.style.cssText = 'width:3px;height:38px;border-radius:3px;background:#8fa79a;';
  grip.append(line);
  back.textContent = '← Back to audit';
  back.type = 'button';
  back.style.cssText =
    'display:none;width:100%;height:100%;border:1px solid #17694e;border-radius:10px;background:#17694e;color:white;box-shadow:0 4px 18px #172e2830;font:600 12px system-ui;cursor:pointer;';
  const update = (value) => {
    width = Math.max(minWidth(), Math.min(maxWidth(), value));
    if (!peeking) host.style.setProperty('width', width + 'px', 'important');
    grip.setAttribute('aria-valuenow', String(Math.round(width)));
    grip.setAttribute('aria-valuemin', String(minWidth()));
    grip.setAttribute('aria-valuemax', String(maxWidth()));
  };
  const persist = () =>
    chrome.storage.local.set({ pagecheckOverlayWidth: Math.round(width) }).catch(() => {});
  let drag = null;
  grip.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    drag = { x: event.clientX, width };
    grip.setPointerCapture(event.pointerId);
  });
  grip.addEventListener('pointermove', (event) => {
    if (drag) update(drag.width + drag.x - event.clientX);
  });
  const end = () => {
    if (drag) {
      drag = null;
      persist();
    }
  };
  grip.addEventListener('pointerup', end);
  grip.addEventListener('pointercancel', end);
  grip.addEventListener('keydown', (event) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    event.stopPropagation();
    update(
      event.key === 'Home'
        ? minWidth()
        : event.key === 'End'
          ? maxWidth()
          : width + (event.key === 'ArrowLeft' ? 40 : -40),
    );
    persist();
  });
  const restore = () => {
    if (!host.isConnected) return;
    peeking = false;
    host.style.setProperty('width', width + 'px', 'important');
    host.style.setProperty('height', '100vh', 'important');
    frame.style.display = 'block';
    grip.style.display = 'grid';
    back.style.display = 'none';
    host.removeAttribute('data-pagecheck-peeking');
    frame.focus();
  };
  back.addEventListener('click', restore);
  const onResize = () => {
    if (!host.isConnected) {
      window.removeEventListener('resize', onResize);
      return;
    }
    update(width);
  };
  window.addEventListener('resize', onResize);
  globalThis.OmniPageHost = {
    id,
    peek(token) {
      if (token !== id || !host.isConnected) return false;
      peeking = true;
      frame.style.display = 'none';
      grip.style.display = 'none';
      host.style.setProperty('width', '174px', 'important');
      host.style.setProperty('height', '40px', 'important');
      back.style.display = 'block';
      host.setAttribute('data-pagecheck-peeking', 'true');
      back.focus();
      return true;
    },
    restore,
    resize(token, value) {
      if (token !== id || !host.isConnected || !Number.isFinite(value)) return false;
      update(value);
      persist();
      return true;
    },
    destroy() {
      clearTimeout(recoveryTimer);
      frameObserver.disconnect();
      window.removeEventListener('resize', onResize);
      host.remove();
    },
  };
  shadow.append(frame, grip, back);
  update(width);
  document.documentElement.append(host);
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
    host.animate(
      [
        { transform: 'translateX(24px)', opacity: 0 },
        { transform: 'translateX(0)', opacity: 1 },
      ],
      { duration: 180, easing: 'ease-out' },
    );
}
function actionClicked(tab) {
  if (!tab?.id || !/^https?:/.test(tab.url || '')) return start(tab);
  // Preserve the browser user gesture: open before any collection/storage awaits.
  const launch = chrome.sidePanel
    .open({ tabId: tab.id })
    .then(() => start(tab))
    .catch(async (e) => {
      await chrome.action.setBadgeText({ tabId: tab.id, text: '!' });
      await chrome.action.setTitle({
        tabId: tab.id,
        title: 'Could not open side panel: ' + String(e.message).slice(0, 160),
      });
    });
  panelLaunches.set(tab.id, launch);
  launch.finally(() => {
    if (panelLaunches.get(tab.id) === launch) panelLaunches.delete(tab.id);
  });
  return launch;
}
async function bootstrapPanel(m, sender) {
  let entry;
  try {
    entry = new URL(sender.url);
  } catch {
    return { error: 'Unsupported sender' };
  }
  const base = new URL(PANEL),
    params = entry.searchParams;
  const nativePath =
    entry.protocol === base.protocol &&
    entry.host === base.host &&
    entry.pathname === base.pathname &&
    (!entry.search ||
      (params.get('surface') === 'sidepanel' &&
        /^[-a-f0-9]{36}$/.test(params.get('session') || '') &&
        [...params.keys()].every((k) => ['session', 'surface'].includes(k))));
  if (sender.id !== chrome.runtime.id || !nativePath || sender.tab)
    return { error: 'Unsupported sender' };
  if (!Number.isInteger(m.windowId) || m.windowId < 0) return { error: 'Invalid window' };
  const [tab] = await chrome.tabs.query({ active: true, windowId: m.windowId });
  if (!tab?.id || !/^https?:/.test(tab.url || '')) return {};
  const pending = panelLaunches.get(tab.id);
  const launched = pending ? await pending : null;
  if (launched?.error) return launched;
  const all = await chrome.storage.session.get(null);
  const s = Object.entries(all)
    .filter(
      ([k, v]) =>
        k.startsWith(PREFIX) &&
        v?.tabId === tab.id &&
        v.url === tab.url &&
        v.surface === 'sidepanel' &&
        Date.now() - v.created <= MAX_AGE,
    )
    .map(([, v]) => v)
    .sort((a, b) => b.created - a.created)[0];
  // Re-check after collection: do not route to an audit for a tab the user left.
  const [active] = await chrome.tabs.query({ active: true, windowId: m.windowId });
  if (!s || active?.id !== tab.id || active.url !== s.url) return {};
  return { path: 'panel.html?session=' + s.id + '&surface=sidepanel' };
}
async function removeLegacyOverlay(tabId) {
  await chrome.scripting
    .executeScript({
      target: { tabId },
      func: () => {
        if (globalThis.OmniPageHost) globalThis.OmniPageHost.destroy();
        else document.querySelector('[data-omni-pagecheck-host]')?.remove();
      },
    })
    .catch(() => {});
}
chrome.action.onClicked.addListener(actionClicked);
async function current(s) {
  const t = await chrome.tabs.get(s.tabId);
  if (t.url !== s.url) throw Error('The page has changed. Click Refresh to start a new audit.');
  return t;
}
async function bounded(url, { type = 'text', limit = 1000000, publicCors = false } = {}) {
  const u = new URL(url);
  if (
    !PageCheckCore.publicHost(u.hostname) ||
    (u.protocol !== 'https:' && u.protocol !== 'http:') ||
    u.username ||
    u.password
  )
    throw Error('Only public http/https hosts can be queried');
  if (!publicCors && !(await chrome.permissions.contains({ origins: [u.origin + '/*'] })))
    throw Error('Host permission was not granted');
  const response = await fetch(u.href, {
    mode: 'cors',
    credentials: 'omit',
    redirect: 'error',
    cache: 'no-store',
    referrerPolicy: 'no-referrer',
    signal: AbortSignal.timeout(12000),
  });
  let length = 0,
    chunks = [];
  const reader = response.body?.getReader();
  if (reader) {
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        length += value.byteLength;
        if (length > limit) throw Error('Response exceeds ' + limit + ' byte limit');
        chunks.push(value);
      }
    } finally {
      await reader.cancel().catch(() => {});
    }
  }
  const bytes = new Uint8Array(length);
  let at = 0;
  for (const c of chunks) {
    bytes.set(c, at);
    at += c.length;
  }
  const text = new TextDecoder().decode(bytes);
  return {
    status: response.status,
    ok: response.ok,
    contentType: response.headers.get('content-type') || '',
    xRobots: response.headers.get('x-robots-tag') || '',
    retryAfter: response.headers.get('retry-after') || '',
    text: type === 'json' ? JSON.parse(text) : text,
  };
}
async function publicChecks(s, kind) {
  await current(s);
  if (!PageCheckCore.publicHost(s.audit.hostname))
    throw Error('Remote checks are disabled for local/private hostnames');
  const root = new URL(s.url).origin;
  const paths = kind === 'ads' ? ['/ads.txt'] : ['/robots.txt', '/sitemap.xml', '/llms.txt'];
  const results = {};
  await Promise.all(
    paths.map(async (path) => {
      try {
        results[path] = await bounded(root + path);
      } catch (e) {
        results[path] = { error: e.message };
      }
    }),
  );
  if (kind !== 'ads') {
    try {
      results.raw = await bounded(s.url);
    } catch (e) {
      results.raw = { error: e.message };
    }
  }
  return results;
}
async function provider(s, kind) {
  await current(s);
  const host = s.audit.hostname;
  if (!PageCheckCore.publicHost(host)) throw Error('Only public domain names are supported');
  if (kind === 'tranco') {
    return publicData.tranco(host, () => current(s));
  }
  if (kind === 'domain-rating')
    return domainRating.rating(publicData.domain(host), () => current(s));
  if (kind === 'registration') return publicData.registration(host, () => current(s));
  if (kind === 'dns') {
    const out = [];
    for (const type of ['A', 'AAAA', 'MX', 'NS', 'TXT', 'CAA']) {
      const r = await bounded(
        'https://dns.google/resolve?name=' +
          encodeURIComponent(host) +
          '&type=' +
          type +
          '&edns_client_subnet=0.0.0.0/0',
        { type: 'json', limit: 150000 },
      );
      if (!r.ok) throw Error('DNS provider returned HTTP ' + r.status);
      out.push({
        type,
        status: r.text.Status,
        validated: r.text.AD === true,
        answers: (r.text.Answer || []).slice(0, 100),
      });
    }
    return { host, records: out };
  }
  if (kind === 'rdap-target') {
    return publicData.target(host);
  }
  if (kind === 'rdap') {
    const target = await publicData.target(host);
    if (!target) throw Error('No authoritative RDAP service in the bundled IANA bootstrap');
    const r = await bounded(target.url, { type: 'json', limit: 800000 });
    if (!r.ok) throw Error('RDAP returned HTTP ' + r.status);
    return {
      domain: target.domain,
      source: target.url,
      data: r.text,
      summary: PageCheckPublicData.registrationDetails(r.text),
    };
  }
  throw Error('Unknown provider');
}
const socialImageCache = new Map();
async function socialImage(s, key) {
  await current(s);
  if (
    !PageCheckCore.publicHost(s.audit.hostname) ||
    !['og:image', 'og:image:secure_url', 'twitter:image', 'twitter:image:src'].includes(key)
  )
    throw Error('Unsupported sharing image');
  const declared = s.audit.social?.find((x) => x.key === key && x.value)?.value,
    url = declared ? PageCheckCore.safeUrl(declared, s.url) : '';
  if (!url || !PageCheckCore.publicHost(new URL(url).hostname))
    throw Error('No public sharing image declared');
  // Cross-origin hosts remain ordinary credential-free CORS images; no proxy or extra host grant.
  if (new URL(url).origin !== new URL(s.url).origin) return { state: 'fallback', url };
  const cacheKey = s.id + ':' + url,
    cached = socialImageCache.get(cacheKey);
  if (cached && cached.expires > Date.now()) return cached.value;
  const [result] = await chrome.scripting.executeScript({
    target: { tabId: s.tabId, documentIds: [s.documentId] },
    func: async (expected, url) => {
      if (location.href !== expected) throw Error('The page changed');
      try {
        const response = await fetch(url, {
          credentials: 'omit',
          referrerPolicy: 'no-referrer',
          redirect: 'error',
          cache: 'no-store',
          signal: AbortSignal.timeout(8000),
        });
        if (!response.ok) throw Error('Image HTTP ' + response.status);
        const type = (response.headers.get('content-type') || '').split(';')[0].toLowerCase();
        if (type === 'image/svg+xml') return { state: 'fallback', url };
        if (!/^image\/(png|jpeg|webp|gif|avif)$/.test(type))
          throw Error('Unsupported image format');
        if (Number(response.headers.get('content-length')) > 2000000)
          throw Error('Image exceeds 2 MB');
        const reader = response.body?.getReader(),
          chunks = [];
        let length = 0;
        if (!reader) throw Error('No image body');
        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            length += value.byteLength;
            if (length > 2000000) throw Error('Image exceeds 2 MB');
            chunks.push(value);
          }
        } finally {
          await reader.cancel().catch(() => {});
        }
        const bitmap = await createImageBitmap(new Blob(chunks, { type }));
        try {
          if (!bitmap.width || !bitmap.height || bitmap.width * bitmap.height > 40000000)
            throw Error('Unsupported image dimensions');
          const scale = Math.min(1, 640 / bitmap.width, 480 / bitmap.height),
            canvas = new OffscreenCanvas(
              Math.max(1, Math.round(bitmap.width * scale)),
              Math.max(1, Math.round(bitmap.height * scale)),
            );
          canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
          const blob = await canvas.convertToBlob({ type: 'image/webp', quality: 0.88 }),
            bytes = new Uint8Array(await blob.arrayBuffer());
          if (bytes.length > 600000) throw Error('Image preview exceeds bound');
          let binary = '';
          for (let i = 0; i < bytes.length; i += 32768)
            binary += String.fromCharCode(...bytes.subarray(i, i + 32768));
          if (location.href !== expected) throw Error('The page changed');
          return {
            state: 'checked',
            url,
            dataUrl: 'data:' + blob.type + ';base64,' + btoa(binary),
          };
        } finally {
          bitmap.close();
        }
      } catch (error) {
        return { state: 'unavailable', url, error: String(error.message).slice(0, 200) };
      }
    },
    args: [s.url, url],
  });
  await current(s);
  const value = result?.result;
  if (result?.documentId !== s.documentId || !value || value.url !== url)
    throw Error('The document changed');
  if (
    value.state === 'checked' &&
    (!/^data:image\/(?:png|webp);base64,[A-Za-z0-9+/=]+$/.test(value.dataUrl || '') ||
      value.dataUrl.length > 900000)
  )
    throw Error('Invalid image preview');
  socialImageCache.set(cacheKey, { value, expires: Date.now() + 900000 });
  while (socialImageCache.size > 12) socialImageCache.delete(socialImageCache.keys().next().value);
  return value;
}
async function pageLocalChecks(s) {
  await current(s);
  if (!PageCheckCore.publicHost(s.audit.hostname)) throw Error('Public website required');
  const [result] = await chrome.scripting.executeScript({
    target: { tabId: s.tabId, documentIds: [s.documentId] },
    func: async (expected) => {
      if (location.href !== expected) throw Error('The page changed');
      const paths = ['/robots.txt', '/sitemap.xml', '/llms.txt', 'raw'];
      const out = {};
      async function read(path) {
        try {
          const url = path === 'raw' ? expected : new URL(path, location.origin).href;
          const r = await fetch(url, {
            credentials: 'omit',
            redirect: 'error',
            cache: 'no-store',
            referrerPolicy: 'no-referrer',
            signal: AbortSignal.timeout(10000),
          });
          const reader = r.body?.getReader();
          const chunks = [];
          let bytes = 0;
          if (reader) {
            try {
              while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                bytes += value.byteLength;
                if (bytes > 1000000) throw Error('Response exceeds 1 MB');
                chunks.push(value);
              }
            } finally {
              await reader.cancel().catch(() => {});
            }
          }
          const data = new Uint8Array(bytes);
          let offset = 0;
          for (const chunk of chunks) {
            data.set(chunk, offset);
            offset += chunk.length;
          }
          out[path] = {
            ok: r.ok,
            status: r.status,
            contentType: r.headers.get('content-type') || '',
            xRobots: r.headers.get('x-robots-tag') || '',
            text: new TextDecoder().decode(data),
          };
        } catch (e) {
          out[path] = { error: e.message };
        }
      }
      // Same-origin page-context requests use the existing activeTab grant; no
      // extra host access, cross-origin proxy, cookies or redirected destinations.
      for (let i = 0; i < paths.length; i += 2) await Promise.all(paths.slice(i, i + 2).map(read));
      // Read the declared icon in the inspected page's origin, not the extension origin.
      // Only inert <link> declarations from the already-fetched public HTML are parsed.
      if (out.raw?.ok && /html/i.test(out.raw.contentType)) {
        let iconUrl = '';
        try {
          const tags = (out.raw.text.match(/<link\b[^>]*>/gi) || [])
            .slice(0, 200)
            .join('')
            .replace(/\bhref\s*=/gi, 'data-pagecheck-href=');
          const doc = new DOMParser().parseFromString(tags, 'text/html');
          const declared = doc
            .querySelector('link[rel~="icon"]')
            ?.getAttribute('data-pagecheck-href');
          iconUrl = declared ? PageCheckCore.safeUrl(declared, expected) : '';
          if (iconUrl && PageCheckCore.publicHost(new URL(iconUrl).hostname)) {
            out.iconPreview = { url: iconUrl, state: 'unknown' };
            const response = await fetch(iconUrl, {
              mode: 'cors',
              credentials: 'omit',
              redirect: 'error',
              referrerPolicy: 'no-referrer',
              signal: AbortSignal.timeout(5000),
            });
            if (!response.ok) throw Error('Icon HTTP ' + response.status);
            const type = (response.headers.get('content-type') || '').split(';')[0];
            if (!/^image\/(png|jpeg|gif|webp|x-icon|vnd.microsoft.icon|svg\+xml)$/i.test(type))
              throw Error('Unsupported icon format');
            if (Number(response.headers.get('content-length')) > 131072)
              throw Error('Icon exceeds 128 KB');
            const reader = response.body?.getReader(),
              chunks = [];
            let length = 0;
            if (!reader) throw Error('No icon body');
            try {
              while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                length += value.byteLength;
                if (length > 131072) throw Error('Icon exceeds 128 KB');
                chunks.push(value);
              }
            } finally {
              await reader.cancel().catch(() => {});
            }
            const bitmap = await createImageBitmap(new Blob(chunks, { type }));
            try {
              if (!bitmap.width || !bitmap.height || bitmap.width > 4096 || bitmap.height > 4096)
                throw Error('Unsupported icon dimensions');
              const canvas = new OffscreenCanvas(32, 32),
                scale = Math.min(32 / bitmap.width, 32 / bitmap.height);
              canvas
                .getContext('2d')
                .drawImage(
                  bitmap,
                  (32 - bitmap.width * scale) / 2,
                  (32 - bitmap.height * scale) / 2,
                  bitmap.width * scale,
                  bitmap.height * scale,
                );
              const bytes = new Uint8Array(
                await (await canvas.convertToBlob({ type: 'image/png' })).arrayBuffer(),
              );
              if (bytes.length > 32768) throw Error('Icon preview exceeds bound');
              out.iconPreview = {
                url: iconUrl,
                state: 'checked',
                dataUrl: 'data:image/png;base64,' + btoa(String.fromCharCode(...bytes)),
              };
            } finally {
              bitmap.close();
            }
          }
        } catch (e) {
          if (iconUrl) out.iconPreview = { url: iconUrl, state: 'unknown', error: e.message };
        }
      }
      if (location.href !== expected) throw Error('The page changed');
      return out;
    },
    args: [s.url],
  });
  await current(s);
  if (!result?.result || result.documentId !== s.documentId) throw Error('The document changed');
  return result.result;
}
async function searchAllowed() {
  const { pagecheckSettings } = await chrome.storage.local.get('pagecheckSettings');
  if (
    !pagecheckSettings?.searchBadges ||
    !(await chrome.permissions.contains({
      origins: [PageCheckPublicData.GOOGLE],
    }))
  )
    throw Error('Search badges are disabled or access was revoked');
}
async function syncSearch() {
  let enabled = false;
  try {
    await searchAllowed();
    enabled = true;
  } catch {}
  const existing = await chrome.scripting.getRegisteredContentScripts({
    ids: ['pagecheck-search'],
  });
  const searchFiles = ['search-results.js', 'search-badges.js'];
  if (enabled && !existing.length)
    await chrome.scripting.registerContentScripts([
      {
        id: 'pagecheck-search',
        matches: ['https://www.google.com/search*'],
        js: searchFiles,
        runAt: 'document_idle',
        allFrames: false,
        persistAcrossSessions: true,
      },
    ]);
  if (enabled && existing.length && JSON.stringify(existing[0].js) !== JSON.stringify(searchFiles))
    await chrome.scripting.updateContentScripts([{ id: 'pagecheck-search', js: searchFiles }]);
  if (!enabled && existing.length)
    await chrome.scripting.unregisterContentScripts({ ids: ['pagecheck-search'] });
  return enabled;
}
async function configureSearch(enabled) {
  if (
    enabled &&
    !(await chrome.permissions.contains({
      origins: [PageCheckPublicData.GOOGLE],
    }))
  )
    throw Error('Allow Google search access first');
  const settings = (await chrome.storage.local.get('pagecheckSettings')).pagecheckSettings || {};
  await chrome.storage.local.set({
    pagecheckSettings: { ...settings, searchBadges: enabled === true },
  });
  try {
    await syncSearch();
  } catch (e) {
    await chrome.storage.local.set({ pagecheckSettings: { ...settings, searchBadges: false } });
    throw e;
  }
  // Also apply to already-open results, after explicit opt-in. Disabling tears down via storage change.
  if (enabled) {
    const tabs = await chrome.tabs.query({ url: ['https://www.google.com/search*'] });
    for (const tab of tabs.filter((t) => PageCheckPublicData.isGoogleSearch(t.url)))
      await chrome.scripting
        .executeScript({
          target: { tabId: tab.id },
          files: ['search-results.js', 'search-badges.js'],
        })
        .catch(() => {});
  }
  return { enabled: enabled === true };
}
async function searchLookup(m, sender) {
  if (
    sender.id !== chrome.runtime.id ||
    sender.frameId !== 0 ||
    !sender.tab?.id ||
    !sender.documentId ||
    !PageCheckPublicData.isGoogleSearch(sender.url)
  )
    throw Error('Unsupported search sender');
  const check = async () => {
    await searchAllowed();
    const tab = await chrome.tabs.get(sender.tab.id);
    if (tab.url !== sender.url) throw Error('Search page changed');
  };
  await check();
  const name = publicData.domain(m.host);
  const key = sender.tab.id + ':' + sender.documentId;
  if (!searchDocuments.has(key)) {
    if (searchDocuments.size >= 100) searchDocuments.delete(searchDocuments.keys().next().value);
    searchDocuments.set(key, new Set());
  }
  const names = searchDocuments.get(key);
  if (!names.has(name) && names.size >= 40) throw Error('Page lookup limit reached');
  names.add(name);
  if (m.type === 'search-rating') return domainRating.rating(publicData.domain(m.host), check);
  const [rank, registration] = await Promise.allSettled([
    publicData.tranco(m.host, check),
    publicData.registration(m.host, check),
  ]);
  await check();
  return {
    domain: name,
    rank: rank.status === 'fulfilled' ? rank.value : { error: rank.reason.message },
    registration:
      registration.status === 'fulfilled'
        ? registration.value
        : { error: registration.reason.message },
  };
}
async function handle(m, sender) {
  if (!m || typeof m !== 'object') return { error: 'Invalid message' };
  if (m.type === 'panel-bootstrap') return bootstrapPanel(m, sender);
  if (m.type === 'search-lookup' || m.type === 'search-rating') return searchLookup(m, sender);
  if (sender.id !== chrome.runtime.id || !sender.url?.startsWith(PANEL + '?'))
    return { error: 'Unsupported sender' };
  let parsed;
  try {
    parsed = new URL(sender.url);
  } catch {
    return { error: 'Invalid sender' };
  }
  if (parsed.searchParams.get('session') !== m.session) return { error: 'Invalid session' };
  const s = await session(m.session);
  if (sender.tab?.id && sender.tab.id !== s.tabId && sender.tab.url !== sender.url)
    return { error: 'Wrong tab' };
  if (m.type === 'ready') {
    s.ready = true;
    await save(s);
    return {
      audit: s.audit,
      tabId: s.tabId,
      version: PageCheckCore.VERSION,
      ui: s.ui || null,
      surface: s.surface || 'overlay',
      nativeClose: s.nativeClose || null,
      canClosePanel: typeof chrome.sidePanel.close === 'function',
    };
  }
  if (m.type === 'overlay') return presentOverlay(s, { ...m, senderUrl: sender.url });
  if (m.type === 'overlay-mounted') {
    if (s.surface !== 'overlay' || parsed.searchParams.get('surface') !== 'overlay')
      return { error: 'Wrong surface' };
    await current(s);
    s.overlayReady = true;
    await save(s);
    let nativeClose = null;
    if (s.overlayFromNative && typeof chrome.sidePanel.close === 'function') {
      try {
        nativeClose = await closeNativePanel(s);
      } catch (error) {
        nativeClose = { error: String(error.message).slice(0, 360) };
        s.nativeClose = nativeClose;
        await save(s);
      }
    }
    return { ok: true, nativeClose };
  }
  if (m.type === 'panel-width') {
    if (s.surface !== 'overlay' || ![360, 520].includes(m.width))
      return { error: 'Unsupported panel width' };
    await current(s);
    const [result] = await chrome.scripting.executeScript({
      target: { tabId: s.tabId, documentIds: s.documentId ? [s.documentId] : undefined },
      func: (id, width) => globalThis.OmniPageHost?.resize(id, width) === true,
      args: [s.id, m.width],
    });
    return { ok: result?.result === true };
  }
  if (m.type === 'dock') {
    await current(s);
    s.ui = panelState(m);
    s.surface = 'sidepanel';
    s.overlayAttempt = null;
    await save(s);
    await removeLegacyOverlay(s.tabId);
    chrome.runtime.sendMessage({ type: 'pagecheck-docked', session: s.id }).catch(() => {});
    return { ok: true };
  }
  if (m.type === 'refresh') {
    const r = await collect(s.tabId);
    s.audit = r.result;
    s.url = r.result.url;
    s.documentId = r.documentId;
    await save(s);
    return { audit: s.audit };
  }
  if (m.type === 'locate') {
    await current(s);
    return (
      await chrome.scripting.executeScript({
        target: { tabId: s.tabId, documentIds: s.documentId ? [s.documentId] : undefined },
        func: (id, token) => {
          const result = OmniPageCollector.locate(id);
          if (result.found) result.peeked = globalThis.OmniPageHost?.peek(token) === true;
          return result;
        },
        args: [String(m.id).slice(0, 40), s.id],
      })
    )[0]?.result;
  }
  if (m.type === 'close' || m.type === 'window') {
    await chrome.scripting
      .executeScript({
        target: { tabId: s.tabId },
        func: (id) => {
          const e = document.querySelector('[data-omni-pagecheck-host]');
          if (e?.getAttribute('data-omni-pagecheck-host') === id) {
            if (globalThis.OmniPageHost?.id === id) globalThis.OmniPageHost.destroy();
            else e.remove();
          }
        },
        args: [s.id],
      })
      .catch(() => {});
    if (m.type === 'close' && s.surface === 'sidepanel') {
      await closeNativePanel(s);
    }
    if (m.type === 'window')
      await chrome.windows.create({
        url: PANEL + '?session=' + s.id + '&window=1',
        type: 'popup',
        width: 1120,
        height: 850,
      });
    return { ok: true };
  }
  if (m.type === 'sidepanel') {
    await chrome.sidePanel.open({ tabId: s.tabId });
    return { ok: true };
  }
  if (m.type === 'public-checks') return publicChecks(s, m.kind);
  if (m.type === 'page-local-checks') return pageLocalChecks(s);
  if (m.type === 'social-image') return socialImage(s, m.key);
  if (m.type === 'provider') return provider(s, m.kind);
  if (m.type === 'search-config') return configureSearch(m.enabled === true);
  if (m.type === 'clear-public-cache') {
    await publicData.clear();
    await domainRating.clear();
    return { ok: true };
  }
  if (m.type?.startsWith('spotlight:'))
    return spotlight.handle(m, {
      ...sender,
      id: chrome.runtime.id,
      pageCheckTrusted: true,
      tab: { id: s.tabId },
      documentId: s.id,
    });
  throw Error('Unknown action');
}
chrome.runtime.onMessage.addListener((m, sender, respond) => {
  handle(m, sender)
    .then(respond)
    .catch((e) => respond({ error: e.message || 'Action unavailable' }));
  return true;
});
chrome.runtime.onStartup?.addListener(() => syncSearch().catch(() => {}));
chrome.runtime.onInstalled?.addListener(() => syncSearch().catch(() => {}));
chrome.permissions.onRemoved?.addListener(async () => {
  if (!(await syncSearch().catch(() => false))) {
    const settings = (await chrome.storage.local.get('pagecheckSettings')).pagecheckSettings || {};
    if (settings.searchBadges) await configureSearch(false).catch(() => {});
  }
});

const welcome=globalThis.FounderOmniWelcome.create({chrome,product:'pagecheck'});
chrome.runtime.onInstalled?.addListener(details=>{void welcome.installed(details).catch(()=>{});});
