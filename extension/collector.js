/* Runs in Chrome's isolated world, only after an explicit toolbar/audit action. */
(function () {
  'use strict';
  const own = '[data-omni-pagecheck-host]';
  let registry = new Map();
  function collect() {
    registry = new Map();
    let counter = 0;
    const remember = (e) => {
      const id = 'e' + ++counter;
      registry.set(id, e);
      return id;
    };
    const clean = (s, max = 2000) =>
      String(s || '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, max);
    const all = (selector, limit = 5000) =>
      [...document.querySelectorAll(selector)].filter((e) => !e.closest(own)).slice(0, limit);
    const resolve = (v) => {
      if (String(v).length > 8000) return '';
      try {
        const u = new URL(v, document.baseURI);
        return ['http:', 'https:'].includes(u.protocol) && !u.username && !u.password ? u.href : '';
      } catch {
        return '';
      }
    };
    const metas = all('meta', 1000).map((e) => ({
      key: clean(e.getAttribute('name') || e.getAttribute('property'), 200).toLowerCase(),
      value: clean(e.content, 5000),
    }));
    const meta = (name) => metas.find((x) => x.key === name)?.value || '';
    const hidden = (e) => {
      if (
        e.closest(
          'script,style,noscript,template,svg,input,textarea,select,[contenteditable],' + own,
        ) ||
        e.closest('[hidden],[aria-hidden="true"]')
      )
        return true;
      const s = getComputedStyle(e);
      return s.display === 'none' || s.visibility === 'hidden';
    };
    const chunks = [];
    let length = 0,
      visited = 0;
    const walker = document.createTreeWalker(
      document.body || document.documentElement,
      NodeFilter.SHOW_TEXT,
      {
        acceptNode(n) {
          if (!n.parentElement || hidden(n.parentElement) || !n.nodeValue.trim())
            return NodeFilter.FILTER_REJECT;
          return NodeFilter.FILTER_ACCEPT;
        },
      },
    );
    while (length < 500000 && visited < 50000) {
      const n = walker.nextNode();
      if (!n) break;
      visited++;
      const t = clean(n.nodeValue, 10000);
      chunks.push(t);
      length += t.length;
    }
    const text = chunks.join(' ').slice(0, 500000),
      lang = document.documentElement.lang || '';
    const headings = all('h1,h2,h3,h4,h5,h6')
      .filter((e) => !hidden(e))
      .map((e) => ({ id: remember(e), level: +e.tagName.slice(1), text: clean(e.textContent) }));
    let thumbnailAttempts = 0,
      thumbnailBytes = 0;
    const thumbnail = (e) => {
      if (
        thumbnailAttempts >= 128 ||
        thumbnailBytes >= 256000 ||
        !e.complete ||
        !e.naturalWidth ||
        !e.naturalHeight
      )
        return null;
      thumbnailAttempts++;
      try {
        const canvas = document.createElement('canvas');
        const scale = Math.min(1, 96 / e.naturalWidth, 72 / e.naturalHeight);
        canvas.width = Math.max(1, Math.round(e.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(e.naturalHeight * scale));
        canvas.getContext('2d').drawImage(e, 0, 0, canvas.width, canvas.height);
        const data = canvas.toDataURL('image/png');
        if (data.length > 16000 || thumbnailBytes + data.length > 256000) return null;
        thumbnailBytes += data.length;
        return data;
      } catch {
        return null;
      } // Cross-origin pixels remain protected.
    };
    const images = all('img').map((e) => ({
      id: remember(e),
      src:
        e.currentSrc || e.getAttribute('src') || e.getAttribute('data-src')
          ? resolve(e.currentSrc || e.getAttribute('src') || e.getAttribute('data-src'))
          : '',
      alt: e.hasAttribute('alt') ? clean(e.getAttribute('alt')) : null,
      title: clean(e.title),
      width: e.naturalWidth,
      height: e.naturalHeight,
      renderWidth: Math.round(e.getBoundingClientRect().width),
      renderHeight: Math.round(e.getBoundingClientRect().height),
      loading: e.loading || 'eager',
      state: e.complete ? (e.naturalWidth ? 'loaded' : 'unavailable') : 'pending',
      srcset: clean(e.getAttribute('srcset'), 3000),
      thumbnail: thumbnail(e),
    }));
    const links = all('a[href],area[href]').map((e) => {
      const raw = e.getAttribute('href') || '',
        href = resolve(raw),
        rel = (e.getAttribute('rel') || '').toLowerCase().split(/\s+/).filter(Boolean);
      let kind = 'other';
      if (href) kind = new URL(href).hostname === location.hostname ? 'internal' : 'external';
      return {
        id: remember(e),
        href: href || raw.slice(0, 3000),
        text: clean(
          e.textContent || e.getAttribute('aria-label') || e.querySelector('img')?.alt || '',
          500,
        ),
        kind,
        rel,
        target: clean(e.getAttribute('target'), 100),
        citationCandidate:
          !hidden(e) &&
          !e.closest('nav,header,footer,[role="navigation"]') &&
          Boolean(
            e.closest('cite,blockquote') ||
              (e.closest('p,li') &&
                clean(e.closest('p,li').textContent, 1000).length >= 80 &&
                clean(e.textContent, 500).length >= 6),
          ),
      };
    });
    const schemas = all('script[type]', 1000)
      .filter((e) => e.type.toLowerCase().split(';')[0].trim() === 'application/ld+json')
      .slice(0, 100)
      .map((e) => {
        const raw = (e.textContent || '').slice(0, 100000);
        if ((e.textContent || '').length > 100000)
          return {
            id: remember(e),
            raw: '',
            valid: false,
            error: 'Block exceeds 100 KB analysis limit',
            types: [],
          };
        try {
          const data = JSON.parse(raw);
          return { id: remember(e), raw, valid: true, types: PageCheckCore.schemaTypes(data) };
        } catch (error) {
          return { id: remember(e), raw, valid: false, error: String(error.message), types: [] };
        }
      });
    const nav = performance.getEntriesByType('navigation')[0];
    const timing = nav
      ? {
          ttfb: Math.max(0, nav.responseStart - nav.requestStart),
          domContentLoaded: nav.domContentLoadedEventEnd,
          load: nav.loadEventEnd,
          transferSize: nav.transferSize,
          protocol: nav.nextHopProtocol,
        }
      : null;
    const ads = [];
    for (const e of all(
      'script[src],ins[data-ad-client],meta[name="google-adsense-account"]',
      2000,
    )) {
      const source = e.getAttribute('src') || e.getAttribute('data-ad-client') || e.content || '';
      const ids = source.match(/(?:ca-)?pub-\d{10,20}/g) || [];
      for (const publisher of ids)
        ads.push({ publisher: publisher.replace(/^ca-/, ''), evidence: clean(source, 1000) });
    }
    const counts = {
      headings: document.querySelectorAll('h1,h2,h3,h4,h5,h6').length,
      images: document.images.length,
      links: document.querySelectorAll('a[href],area[href]').length,
    };
    return {
      schemaVersion: 1,
      url: location.href,
      base: document.baseURI,
      hostname: location.hostname,
      capturedAt: new Date().toISOString(),
      title: clean(document.title, 5000),
      description: meta('description'),
      keywords: meta('keywords'),
      lang,
      charset: document.characterSet,
      viewport: meta('viewport'),
      canonicals: all('link[rel~="canonical"]', 100).map((e) => resolve(e.getAttribute('href'))),
      favicons: all('link[rel~="icon"]', 20)
        .map((e) => resolve(e.getAttribute('href')))
        .filter(Boolean),
      robots: metas
        .filter((x) => ['robots', 'googlebot', 'bingbot'].includes(x.key))
        .map((x) => x.key + ': ' + x.value),
      social: metas.filter((x) => x.key.startsWith('og:') || x.key.startsWith('twitter:')),
      author: meta('author'),
      dates: all('time[datetime]', 100)
        .map((e) => clean(e.dateTime, 100))
        .concat(
          metas
            .filter((x) => /published_time|modified_time|datepublished|datemodified/.test(x.key))
            .map((x) => x.value),
        ),
      headings,
      images,
      links,
      schemas,
      hreflangs: all('link[rel~="alternate"][hreflang]', 200).map((e) => ({
        lang: e.hreflang,
        url: resolve(e.getAttribute('href')),
      })),
      text,
      wordCount: PageCheckCore.words(text, lang).length,
      listCount: all('ul,ol').length,
      tableCount: all('table').length,
      microdata: all('[itemscope]').length,
      rdfa: all('[typeof]').length,
      ads: [...new Map(ads.map((x) => [x.publisher, x])).values()],
      analytics: all('script[src]', 2000)
        .filter((e) => /googletagmanager\.com|google-analytics\.com/.test(e.src))
        .map((e) => clean(e.src, 500)),
      timing,
      counts,
      truncated:
        length >= 500000 ||
        visited >= 50000 ||
        Object.entries(counts).some(([key, value]) => value > 5000),
      scope:
        'Rendered top-level document. Cross-origin frames and closed shadow roots are not inspected. Form values and editable content are excluded.',
    };
  }
  function locate(id) {
    const e = registry.get(id);
    if (!e?.isConnected) return { found: false };
    e.scrollIntoView({
      block: 'center',
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    });
    const old = e.style.getPropertyValue('outline'),
      priority = e.style.getPropertyPriority('outline');
    e.style.setProperty('outline', '3px dashed #16a16b', 'important');
    setTimeout(() => {
      if (
        e.style.getPropertyValue('outline') === 'rgb(22, 161, 107) dashed 3px' ||
        e.style.getPropertyValue('outline') === '3px dashed rgb(22, 161, 107)'
      ) {
        if (old) e.style.setProperty('outline', old, priority);
        else e.style.removeProperty('outline');
      }
    }, 2500);
    return { found: true };
  }
  globalThis.OmniPageCollector = { collect, locate };
})();
