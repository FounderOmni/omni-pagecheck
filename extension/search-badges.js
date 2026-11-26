/* Opt-in Google web results. No page text, search query, title or result path is sent. */
(async function () {
  'use strict';
  if (
    location.origin !== 'https://www.google.com' ||
    location.pathname !== '/search' ||
    window.top !== window
  )
    return;
  const { pagecheckSettings } = await chrome.storage.local.get('pagecheckSettings');
  if (!pagecheckSettings?.searchBadges) return;
  if (globalThis.OmniPageSearchBadges?.version === 4) return;
  try {
    globalThis.OmniPageSearchBadges?.destroy();
  } catch {}
  const rows = new Set(),
    byHeading = new WeakMap(),
    queue = [],
    lookups = new Map();
  let active = 0,
    stopped = false,
    timer;
  const make = (tag, text = '') => {
    const n = document.createElement(tag);
    n.textContent = text;
    return n;
  };
  function resultTarget(anchor) {
    const cite = anchor?.querySelector('cite');
    return anchor
      ? PageCheckSearchResults.target(
          anchor.getAttribute('href') || anchor.href,
          cite?.innerText || '',
        )
      : null;
  }
  function resultHost(anchor) {
    return resultTarget(anchor)?.host || null;
  }
  function providerLink(text, url) {
    const a = make('a', text);
    const u = new URL(url);
    if (u.protocol === 'https:') {
      a.href = u.href;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
    }
    return a;
  }
  function draw(row, data) {
    row.data = data;
    if (stopped || !row.host.isConnected) return;
    const latest = data.rank?.ranks?.[0],
      registered = data.registration?.registered;
    const rank = latest
      ? 'Tranco #' + latest.rank.toLocaleString('en-US')
      : data.rank?.error
        ? 'Tranco unavailable'
        : 'Tranco unlisted';
    const created = registered
      ? (data.registration.domain !== data.domain ? 'Parent domain created ' : 'Created ') +
        registered.slice(0, 10)
      : 'Created unknown';
    row.label.textContent =
      'Omni PageCheck · ' +
      rank +
      ' · ' +
      created +
      (row.rating?.score !== undefined
        ? ' · DR ' +
          new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 }).format(row.rating.score)
        : row.rating
          ? ' · DR unavailable'
          : ' · DR…');
    row.credit.hidden = row.rating?.score === undefined;
    row.detail.replaceChildren(
      make('strong', data.domain),
      make(
        'p',
        'A relative domain popularity rank: smaller numbers are better. This is not a Google search position or monthly visits. A missing rank is not zero traffic. Domain creation is a registration date, not website launch.',
      ),
    );
    row.detail.append(
      make('p', 'Domain rank source: Tranco. Lower numbers mean a higher relative position.'),
    );
    if (row.rating?.score !== undefined)
      row.detail.append(
        make(
          'p',
          'DR source: Ahrefs (DR3). Backlink-profile strength, 0–100 (higher is stronger). Queried domain: ' +
            row.rating.domain +
            ' · Checked ' +
            new Date(row.rating.checkedAt).toLocaleString(),
        ),
      );
    else if (row.rating?.error)
      row.detail.append(make('p', 'DR: ' + row.rating.error + '. No substitute score is shown.'));
    if (row.domainSource === 'displayed-url')
      row.detail.append(
        make(
          'p',
          'Domain read from the result’s displayed URL. The encoded Google redirect was not followed.',
        ),
      );
    if (latest)
      row.detail.append(make('p', 'Rank date: ' + latest.date + ' · Queried: ' + data.rank.host));
    if (data.rank?.source) row.detail.append(providerLink('Tranco ↗', data.rank.source));
    if (data.registration?.domain)
      row.detail.append(make('p', 'Registered domain: ' + data.registration.domain));
    if (data.registration?.source)
      row.detail.append(providerLink('RDAP source ↗', data.registration.source));
    const checked = data.rank?.checkedAt || data.registration?.checkedAt;
    if (checked) row.detail.append(make('p', 'Checked: ' + new Date(checked).toLocaleString()));
    if (data.rank?.error || data.registration?.error)
      row.detail.append(
        make(
          'p',
          'Some data could not be read. The provider may be unavailable, rate limited, or restrict browser access.',
        ),
      );
    row.detail.append(make('p', 'Manage or turn off in Omni PageCheck → Settings.'));
  }
  async function pump() {
    if (stopped) return;
    while (active < 2 && queue.length) {
      const row = queue.shift();
      if (!row.host.isConnected) continue;
      active++;
      let task = lookups.get(row.name);
      if (!task) {
        task = chrome.runtime.sendMessage({ type: 'search-lookup', host: row.name });
        lookups.set(row.name, task);
      }
      let ratingTask = lookups.get('rating:' + row.name);
      if (!ratingTask) {
        ratingTask = chrome.runtime.sendMessage({ type: 'search-rating', host: row.name });
        lookups.set('rating:' + row.name, ratingTask);
      }
      ratingTask
        .then((value) => {
          row.rating = value?.error ? { error: value.error } : value;
          if (row.data) draw(row, row.data);
        })
        .catch(() => {
          row.rating = { error: 'Lookup unavailable' };
          if (row.data) draw(row, row.data);
        });
      task
        .then((data) => {
          if (data?.error) throw Error(data.error);
          draw(row, data);
        })
        .catch(() =>
          draw(row, { domain: row.name, rank: { error: true }, registration: { error: true } }),
        )
        .finally(() => {
          active--;
          pump();
        });
    }
  }
  const visible = new IntersectionObserver(
    (entries) => {
      for (const e of entries)
        if (e.isIntersecting) {
          const row = [...rows].find((r) => r.host === e.target);
          if (row && !row.queued) {
            row.queued = true;
            queue.push(row);
            visible.unobserve(e.target);
          }
        }
      pump();
    },
    { threshold: 0 },
  );
  function scan() {
    if (stopped) return;
    for (const row of rows)
      if (
        !row.heading.isConnected ||
        !row.host.isConnected ||
        resultHost(row.anchor) !== row.name
      ) {
        row.host.remove();
        visible.unobserve(row.host);
        byHeading.delete(row.heading);
        rows.delete(row);
      }
    for (const heading of document.querySelectorAll('#search a h3')) {
      if (rows.size >= 40) break;
      if (byHeading.has(heading)) continue;
      const anchor = heading.closest('a'),
        target = resultTarget(anchor),
        name = target?.host;
      if (
        !name ||
        heading.closest('[data-text-ad], [data-ad], .uEierd, #tads, #tadsb, [aria-label="Ads"]')
      )
        continue;
      const host = make('div');
      host.setAttribute('data-omni-search-badge', '');
      const shadow = host.attachShadow({ mode: 'open' }),
        style = make('style');
      style.textContent = `:host{all:initial;display:block;margin:5px 0 10px;max-width:600px;color-scheme:light dark}*{box-sizing:border-box}details{font:12px/1.5 system-ui,sans-serif;color:#3a5b49}summary{display:inline-flex;align-items:center;gap:6px;list-style:none;cursor:pointer;padding:3px 9px;background:#f1f6f2;border:1px solid #d9e5dc;border-radius:6px}summary{max-width:100%;width:max-content}summary>span{min-width:0;overflow-wrap:anywhere}summary>svg{width:16px;height:16px;flex:none;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}summary::-webkit-details-marker{display:none}summary:after{content:'⌄';font-size:13px}summary:focus-visible,a:focus-visible{outline:2px solid #347a50;outline-offset:3px}.dr-credit{display:inline;font:11px/1.4 system-ui,sans-serif;margin:0;flex:none;white-space:nowrap;color:inherit;text-underline-offset:2px}.dr-credit[hidden]{display:none}.detail{padding:10px 12px;border:1px solid #d9e5dc;border-radius:8px;max-width:480px;margin-top:5px;background:#fff}p{margin:5px 0}a{color:inherit;text-decoration:underline;margin-right:12px}@media(prefers-color-scheme:dark){details{color:#b7d9c3}summary{background:#192a21;border-color:#395342}.detail{background:#142019;border-color:#395342}}`;
      const details = make('details'),
        summary = make('summary'),
        label = make('span', 'Omni PageCheck · Checking domain…'),
        detail = make('div');
      const mark = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      mark.setAttribute('viewBox', '0 0 24 24');
      mark.setAttribute('aria-hidden', 'true');
      const path = document.createElementNS(mark.namespaceURI, 'path');
      path.setAttribute('d', 'M17 10.5a6.5 6.5 0 1 1-13 0a6.5 6.5 0 0 1 13 0 M15.5 15.5L21 21');
      mark.append(path);
      summary.append(mark, label);
      detail.className = 'detail';
      detail.textContent =
        'Only this result hostname is queried. No search query or page text is sent.';
      details.append(summary, detail);
      const credit = providerLink('Domain Rating by Ahrefs', 'https://ahrefs.com/');
      credit.className = 'dr-credit';
      credit.hidden = true;
      credit.addEventListener('click', (event) => event.stopPropagation());
      summary.append(credit);
      shadow.append(style, details);
      // Google can flip its inline title wrapper vertically and compensate only
      // the anchor. Keep our UI outside that wrapper, below the full result.
      const result = anchor.closest('.tF2Cxc, .g, article');
      if (result && result.querySelectorAll('a h3').length === 1) result.append(host);
      else (anchor.closest('.yuRUbf') || anchor).insertAdjacentElement('afterend', host);
      const row = {
        heading,
        anchor,
        name,
        domainSource: target.source,
        host,
        summary,
        label,
        detail,
        credit,
        queued: false,
      };
      rows.add(row);
      byHeading.set(heading, row);
      visible.observe(host);
    }
  }
  const changes = new MutationObserver(() => {
    clearTimeout(timer);
    timer = setTimeout(scan, 200);
  });
  function storageChanged(change, area) {
    if (
      area === 'local' &&
      change.pagecheckSettings &&
      !change.pagecheckSettings.newValue?.searchBadges
    )
      destroy();
  }
  function destroy() {
    stopped = true;
    clearTimeout(timer);
    changes.disconnect();
    visible.disconnect();
    queue.length = 0;
    for (const row of rows) row.host.remove();
    rows.clear();
    chrome.storage.onChanged.removeListener(storageChanged);
    delete globalThis.OmniPageSearchBadges;
  }
  globalThis.OmniPageSearchBadges = { version: 4, destroy };
  chrome.storage.onChanged.addListener(storageChanged);
  changes.observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    characterData: true,
    attributeFilter: ['href'],
  });
  scan();
})();
