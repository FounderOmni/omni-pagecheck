'use strict';
const $ = (id) => document.getElementById(id),
  C = PageCheckCore;
const localization = PageCheckI18n.attach(document);
const paths = {
  overview: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  traffic: 'M3 18l6-6 4 3 8-11 M15 4h6v6',
  adsense: 'M4 20l8-16 8 16 M7 14h10',
  issues: 'M12 3l10 18H2z M12 9v5 M12 17h.01',
  geo: 'M12 3l2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5z',
  serp: 'M3 4h18v16H3z M3 9h18 M6 6.5h.01 M9 6.5h.01 M6 12h7 M6 16h10',
  density:
    'M3 3v18h18 M7 16h.01 M7 10h.01 M7 5h.01 M12 18h.01 M12 13h.01 M12 7h.01 M17 17h.01 M17 10h.01 M21 14h.01',
  headings: 'M5 4v16 M19 4v16 M5 12h14',
  images: 'M3 3h18v18H3z M3 16l5-5 5 5 3-3 5 5 M16 7h.01',
  links: 'M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-2 2 M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l2-2',
  social:
    'M18 3a3 3 0 1 0 0 6a3 3 0 0 0 0-6 M6 9a3 3 0 1 0 0 6a3 3 0 0 0 0-6 M18 15a3 3 0 1 0 0 6a3 3 0 0 0 0-6 M9 10l6-3 M9 14l6 3',
  hreflangs: 'M3 5h12 M9 3v2 M5 5c1 6 5 8 9 9 M13 5c-1 6-5 8-10 10 M13 21l4-10 4 10 M15 17h4',
  structured: 'M8 4H5v6l-3 2 3 2v6h3 M16 4h3v6l3 2-3 2v6h-3 M10 10l-2 2 2 2 M14 10l2 2-2 2',
  whois:
    'M12 2a10 10 0 1 0 0 20a10 10 0 0 0 0-20 M2 12h20 M12 2c6 5 6 15 0 20 M12 2c-6 5-6 15 0 20',
  settings:
    'M12 8a4 4 0 1 0 0 8a4 4 0 0 0 0-8 M12 2v3 M12 19v3 M2 12h3 M19 12h3 M5 5l2 2 M17 17l2 2 M5 19l2-2 M17 7l2-2',
  share: 'M12 16V3 M7 8l5-5 5 5 M5 12H3v9h18v-9h-2',
  refresh: 'M3 12a9 9 0 1 0 9-9c-2.8 0-5.5 1.1-7.5 3L3 8 M3 3v5h5',
  overlay: 'M5 4h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z M15 4v16',
  wide: 'M14 3h7v7 M21 3l-9 9 M10 3H3v18h18v-7',
  sidepanel: 'M5 4h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z M15 4v16',
  narrow: 'M3 9h6V3 M9 9L3 3 M21 15h-6v6 M15 15l6 6',
  theme: 'M20 14a9 9 0 0 1-10-10a9 9 0 1 0 10 10',
  close: 'M6 6l12 12 M6 18L18 6',
  chevronDown: 'M6 9l6 6 6-6',
  chevronUp: 'M6 15l6-6 6 6',
  locate: 'M4 4h7 M4 4v7 M4 4l10 10 M17 10v10H7v-3',
  checkCircle: 'M22 12a10 10 0 1 1-20 0a10 10 0 0 1 20 0 M7 12l3 3 7-7',
  alertCircle: 'M22 12a10 10 0 1 1-20 0a10 10 0 0 1 20 0 M12 6v7 M12 17h.01',
  infoCircle: 'M22 12a10 10 0 1 1-20 0a10 10 0 0 1 20 0 M12 11v6 M12 7h.01',
};
function icon(name) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24');
  s.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS(s.namespaceURI, 'path');
  p.setAttribute('d', paths[name] || paths.overview);
  s.append(p);
  if (name === 'overlay' || name === 'sidepanel') s.classList.add('layout-mode-icon');
  if (name === 'sidepanel') {
    const pane = document.createElementNS(s.namespaceURI, 'path');
    pane.setAttribute('d', 'M15 5h4a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1h-4z');
    pane.classList.add('layout-pane');
    s.append(pane);
  }
  return s;
}
function el(tag, text = '', cls = '') {
  const n = document.createElement(tag);
  if (text !== null && text !== undefined) n.textContent = String(text);
  if (cls) n.className = cls;
  return n;
}
function append(parent, ...children) {
  for (const x of children.flat())
    if (x !== null && x !== undefined)
      parent.append(typeof x === 'string' ? document.createTextNode(x) : x);
  return parent;
}
function button(text, fn, cls = '') {
  const b = el('button', text, cls);
  b.addEventListener('click', fn);
  return b;
}
function link(text, url) {
  const a = el('a', text),
    safe = C.safeUrl(url);
  if (safe) {
    a.href = safe;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
  }
  return a;
}
function card(title, ...nodes) {
  const c = el('section', '', 'card');
  if (title) {
    const heading = el('h2', title);
    heading.ariaLabel = title;
    const key = {
      'SEO checks': 'issues',
      'Try a snippet': 'serp',
      'Search results preview': 'serp',
      'Explore indexation': 'indexation',
      'Sharing preview': 'social',
      'Open Graph': 'opengraph',
      'X Cards': 'xcards',
      'Scope of this check': 'hreflangs',
      'Validation boundary': 'structured',
      'Domain registration · RDAP': 'created',
      'DNS · Google Public DNS': 'dns',
      'Public ads.txt': 'adstxt',
      'Domain popularity': 'popularity',
    }[title];
    if (key) heading.append(helpButton(key));
    c.append(heading);
  }
  append(c, nodes);
  return c;
}
function badge(state) {
  const n = el('span', '', 'state ' + state);
  append(
    n,
    icon(
      state === 'pass'
        ? 'checkCircle'
        : ['warn', 'fail', 'advice'].includes(state)
          ? 'alertCircle'
          : 'infoCircle',
    ),
    {
      pass: 'Passed',
      advice: 'Suggestion',
      warn: 'Review',
      fail: 'Issue',
      unknown: 'Not checked',
      optional: 'Optional here',
    }[state] || state,
  );
  return n;
}
const tabs = [
  ['overview', 'Overview', 'A clear picture of the page you’re looking at.'],
  ['traffic', 'Domain rank', 'A daily relative domain rank, with dates and a clear source.'],
  ['adsense', 'AdSense', 'Google AdSense publisher IDs observed on this page.'],
  ['issues', 'Issues', 'Evidence, context and practical next steps.'],
  ['geo', 'GEO readiness', 'A transparent checklist for readable, attributable content.'],
  ['serp', 'SERP preview', 'Try your search snippet before you change the page.'],
  ['density', 'Density', 'Explore repeated words and phrases in rendered text.'],
  ['headings', 'Headings', 'Follow the outline. Find any heading on the page.'],
  ['images', 'Images', 'Inspect alt text, dimensions and loading evidence.'],
  ['links', 'Links', 'Understand where this page sends people.'],
  ['social', 'Social', 'Open Graph and X / Twitter sharing metadata.'],
  ['hreflangs', 'Hreflangs', 'Review language alternatives and obvious conflicts.'],
  ['structured', 'Structured data', 'Inspect syntax and types without executing page code.'],
  ['whois', 'Whois / DNS', 'Free public domain registration and DNS checks.'],
  ['settings', 'Settings', 'Your audit preferences, stored on this device.'],
];
let audit = null,
  analysis = null,
  remote = {},
  active = 'overview',
  settings = {
    language: 'auto',
    theme: 'auto',
    spotlightHidden: false,
    defaultTab: 'overview',
    searchBadges: false,
    searchBadgesPromptDismissed: false,
  },
  currentCSV = [],
  panelSwitchStatus = null,
  imageFilter = '',
  comparison = null,
  pageType = 'auto',
  rankPeriod = 30,
  spotlightView = null,
  profileControl = null;
const session = new URLSearchParams(location.search).get('session');
async function send(message) {
  const result = await chrome.runtime.sendMessage({ ...message, session });
  if (result?.error) throw Error(result.error);
  return result;
}
function notice(text, error = false) {
  $('notice').hidden = false;
  $('notice').textContent = text;
  $('notice').classList.toggle('error', error);
}
async function saveSettings(change) {
  const current = (await chrome.storage.local.get('pagecheckSettings')).pagecheckSettings || {};
  await chrome.storage.local.set({ pagecheckSettings: { ...current, ...change } });
}
function theme() {
  const mode =
    settings.theme === 'auto'
      ? matchMedia('(prefers-color-scheme: dark)').matches
        ? 'dark'
        : 'light'
      : settings.theme;
  document.documentElement.dataset.theme = mode;
  $('theme').setAttribute('aria-pressed', String(mode === 'dark'));
  $('theme').title = mode === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';
}
function refreshAnalysis() {
  analysis = C.analyze(audit, remote, { pageType });
}
function stats(items) {
  return append(
    el('div', '', 'stats'),
    items.map(([label, value, note]) =>
      append(
        el('div', '', 'stat'),
        el('small', label),
        append(el('strong'), value),
        el('span', note || ''),
      ),
    ),
  );
}
function metadata(rows) {
  return append(
    el('div'),
    rows.map(([label, value, note]) =>
      append(
        el('div', '', 'meta-row'),
        el('span', label),
        append(
          el('div'),
          value ||
            Object.assign(el('span', 'N/A', 'missing-value'), {
              title: 'Not declared in the inspected document',
            }),
          note ? el('small', note) : null,
        ),
      ),
    ),
  );
}
function overviewMetadata(rows) {
  const t = el('table', '', 'overview-meta');
  t.setAttribute('aria-label', 'Page identity');
  const body = el('tbody');
  for (const [label, value, note] of rows) {
    const header = el('th', label);
    header.scope = 'row';
    body.append(
      append(
        el('tr'),
        header,
        append(
          el('td'),
          value ||
            Object.assign(el('span', 'N/A', 'missing-value'), {
              title: 'Not declared in the inspected document',
            }),
          note ? el('small', note) : null,
        ),
      ),
    );
  }
  return append(t, body);
}
function overviewCounts(headers, values, label) {
  const t = el('table', '', 'overview-counts');
  t.setAttribute('aria-label', label);
  t.append(
    append(
      el('thead'),
      append(
        el('tr'),
        headers.map((h) => Object.assign(el('th', h), { scope: 'col' })),
      ),
    ),
  );
  t.append(
    append(
      el('tbody'),
      append(
        el('tr'),
        values.map((v) => el('td', v)),
      ),
    ),
  );
  return t;
}
function locate(id) {
  return button(
    'Locate',
    async () => {
      try {
        const r = await send({ type: 'locate', id });
        notice(
          r?.found
            ? 'Located and highlighted on the original page.'
            : 'That element is no longer present. Refresh the audit.',
          !r?.found,
        );
      } catch (e) {
        notice(e.message, true);
      }
    },
    'row-action',
  );
}
function empty(title, detail) {
  return append(el('div', '', 'empty'), icon(active), el('h2', title), el('p', detail));
}
function checks(rows) {
  const list = el('div');
  for (const c of rows) {
    const info = append(
      el('div', '', 'check-copy'),
      append(
        el('div', '', 'check-title'),
        el('strong', c.title),
        helpButton('seo-' + c.id, [c.title, c.fix || c.evidence, PageCheckHelp.issues[2]]),
      ),
      el('p', c.evidence),
    );
    const mark = icon(
      c.state === 'pass'
        ? 'checkCircle'
        : ['fail', 'warn', 'advice'].includes(c.state)
          ? 'alertCircle'
          : 'infoCircle',
    );
    mark.classList.add('seo-check-icon');
    if (c.id === 'alt' || c.id === 'alt-empty')
      info.append(
        button(
          'Review images',
          () => {
            imageFilter = c.id === 'alt-empty' ? 'empty' : 'missing';
            selectTab('images');
          },
          'row-action',
        ),
      );
    if (c.fix) {
      const d = el('details');
      append(d, el('summary', 'Why / what to do'), el('p', c.fix));
      info.append(d);
    }
    append(
      list,
      append(
        el('div', '', 'check ' + c.state),
        mark,
        info,
        badge(c.state),
        c.nodeId ? locate(c.nodeId) : null,
      ),
    );
  }
  return list;
}
function table(
  headers,
  rows,
  {
    search = true,
    filters = [],
    getText = (r) => r.join(' '),
    cells = (r) => r,
    exportRows = (r) => r,
    exportHeaders = headers,
    stack = headers.length > 3 || active === 'hreflangs',
    renderers = null,
    defaultMode = null,
    queryValue = '',
    initialFilter = '',
    onFilter = null,
    filterLayout = '',
    headerHelp = {},
  } = {},
) {
  const wrap = el('div', '', 'report-table report-table-' + active),
    tools = el('div', '', 'tools'),
    container = el('div'),
    summary = el('div', '', 'table-summary');
  let query = queryValue.toLowerCase(),
    filter = initialFilter,
    limit = 100,
    mode = defaultMode || Object.keys(renderers || {})[0],
    exportData = [];
  const modeButtons = [];
  const modes = el('div', '', 'report-modes');
  if (renderers) {
    modes.setAttribute('role', 'group');
    modes.ariaLabel = 'Report layout';
    for (const label of Object.keys(renderers)) {
      const b = button(
        label,
        () => {
          mode = label;
          draw();
        },
        'row-action',
      );
      b.dataset.mode = label;
      modeButtons.push(b);
      modes.append(b);
    }
  }
  const filterChips = el('div', '', 'report-filters' + (filterLayout ? ' ' + filterLayout : ''));
  filterChips.setAttribute('role', 'group');
  filterChips.ariaLabel = 'Report categories';
  const matches = (r, value) =>
    !value ||
    value === 'all' ||
    (typeof r.match === 'function' ? r.match(value) : r._filters?.includes(value));
  const input = el('input');
  input.type = 'search';
  input.placeholder = 'Search this report…';
  input.ariaLabel = 'Search this report';
  input.value = queryValue;
  if (search) {
    tools.append(input);
    input.addEventListener('input', () => {
      query = input.value.toLowerCase();
      limit = 100;
      draw();
    });
  }
  const copy = button(
    'Copy CSV',
    async () => {
      try {
        await navigator.clipboard.writeText(C.csv(exportData));
        notice('Copied report table.');
      } catch {
        download('csv', C.csv(exportData), 'text/csv');
      }
    },
    'row-action',
  );
  tools.append(copy);
  for (const [value, label] of filters) {
    const count = rows.filter((r) => matches(r, value)).length;
    const chip = button(
      '',
      () => {
        filter = value;
        onFilter?.(value);
        limit = 100;
        draw();
      },
      'report-filter',
    );
    chip.dataset.filter = value;
    chip.ariaLabel = label + ': ' + count;
    chip.append(el('span', label), el('b', String(count)));
    filterChips.append(chip);
  }
  append(
    wrap,
    renderers ? modes : null,
    filters.length ? filterChips : null,
    tools,
    container,
    summary,
  );
  function draw() {
    const filtered = rows.filter(
      (r) => (!query || getText(r).toLowerCase().includes(query)) && matches(r, filter),
    );
    for (const chip of filterChips.children)
      chip.setAttribute('aria-pressed', String(chip.dataset.filter === (filter || 'all')));
    exportData = [exportHeaders, ...filtered.map(exportRows)];
    currentCSV = exportData;
    for (const b of modeButtons) b.setAttribute('aria-pressed', String(b.dataset.mode === mode));
    let presentation;
    if (renderers?.[mode]) presentation = renderers[mode](filtered.slice(0, limit));
    else {
      const t = el('table', '', 'data-table' + (stack ? ' stack-table' : ''));
      t.setAttribute('role', 'table');
      t.append(
        append(
          el('thead'),
          append(
            el('tr'),
            headers.map((h) => {
              const th = Object.assign(el('th'), { scope: 'col' });
              th.append(el('span', h));
              if (headerHelp[h]) th.append(helpButton('column-' + h, headerHelp[h]));
              return th;
            }),
          ),
        ),
      );
      const body = el('tbody');
      for (const r of filtered.slice(0, limit))
        body.append(
          append(
            el('tr'),
            cells(r).map((v, i) => {
              const cell = append(el('td'), v);
              cell.dataset.label = headers[i] || '';
              return cell;
            }),
          ),
        );
      if (!filtered.length) {
        const cell = el(
          'td',
          query || (filter && filter !== 'all')
            ? 'No matching rows. Try another category or search.'
            : 'No items observed on this page.',
        );
        cell.colSpan = headers.length;
        body.append(append(el('tr'), cell));
      }
      t.append(body);
      presentation = append(el('div', '', 'table-wrap'), t);
    }
    container.replaceChildren(presentation);
    summary.replaceChildren(
      el(
        'span',
        Math.min(limit, filtered.length) +
          ' of ' +
          filtered.length +
          ' matching · ' +
          rows.length +
          ' total',
      ),
    );
    if (filtered.length > limit)
      summary.append(
        button(
          'Show 100 more',
          () => {
            limit += 100;
            draw();
          },
          'row-action',
        ),
      );
  }
  draw();
  return wrap;
}
function chartRanks(history) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const width = Math.max(
    150,
    Math.round(document.querySelector('.report').clientWidth - (innerWidth <= 620 ? 44 : 76)),
  );
  svg.setAttribute('viewBox', '0 0 ' + width + ' 240');
  svg.classList.add('spark', 'rank-chart');
  svg.setAttribute('role', 'img');
  svg.setAttribute(
    'aria-label',
    'Popularity ranking from ' +
      history.start +
      ' to ' +
      history.end +
      ', ' +
      history.ranks.length +
      ' observed days. Lower numbers plot higher. The line is smoothed between observations without changing values or crossing missing dates. Gaps have no returned observation.',
  );
  function item(tag, attrs, text) {
    const n = document.createElementNS(svg.namespaceURI, tag);
    for (const [key, value] of Object.entries(attrs)) n.setAttribute(key, String(value));
    if (text !== undefined) n.textContent = text;
    svg.append(n);
    return n;
  }
  const vals = [...history.ranks].reverse(),
    min = Math.min(...vals.map((x) => x.rank)),
    max = Math.max(...vals.map((x) => x.rank));
  const start = Date.parse(history.start + 'T00:00:00Z'),
    end = Date.parse(history.end + 'T00:00:00Z');
  const x = (date) =>
    58 +
    ((Date.parse(date + 'T00:00:00Z') - start) / Math.max(86400000, end - start)) * (width - 70);
  const y = (rank) => (min === max ? 108 : 24 + ((rank - min) / (max - min)) * 164);
  const ticks = min === max ? [min] : [...new Set([min, Math.round((min + max) / 2), max])];
  for (const rank of ticks) {
    item('line', { x1: 58, y1: y(rank), x2: width - 12, y2: y(rank), class: 'chart-grid' });
    item(
      'text',
      { x: 50, y: y(rank) + 4, 'text-anchor': 'end', class: 'chart-label' },
      '#' +
        (rank >= 100000
          ? new Intl.NumberFormat('en-US', {
              notation: 'compact',
              maximumFractionDigits: 1,
            }).format(rank)
          : rank.toLocaleString('en-US')),
    );
  }
  const labels = [
    history.start,
    new Date(start + Math.floor((end - start) / 86400000 / 2) * 86400000)
      .toISOString()
      .slice(0, 10),
    history.end,
  ];
  for (const date of new Set(width < 340 ? [history.start, history.end] : labels))
    item(
      'text',
      {
        x: x(date),
        y: 220,
        'text-anchor': date === history.start ? 'start' : date === history.end ? 'end' : 'middle',
        class: 'chart-label',
      },
      new Date(date + 'T00:00:00Z').toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        timeZone: 'UTC',
      }),
    );
  let segment = [],
    previous = null;
  function line() {
    if (segment.length > 1) item('path', { d: C.rankCurve(segment), class: 'rank-line' });
    segment = [];
  }
  for (const v of vals) {
    const time = Date.parse(v.date + 'T00:00:00Z');
    if (previous !== null && time - previous > 86400000) line();
    segment.push({ x: x(v.date), y: y(v.rank) });
    previous = time;
  }
  line();
  for (const v of vals) {
    const dot = item('circle', {
      cx: x(v.date),
      cy: y(v.rank),
      r: vals.length === 1 ? 4 : vals.length > 10 ? 1.7 : 2.3,
      class: 'rank-point',
      tabindex: '0',
      'aria-label': v.date + ' · #' + v.rank.toLocaleString('en-US'),
    });
    const title = document.createElementNS(svg.namespaceURI, 'title');
    title.textContent = v.date + ' · #' + v.rank.toLocaleString('en-US');
    dot.append(title);
  }
  return svg;
}
let overviewCompare = false,
  geoOnlyFixes = false;
let openHelp = null;
let helpCloseTimer = null;
let suppressHelpFocus = false;
function closeHelp(focus = false) {
  clearTimeout(helpCloseTimer);
  if (!openHelp) return;
  const { anchor, node } = openHelp;
  openHelp = null;
  node.remove();
  anchor.setAttribute('aria-expanded', 'false');
  if (focus && anchor.isConnected) {
    suppressHelpFocus = true;
    anchor.focus({ preventScroll: true });
    queueMicrotask(() => {
      suppressHelpFocus = false;
    });
  }
}
function helpButton(key, override = null) {
  const data = override || PageCheckHelp[key];
  const b = button(
    '?',
    () => {
      if (openHelp?.anchor === b && openHelp.pinned) return closeHelp(true);
      show(true);
    },
    'help-button',
  );
  function scheduleClose() {
    clearTimeout(helpCloseTimer);
    helpCloseTimer = setTimeout(() => {
      if (openHelp?.anchor !== b || openHelp.pinned) return;
      if (openHelp.node.contains(document.activeElement) || document.activeElement === b) return;
      closeHelp();
    }, 220);
  }
  function show(pinned = false) {
    clearTimeout(helpCloseTimer);
    if (openHelp?.anchor === b) {
      if (pinned) {
        openHelp.pinned = true;
        openHelp.node.focus({ preventScroll: true });
      }
      return;
    }
    closeHelp();
    const node = el('div', '', 'help-popover');
    node.setAttribute('role', 'dialog');
    node.ariaLabel = data[0];
    node.tabIndex = -1;
    const close = button('×', () => closeHelp(true), 'help-close');
    close.ariaLabel = 'Close explanation';
    append(
      node,
      append(el('div', '', 'help-heading'), el('strong', data[0]), close),
      el('p', data[1]),
      link('Learn more ↗', data[2]),
    );
    document.body.append(node);
    const box = b.getBoundingClientRect();
    node.style.left =
      Math.max(10, Math.min(innerWidth - node.offsetWidth - 10, box.left - 24)) + 'px';
    node.style.top =
      Math.max(10, Math.min(innerHeight - node.offsetHeight - 10, box.bottom + 8)) + 'px';
    b.setAttribute('aria-expanded', 'true');
    openHelp = { key, node, anchor: b, pinned };
    node.addEventListener('mouseenter', () => clearTimeout(helpCloseTimer));
    node.addEventListener('mouseleave', scheduleClose);
    node.addEventListener('focusout', scheduleClose);
    if (pinned) node.focus({ preventScroll: true });
  }
  b.addEventListener('mouseenter', () => show());
  b.addEventListener('mouseleave', scheduleClose);
  b.addEventListener('focus', () => {
    if (!suppressHelpFocus) show();
  });
  b.addEventListener('blur', scheduleClose);
  b.ariaLabel = 'About ' + data[0];
  b.dataset.help = key;
  b.setAttribute('aria-haspopup', 'dialog');
  b.setAttribute('aria-expanded', 'false');
  return b;
}
function fieldLabel(text, key) {
  return append(el('span', '', 'field-label'), el('span', text), helpButton(key));
}
function primaryField(label, key, value, count = null) {
  const tr = el('tr'),
    th = el('th');
  th.scope = 'row';
  const head = append(el('div', '', 'field-heading'), fieldLabel(label, key));
  if (count !== null) {
    const cap = key === 'title' ? 60 : 160;
    const n = el(
      'span',
      count + '/' + cap,
      'length-counter ' + (!count || count > cap ? 'length-review' : 'length-ok'),
    );
    n.title = 'Character guide, not a search ranking limit';
    head.append(n);
  }
  tr.append(
    append(th, head),
    append(
      el('td'),
      value ||
        Object.assign(el('span', 'N/A', 'missing-value'), {
          title: 'Not declared in the inspected document',
        }),
    ),
  );
  return tr;
}
function pairedTable(rows, name) {
  const t = el('table', '', 'overview-pairs');
  t.ariaLabel = name;
  const body = el('tbody');
  for (const row of rows) {
    body.append(
      append(
        el('tr'),
        row.map((x) => {
          const th = el('th');
          th.scope = 'col';
          return append(th, fieldLabel(x[0], x[1]));
        }),
      ),
      append(
        el('tr'),
        row.map((x) => append(el('td'), x[2])),
      ),
    );
  }
  return append(t, body);
}
function domainDates() {
  const t = el('table', '', 'domain-dates');
  t.ariaLabel = 'Domain dates';
  const body = el('tbody');
  for (const [label, key, name] of [
    ['Domain Creation', 'created', 'registered'],
    ['Domain Expiration', 'expires', 'expires'],
  ]) {
    const heading = el('th');
    heading.scope = 'row';
    body.append(
      append(el('tr'), append(heading, fieldLabel(label, key)), append(el('td'), lookupDate(name))),
    );
  }
  return append(t, body);
}
function lookupDate(name) {
  if (!C.publicHost(audit.hostname)) return 'Public domains only';
  const value = remote.registration?.[name];
  if (!value)
    return remote.registrationLoading
      ? 'Loading…'
      : remote.registrationError
        ? 'Unavailable'
        : 'Not provided';
  return new Date(value).toISOString().replace('T', ' ').slice(0, 19) + ' UTC';
}
function fileStatus(key) {
  const r = remote[key];
  if (!r)
    return el('span', remote.pageLoading ? 'Checking…' : 'Not checked', 'inline-status neutral');
  const ok = r.state === 'checked',
    missing = r.status === 404;
  const n = signalStatus(
    ok ? 'good' : missing ? 'fair' : 'neutral',
    ok ? 'Available' : missing ? 'Not found' : 'Unknown',
  );
  n.title = r.detail;
  return n;
}
function signalStatus(tone, label) {
  return append(
    el('span', '', 'inline-status ' + tone),
    icon(tone === 'good' ? 'checkCircle' : tone === 'fair' ? 'alertCircle' : 'infoCircle'),
    el('span', label),
  );
}
function overviewSection(title, key, target) {
  const jump = button(title, () => selectTab(target), 'summary-jump');
  jump.title = 'Open ' + title + ' report';
  jump.ariaLabel = jump.title;
  return append(el('h2', '', 'summary-caption'), jump, helpButton(key));
}
function faviconPreview() {
  const preview = remote.iconPreview;
  const url = preview?.url || audit.favicons?.[0] || remote.raw?.favicon;
  if (!url)
    return el('span', remote.pageLoading || !remote.pageChecked ? 'Checking…' : 'N/A', 'muted');
  const wrap = el('div', '', 'favicon-preview');
  if (
    preview?.state === 'checked' &&
    /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(preview.dataUrl || '')
  ) {
    const image = el('img');
    image.alt = 'Declared favicon';
    image.src = preview.dataUrl;
    return append(wrap, image);
  }
  const fallback = link('Open icon ↗', url);
  fallback.title = preview?.error || 'Preview unavailable; open the declared icon manually';
  return append(wrap, remote.pageLoading ? el('span', 'Checking…', 'muted') : fallback);
}
function overview() {
  const a = audit,
    fields = el('table', '', 'overview-primary');
  fields.ariaLabel = 'Page identity';
  fields.append(
    append(
      el('tbody'),
      primaryField('Title', 'title', a.title, a.title.length),
      primaryField('Description', 'description', a.description, a.description.length),
      primaryField('Keywords', 'keywords', a.keywords),
      primaryField('URL', 'url', link(a.url, a.url)),
      primaryField(
        'Canonical',
        'canonical',
        a.canonicals.length ? a.canonicals.map((x) => x || 'Invalid URL').join(' · ') : null,
      ),
    ),
  );
  const ssr = button(
    '',
    () => {
      overviewCompare = !overviewCompare;
      render();
    },
    'ssr-switch',
  );
  ssr.setAttribute('role', 'switch');
  ssr.ariaLabel = 'Compare source HTML';
  ssr.setAttribute('aria-checked', String(overviewCompare));
  ssr.append(el('span'));
  ssr.title = 'Show fetched HTML alongside rendered metadata';
  const origin = new URL(a.url).origin;
  const summary = append(
    el('section', '', 'overview-flat'),
    fields,
    domainDates(),
    remote.registration
      ? append(
          el('p', '', 'lookup-source'),
          'RDAP · ' + remote.registration.domain + ' · ',
          link('Source ↗', remote.registration.source),
        )
      : remote.registrationError
        ? el('p', remote.registrationError, 'lookup-source')
        : null,
    pairedTable(
      [
        [
          ['Favicon', 'favicon', faviconPreview()],
          ['SSR Check', 'ssr', ssr],
        ],
        [
          ['Robots Tag', 'robots', a.robots.join(' · ') || 'N/A'],
          [
            'X-Robots-Tag',
            'header',
            remote.raw?.state === 'checked'
              ? remote.raw.xRobots || 'N/A'
              : remote.pageLoading
                ? 'Checking…'
                : 'Unknown',
          ],
        ],
        [
          [
            'robots.txt',
            'robotsfile',
            append(el('div'), link('robots.txt ↗', origin + '/robots.txt'), fileStatus('robots')),
          ],
          [
            'sitemap.xml',
            'sitemap',
            append(
              el('div'),
              link('sitemap.xml ↗', origin + '/sitemap.xml'),
              fileStatus('sitemap'),
            ),
          ],
        ],
        [
          [
            'Google Analytics',
            'analytics',
            signalStatus(
              a.analytics.length ? 'good' : 'fair',
              a.analytics.length ? 'Available' : 'Missing',
            ),
          ],
          [
            'Google AdSense',
            'ads',
            signalStatus(a.ads.length ? 'good' : 'fair', a.ads.length ? 'Available' : 'Missing'),
          ],
        ],
        [
          ['Word Count', 'words', a.wordCount],
          ['Lang', 'language', a.lang || 'N/A'],
        ],
      ],
      'Page signals',
    ),
    overviewSection('Headings', 'headings', 'headings'),
    overviewCounts(
      [1, 2, 3, 4, 5, 6].map((n) => 'H' + n),
      [1, 2, 3, 4, 5, 6].map((n) => a.headings.filter((x) => x.level === n).length),
      'Heading counts',
    ),
    overviewSection('Images', 'images', 'images'),
    append(
      el('div', '', 'overview-count-scroll'),
      overviewCounts(
        ['Images', 'Unique', 'Missing alt', 'Empty alt', 'No title'],
        [
          a.images.length,
          new Set(a.images.map((x) => x.src).filter(Boolean)).size,
          a.images.filter((x) => x.alt === null).length,
          a.images.filter((x) => x.alt === '').length,
          a.images.filter((x) => !x.title).length,
        ],
        'Image counts',
      ),
    ),
    overviewSection('Links', 'links', 'links'),
    append(
      el('div', '', 'overview-count-scroll'),
      overviewCounts(
        ['Links', 'Unique', 'Internal', 'External', 'Dofollow', 'Nofollow'],
        [
          a.links.length,
          new Set(a.links.map((x) => x.href)).size,
          a.links.filter((x) => x.kind === 'internal').length,
          a.links.filter((x) => x.kind === 'external').length,
          a.links.filter((x) => !x.rel.includes('nofollow')).length,
          a.links.filter((x) => x.rel.includes('nofollow')).length,
        ],
        'Link counts',
      ),
    ),
  );
  return [
    summary,
    overviewCompare
      ? remote.raw
        ? rawComparison()
        : card(
            'Source HTML',
            el(
              'p',
              remote.pageLoading ? 'Checking the public response…' : 'Source HTML unavailable.',
            ),
          )
      : null,
    comparison ? comparisonCard() : null,
  ];
}
function priorityCard() {
  const all = C.prioritizeChecks(analysis.checks),
    top = all.slice(0, 3);
  const detail = el('details', '', 'priority-details'),
    summary = el('summary');
  append(
    summary,
    el('strong', all.length ? all.length + ' checks to review' : 'No observed action items'),
    el('span', 'Start here', 'muted'),
    icon('chevronDown'),
  );
  append(
    detail,
    summary,
    el(
      'p',
      'Ordered by observed severity, not predicted ranking impact. Suggestions depend on the page purpose.',
    ),
    top.length ? checks(top) : el('p', 'Untested checks remain separate.'),
    button(
      'Review all checks' + (all.length ? ' · ' + all.length : ''),
      () => selectTab('issues'),
      'text-button',
    ),
    button('Copy fix plan', copyFixPlan, 'text-button'),
  );
  return append(el('section', '', 'card priority-card'), detail);
}
function comparisonCard() {
  const c = comparison;
  if (!c.comparable)
    return card(
      'New page scanned',
      el('p', 'The URL changed, so this report is not compared with the previous page.'),
    );
  const wrap = card(
    'Since the previous scan',
    el(
      'p',
      c.changes.length +
        ' fields changed · ' +
        c.resolved.length +
        ' local checks cleared · ' +
        c.added.length +
        ' new checks to review. Only the previous scan in this open panel is compared; remote checks are excluded.',
    ),
  );
  if (c.changes.length)
    wrap.append(
      table(
        ['Field', 'Before', 'Now'],
        c.changes.map((x) => [x.label, x.before || 'Not declared', x.after || 'Not declared']),
        { search: false },
      ),
    );
  else wrap.append(el('p', 'No changes in the compared fields.'));
  return wrap;
}
function networkCard() {
  const c = card(
    'Public-page checks',
    el(
      'p',
      'Fetch this public URL plus robots.txt, sitemap.xml and llms.txt from ' +
        new URL(audit.url).origin +
        '. These run on opening Overview or GEO. Cookies are omitted; logged-in content may differ. Up to 4 document/file requests (1 MB each), plus a declared favicon (128 KB). Redirects are reported as unknown.',
    ),
  );
  c.append(button('Run public-page checks', () => runNetwork('page'), 'primary'));
  if (Object.keys(remote).length) {
    const items = ['robots', 'sitemap', 'llms'].map((key) => [
      { robots: 'robots.txt', sitemap: 'sitemap.xml', llms: 'llms.txt' }[key],
      remote[key]?.detail || 'Not checked',
    ]);
    c.append(metadata(items));
  }
  return c;
}
async function allow(origin) {
  return chrome.permissions.request({ origins: [origin + '/*'] });
}
let pageLookup = null;
async function runNetwork(kind, silent = false) {
  try {
    if (!C.publicHost(audit.hostname))
      throw Error(
        'Remote checks are disabled for local/private hosts. Local inspection still works.',
      );
    const target = audit;
    if (kind === 'ads' && !(await allow(new URL(audit.url).origin)))
      throw Error('Permission was not granted.');
    if (!silent) notice('Checking public responses…');
    const r = await send({ type: kind === 'ads' ? 'public-checks' : 'page-local-checks', kind });
    if (audit !== target) return;
    if (kind === 'ads') {
      remote.ads = r['/ads.txt'];
      render();
      notice('ads.txt checked.');
      return;
    }
    for (const [key, path] of [
      ['robots', '/robots.txt'],
      ['sitemap', '/sitemap.xml'],
      ['llms', '/llms.txt'],
    ]) {
      const x = r[path] || {};
      let valid = x.ok && !/^\s*</.test(x.text || '') && !/text\/html/i.test(x.contentType);
      if (key === 'robots')
        valid = valid && (!x.text.trim() || /^\s*user-agent\s*:/im.test(x.text));
      if (key === 'sitemap') {
        const xml = new DOMParser().parseFromString(x.text || '', 'application/xml');
        valid =
          x.ok &&
          !xml.querySelector('parsererror') &&
          ['urlset', 'sitemapindex'].includes(xml.documentElement?.localName);
      }
      remote[key] = {
        ...x,
        state: valid ? 'checked' : 'unknown',
        detail:
          x.error ||
          'HTTP ' +
            x.status +
            (valid ? ' · expected format observed' : ' · missing or unrecognized response'),
      };
    }
    remote.iconPreview = r.iconPreview || null;
    const raw = r.raw;
    if (raw?.ok && /html/i.test(raw.contentType)) {
      const inert = raw.text
        .replace(
          /<(script|style|iframe|img|source|video|audio|object|embed)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,
          '',
        )
        .replace(/<(img|image|source|iframe|video|audio|object|embed)\b[^>]*>/gi, '')
        .replace(/<link\b[^>]*>/gi, (tag) => tag.replace(/\bhref\s*=/gi, 'data-pagecheck-href='));
      const doc = new DOMParser().parseFromString(inert, 'text/html');
      for (const e of doc.querySelectorAll('noscript,template,svg,[hidden],[aria-hidden="true"]'))
        e.remove();
      const sourceWalker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
      const sourceChunks = [];
      let sourceLength = 0,
        sourceVisited = 0,
        sourceNode;
      while (
        sourceLength < 500000 &&
        sourceVisited++ < 50000 &&
        (sourceNode = sourceWalker.nextNode())
      ) {
        const text = sourceNode.nodeValue.trim();
        if (text) {
          sourceChunks.push(text);
          sourceLength += text.length;
        }
      }
      remote.raw = {
        state: 'checked',
        title: doc.title,
        wordCount: C.words(sourceChunks.join(' ').slice(0, 500000), audit.lang).length,
        description: doc.querySelector('meta[name="description"]')?.content || '',
        h1s: doc.querySelectorAll('h1').length,
        canonical:
          doc.querySelector('link[rel~="canonical"]')?.getAttribute('data-pagecheck-href') || '',
        favicon: (() => {
          const value = doc.querySelector('link[rel~="icon"]')?.getAttribute('data-pagecheck-href');
          return value ? C.safeUrl(value, audit.url) : '';
        })(),
        xRobots: raw.xRobots,
        status: raw.status,
      };
    } else
      remote.raw = {
        state: 'unknown',
        detail: raw?.error || 'HTTP ' + raw?.status + ' · no HTML response',
      };
    refreshAnalysis();
    render();
    if (!silent)
      notice(
        'Public checks completed. Results describe these responses, not search-engine access.',
      );
  } catch (e) {
    if (!silent) notice(e.message, true);
    else remote.pageError = e.message;
  }
}
async function loadOverviewData() {
  if (pageLookup === audit) return;
  const target = audit;
  pageLookup = target;
  remote.pageLoading = true;
  try {
    await runNetwork('page', true);
  } finally {
    if (pageLookup === target) pageLookup = null;
    if (audit === target) {
      remote.pageLoading = false;
      remote.pageChecked = true;
      if (['overview', 'geo'].includes(active)) render();
    }
  }
}
async function loadRegistration() {
  const target = audit;
  remote.registrationLoading = true;
  try {
    const r = await send({ type: 'provider', kind: 'registration' });
    if (audit === target) remote.registration = r;
  } catch (e) {
    if (audit === target) remote.registrationError = e.message;
  } finally {
    if (audit === target) {
      remote.registrationLoading = false;
      if (active === 'overview' || active === 'whois') render();
    }
  }
}
function rawComparison() {
  const r = remote.raw;
  if (r.state !== 'checked') return card('Fetched HTML', el('p', r.detail));
  return card(
    'Fetched HTML vs rendered page',
    table(
      ['Field', 'Fetched HTML', 'Rendered'],
      [
        ['Title', r.title, audit.title],
        ['Description', r.description, audit.description],
        ['H1 count', r.h1s, audit.headings.filter((x) => x.level === 1).length],
        ['Canonical', r.canonical, audit.canonicals.join(', ')],
        ['X-Robots-Tag', r.xRobots || 'Not observed', 'HTTP only'],
      ],
      { search: false },
    ),
    el(
      'p',
      'This is a fresh, cookie-free fetch. Differences can come from personalization, JavaScript rendering, geo or server responses; this does not establish SSR correctness.',
    ),
  );
}
function issues() {
  const rows = analysis.checks,
    actionable = C.prioritizeChecks(rows);
  const tools = el('div', '', 'tools'),
    search = el('input'),
    severity = el('select'),
    group = el('select'),
    results = el('div'),
    statusButtons = [],
    count = el('p', '', 'muted');
  search.type = 'search';
  search.placeholder = 'Search evidence or a check…';
  search.ariaLabel = 'Search checks';
  severity.ariaLabel = 'Check status';
  group.ariaLabel = 'Check category';
  for (const [value, label] of [
    ['attention', 'Needs review'],
    ['fail', 'Issues'],
    ['warn', 'Checks'],
    ['advice', 'Suggestions'],
    ['unknown', 'Not checked'],
    ['optional', 'Optional for this page'],
    ['pass', 'Passed'],
    ['all', 'All statuses'],
  ]) {
    const o = el('option', label);
    o.value = value;
    severity.append(o);
  }
  severity.value = 'all';
  for (const value of ['All categories', ...new Set(rows.map((x) => x.group))]) {
    const o = el('option', value);
    o.value = value;
    group.append(o);
  }
  const draw = () => {
    const q = search.value.toLowerCase();
    const filtered = rows.filter(
      (x) =>
        (severity.value === 'all' ||
          (severity.value === 'attention' && !['pass', 'unknown'].includes(x.state)) ||
          x.state === severity.value) &&
        (group.value === 'All categories' || x.group === group.value) &&
        (!q || [x.title, x.evidence, x.fix].join(' ').toLowerCase().includes(q)),
    );
    const order = { fail: 0, warn: 1, advice: 2, unknown: 3, optional: 4, pass: 5 };
    const ordered =
      severity.value === 'attention'
        ? C.prioritizeChecks(filtered)
        : severity.value === 'all'
          ? filtered.slice().sort((a, b) => (order[a.state] ?? 3) - (order[b.state] ?? 3))
          : filtered;
    results.replaceChildren(
      ordered.length ? checks(ordered) : el('p', 'No matching checks.', 'muted'),
    );
    count.textContent = ordered.length + ' matching checks · ' + rows.length + ' total';
    for (const b of statusButtons)
      b.setAttribute('aria-pressed', String(b.dataset.status === severity.value));
  };
  for (const n of [search, severity, group])
    n.addEventListener(n === search ? 'input' : 'change', draw);
  append(tools, search, button('Copy fix plan', copyFixPlan, 'row-action'));
  const filters = append(
    el('details', '', 'report-explanation issue-filter-options'),
    el('summary', 'More filters'),
    append(el('div', '', 'tools'), severity, group),
  );
  draw();
  const c = card('', tools, filters, count, results);
  c.classList.add('issues-report');
  return [
    append(
      el('div', '', 'issue-status-summary'),
      ...[
        ['all', 'All', rows.length],
        ['pass', 'Passed', rows.filter((x) => x.state === 'pass').length],
        ['attention', 'Review', actionable.length],
        ['unknown', 'Not checked', rows.filter((x) => x.state === 'unknown').length],
      ].map(([value, label, n]) => {
        const b = button(
          '',
          () => {
            severity.value = value;
            draw();
          },
          'status-filter ' + value,
        );
        b.ariaLabel = label + ' ' + n;
        b.append(el('span', label), el('b', n));
        b.dataset.status = value;
        b.setAttribute('aria-pressed', String(value === severity.value));
        statusButtons.push(b);
        return b;
      }),
    ),
    c,
    append(
      el('details', '', 'report-explanation'),
      el('summary', 'Public-page check details'),
      networkCard(),
    ),
  ];
}
function scoreTone(score) {
  return score === null ? 'neutral' : score >= 75 ? 'good' : score >= 60 ? 'fair' : 'poor';
}
function scoreDial(score, small = false) {
  const wrap = el('div', '', 'score-dial ' + scoreTone(score) + (small ? ' small' : ''));
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 100 100');
  svg.setAttribute('aria-hidden', 'true');
  for (const cls of ['dial-track', 'dial-progress']) {
    const c = document.createElementNS(svg.namespaceURI, 'circle');
    for (const [k, v] of Object.entries({ cx: 50, cy: 50, r: 44, class: cls }))
      c.setAttribute(k, v);
    svg.append(c);
  }
  wrap.style.setProperty('--dial-offset', String(276.46 * (1 - (score ?? 0) / 100)));
  append(wrap, svg, el('strong', score === null ? '—' : score), small ? null : el('small', '/100'));
  wrap.ariaLabel = score === null ? 'Not checked' : 'Score ' + score + ' out of 100';
  return wrap;
}
function geoCheckRows(rows) {
  const list = el('ul', '', 'geo-checks');
  for (const c of rows) {
    const n = el('li', '', 'geo-check ' + c.state);
    n.dataset.checkId = c.id;
    const mark = el(
      'span',
      c.state === 'pass' ? '✓' : c.state === 'unknown' ? '?' : c.state === 'optional' ? 'i' : '!',
      'check-mark',
    );
    mark.ariaHidden = 'true';
    const text = append(
      el('div'),
      append(
        el('div', '', 'geo-check-title'),
        el('strong', c.title),
        helpButton('check-' + c.id, [
          c.title,
          c.fix,
          PageCheckHelp[c.group]?.[2] || PageCheckHelp.geo[2],
        ]),
      ),
      el('p', c.evidence),
    );
    if (['advice', 'warn', 'fail'].includes(c.state))
      text.append(el('p', 'Suggested change: ' + c.fix, 'suggested-change'));
    if (c.members) {
      const d = append(
        el('details', '', 'crawler-members'),
        el('summary', 'View ' + c.members.length + ' crawler policies'),
      );
      for (const m of c.members) d.append(el('p', m.title.split(' · ')[0] + ' · ' + m.evidence));
      text.append(d);
    }
    if (c.nodeId) text.append(locate(c.nodeId));
    n.append(mark, text);
    list.append(n);
  }
  if (!rows.length)
    list.append(
      el(
        'li',
        geoOnlyFixes
          ? 'No scored action items in this category.'
          : 'No assessed checks in this category.',
        'geo-empty',
      ),
    );
  return list;
}
function compactCrawlerRows(rows) {
  const out = rows.filter((c) => !c.id.startsWith('bot-'));
  for (const [role, label] of [
    ['search', 'AI search crawlers'],
    ['user fetch', 'AI assistant fetchers'],
  ]) {
    const members = rows.filter((c) => c.title.endsWith('· ' + role));
    if (!members.length) continue;
    const blocked = members.filter((c) => ['warn', 'fail'].includes(c.state)).length;
    const unknown = members.filter((c) => c.state === 'unknown').length;
    out.push({
      id: 'crawler-' + role.replace(' ', '-'),
      group: 'Crawler',
      title: label,
      state: blocked ? 'warn' : unknown ? 'unknown' : 'pass',
      evidence:
        members.length -
        blocked -
        unknown +
        ' allowed · ' +
        blocked +
        ' restricted · ' +
        unknown +
        ' not checked',
      fix: 'Review each listed robots policy. A file rule does not establish successful access through a WAF, login or bot-specific response.',
      members,
    });
  }
  return out;
}
function geo() {
  const g = analysis.geo;
  const hero = el('section', '', 'geo-score-card ' + scoreTone(g.score));
  const copy = button('Copy report', copyFixPlan, 'row-action');
  append(
    hero,
    append(
      el('div', '', 'geo-score-heading'),
      append(el('h2'), 'GEO Score ', helpButton('geo')),
      copy,
    ),
  );
  const detail = el('dl', '', 'geo-grade');
  append(
    detail,
    el('dt', 'Grade'),
    append(el('dd'), el('strong', g.grade.letter, 'grade-letter'), el('span', g.grade.label)),
    el('dt', 'Next Grade'),
    el(
      'dd',
      g.grade.next
        ? g.grade.next + ' at ' + g.grade.at + ' · ' + g.grade.points + ' points away'
        : g.score === null
          ? 'Checks needed'
          : 'Highest grade',
    ),
  );
  const fix = button(
    g.toFix + ' ' + (g.toFix === 1 ? 'item' : 'items'),
    () => {
      geoOnlyFixes = !geoOnlyFixes;
      render();
      document.querySelector('.geo-category')?.scrollIntoView({
        block: 'start',
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      });
    },
    'to-fix',
  );
  fix.ariaLabel = geoOnlyFixes ? 'Show all GEO checks' : 'Show ' + g.toFix + ' GEO items to fix';
  fix.setAttribute('aria-pressed', String(geoOnlyFixes));
  append(detail, el('dt', 'To Fix'), append(el('dd'), fix, helpButton('fixes')));
  append(
    hero,
    append(el('div', '', 'geo-score-body'), scoreDial(g.score), detail),
    el(
      'p',
      (g.tested < g.total ? 'Partial audit · ' : '') +
        g.tested +
        '/' +
        g.total +
        ' checks assessed · ' +
        g.availableWeight +
        '/100 category weight available. ' +
        (analysis.geo.tested < analysis.geo.total
          ? 'Provisional: some evidence is not checked. '
          : '') +
        'Unchecked items do not pass or fail.',
      'geo-coverage',
    ),
  );
  const nav = el('div', '', 'geo-category-nav');
  nav.ariaLabel = 'GEO categories';
  for (const x of g.categories) {
    const b = button(
      '',
      () => {
        const section = document.getElementById('geo-' + x.name);
        section?.scrollIntoView({
          block: 'start',
          behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
        });
        section?.focus({ preventScroll: true });
      },
      'geo-category-button ' + scoreTone(x.score),
    );
    b.ariaLabel = x.label + ' · ' + (x.score === null ? 'Not checked' : x.score + '/100');
    b.setAttribute('aria-controls', 'geo-' + x.name);
    append(
      b,
      scoreDial(x.score, true),
      el(
        'span',
        {
          Crawler: 'Crawler access',
          Machine: 'Machine readable',
          Structured: 'Structured data',
          Readability: 'Content quality',
          Trust: 'Trust signals',
        }[x.name] || x.label,
      ),
    );
    nav.append(b);
  }
  const sections = g.categories.map((x) => {
    const rows = analysis.checks.filter(
      (c) =>
        x.checkIds.includes(c.id) &&
        (!geoOnlyFixes || ['advice', 'warn', 'fail'].includes(c.state)),
    );
    const section = el('section', '', 'geo-category ' + scoreTone(x.score));
    section.id = 'geo-' + x.name;
    section.tabIndex = -1;
    append(
      section,
      append(
        el('div', '', 'geo-category-heading'),
        append(el('h2'), x.label + ' ', helpButton(x.name)),
        el('strong', x.score === null ? '—' : x.score, 'category-score'),
      ),
      append(
        el('div', '', 'category-meta'),
        el('span', x.tested + '/' + x.total + ' checked · ' + x.weight + '% weight'),
        el('span', x.toFix + ' to review'),
      ),
      append(
        el('div', '', 'category-meter'),
        Object.assign(el('span'), { style: '--category-width:' + (x.score ?? 0) + '%' }),
      ),
      geoCheckRows(x.name === 'Crawler' && !geoOnlyFixes ? compactCrawlerRows(rows) : rows),
    );
    if (x.name === 'Crawler' && !geoOnlyFixes) {
      const training = analysis.checks.filter((c) => c.title.endsWith('· training'));
      const optional = append(
        el('details', '', 'training-preferences'),
        el('summary', 'Training preferences · not scored'),
        geoCheckRows(training),
      );
      section.append(optional);
    }
    return section;
  });
  const formula = append(
    el('details', '', 'geo-formula'),
    el('summary', 'How this score is calculated'),
    el(
      'p',
      'Category weights: crawler access 25%, machine readability 20%, structured data 15%, content and citability 25%, trust 15%. Within each assessed category: observed=1, suggestion=0.5, review=0.25, issue=0. Source-body availability has 4× weight; source H1, contextual references, publisher identity and contact each 2×; other checks 1×. Weights apply only to applicable assessed checks. Count ratios are approximate heuristics, not exact content overlap or crawler visibility. Unknown checks and optional signals are excluded; unavailable category weights are normalized. This is a local heuristic, not a prediction of AI rankings, citations or visibility.',
    ),
    link('Learn more about AI search guidance ↗', PageCheckHelp.geo[2]),
  );
  return [
    hero,
    nav,
    append(
      el('div', '', 'score-legend'),
      el('span', 'Needs work <60', 'poor'),
      el('span', 'Fair 60–74', 'fair'),
      el('span', 'Good 75+', 'good'),
    ),
    el(
      'p',
      'Local checklist · review recommendations for this ' +
        analysis.context.label.toLowerCase() +
        '.',
      'geo-disclosure',
    ),
    ...sections,
    formula,
    networkCard(),
  ];
}
async function runProvider(kind, origin) {
  try {
    if (!C.publicHost(audit.hostname)) throw Error('Public domain required.');
    if (!(await allow(origin))) throw Error('Permission was not granted.');
    notice('Querying ' + new URL(origin).hostname + ' for ' + audit.hostname + '…');
    remote[kind] = await send({ type: 'provider', kind });
    render();
    notice('Public domain lookup completed.');
  } catch (e) {
    notice(e.message, true);
  }
}
let popularityRequest = null;
async function loadPopularity() {
  const target = audit.url;
  if (popularityRequest === target) return;
  popularityRequest = target;
  remote.trancoLoading = true;
  delete remote.trancoError;
  try {
    const result = await send({ type: 'provider', kind: 'tranco' });
    if (audit.url === target) remote.tranco = result;
  } catch (e) {
    if (audit.url === target) remote.trancoError = e.message;
  } finally {
    if (popularityRequest === target) popularityRequest = null;
    if (audit.url === target) {
      remote.trancoLoading = false;
      if (active === 'traffic') render();
    }
  }
}
function rankMovementNode(previous, current, note = '') {
  const m = C.rankMovement(previous, current),
    node = el('span', '', 'rank-movement');
  node.dataset.direction = m.direction;
  node.append(
    el('span', m.symbol, 'movement-symbol'),
    el(
      'span',
      m.places === null ? '—' : Math.abs(m.places).toLocaleString('en-US'),
      'movement-value',
    ),
  );
  if (m.places === null) node.firstChild.hidden = true;
  node.ariaLabel =
    m.direction === 'unknown'
      ? 'No comparison available'
      : m.direction === 'flat'
        ? 'Unchanged'
        : (m.direction === 'up' ? 'Up ' : 'Down ') +
          Math.abs(m.places).toLocaleString('en-US') +
          ' places';
  if (note) node.title = note;
  return node;
}
let domainRatingRequest = null;
async function loadDomainRating() {
  const target = audit.url;
  if (domainRatingRequest === target) return;
  domainRatingRequest = target;
  remote.drLoading = true;
  delete remote.drError;
  try {
    const value = await send({ type: 'provider', kind: 'domain-rating' });
    if (audit.url === target) remote.domainRating = value;
  } catch (e) {
    if (audit.url === target) remote.drError = e.message;
  } finally {
    if (domainRatingRequest === target) domainRatingRequest = null;
    if (audit.url === target) {
      remote.drLoading = false;
      if (active === 'traffic') render();
    }
  }
}
function domainRatingCard() {
  const value = remote.domainRating,
    box = card('Domain Rating (DR)');
  box.classList.add('dr-card');
  const row = el('div', '', 'dr-score-row');
  row.append(
    el(
      'strong',
      value
        ? new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 }).format(value.score)
        : '—',
      'dr-score',
    ),
    el('span', '/ 100', 'muted'),
  );
  const attribution = link('Domain Rating by Ahrefs', 'https://ahrefs.com/');
  attribution.className = 'dr-attribution';
  row.append(attribution);
  const sources = append(
    el('details', '', 'dr-sources'),
    el('summary', 'Sources & methodology'),
    el(
      'p',
      'DR source: Ahrefs (DR3). Backlink-profile strength on a logarithmic 0–100 scale; higher is stronger.',
      'dr-explanation',
    ),
    el(
      'p',
      'Domain rank source: Tranco. A relative popularity rank; lower numbers are better. It is separate from DR and is not a monthly visit count.',
      'dr-explanation',
    ),
    link('Tranco methodology ↗', 'https://tranco-list.eu/methodology'),
  );
  if (value)
    sources.append(
      el(
        'p',
        value.domain + ' · DR3 · Checked ' + new Date(value.checkedAt).toLocaleString(),
        'network-note',
      ),
    );
  box.append(row, sources);
  if (remote.drError)
    box.append(
      el('p', remote.drError, 'network-note'),
      button(
        'Retry DR',
        () => {
          delete remote.drError;
          void loadDomainRating();
          render();
        },
        'row-action',
      ),
    );
  else if (!value)
    box.append(
      el(
        'p',
        'Loading free DR… Only this domain is sent to FounderOmni and Ahrefs.',
        'network-note',
      ),
    );
  return box;
}
function traffic() {
  const r = remote.tranco,
    drCard = domainRatingCard();
  const help = el('details', '', 'rank-help');
  append(
    help,
    el('summary', 'What do rank and trend mean?'),
    el(
      'p',
      'Popularity rank compares domains in a public research list. #1 is the highest position; a smaller number means a higher relative rank. It is not a Google search position or a monthly visit count.',
    ),
    el(
      'p',
      'The daily Tranco list combines several providers over a rolling 30-day period using reciprocal-rank scores. The 7/30-day selector changes the chart history only; it does not recalculate this rank. This is not a browser-window rank, a monthly visit estimate, or a Google search position.',
    ),
    el(
      'p',
      'Trend shows the change in rank between the earliest and latest observed dates in your selected period. For example, #1,300 → #1,234 means up 66 places. It does not mean 66 more visitors or 66% traffic growth.',
    ),
    link('Source and methodology · Tranco ↗', 'https://tranco-list.eu/methodology'),
  );
  const intro = card(
    '',
    el(
      'p',
      'Tranco domain rank for ' +
        audit.hostname +
        '. Lower rank numbers are better; the trend shows movement in that ranking.',
    ),
    el(
      'p',
      'Loads automatically when you open this view. Only the public domain is queried; no page text is sent. Results are cached for one hour.',
      'network-note',
    ),
    help,
  );
  if (!r)
    return [
      drCard,
      intro,
      remote.trancoError
        ? card(
            'Popularity unavailable',
            el('p', remote.trancoError),
            button('Retry', () => {
              delete remote.trancoError;
              void loadPopularity();
              render();
            }),
          )
        : card(
            'Loading popularity…',
            el('p', 'Retrieving the latest available ranking and history.'),
          ),
    ];
  const h = C.rankHistory(r.ranks, rankPeriod);
  if (!h.latest)
    return [
      drCard,
      intro,
      empty(
        'Not listed in this ranking',
        r.host +
          ' is not present in the available Tranco ranking history. This dataset does not cover every site. It is not an error and does not mean the website has no visitors. Monthly visits are not available from this dataset.',
      ),
    ];
  const period = el('select');
  period.ariaLabel = 'Trend period';
  for (const [value, label] of [
    [7, 'Last 7 days'],
    [30, 'Last 30 days'],
    [0, 'All available'],
  ]) {
    const option = el('option', label);
    option.value = String(value);
    period.append(option);
  }
  period.value = String(rankPeriod);
  period.addEventListener('change', () => {
    rankPeriod = Number(period.value);
    render();
  });
  const heading = append(
    el('div', '', 'trend-heading'),
    el('h2', 'Rank trend'),
    append(el('label'), 'Period ', period),
  );
  const range = h.start + ' — ' + h.end;
  const body = card(
    '',
    heading,
    el(
      'p',
      'Lower rank numbers are better. Movement compares the first and latest observed dates.',
      'muted',
    ),
    stats([
      ['Domain rank', '#' + h.latest.rank.toLocaleString('en-US'), h.latest.date],
      [
        'Rank movement',
        rankMovementNode(h.ranks.length > 1 ? h.first.rank : null, h.latest.rank),
        h.movement === null ? 'Two dates needed' : 'Places since ' + h.first.date,
      ],
      ['Days observed', h.ranks.length + ' / ' + h.days, range],
    ]),
  );
  body.classList.add('rank-report');
  body.querySelector('.stats').classList.add('rank-summary');
  body.append(
    el(
      'p',
      '↑ Green: up · ↓ Red: down · → Unchanged. Smaller rank numbers are better.',
      'rank-legend',
    ),
  );
  if (h.missing)
    body.append(
      el(
        'p',
        'Only ' +
          h.ranks.length +
          ' of ' +
          h.days +
          ' days have returned rankings. Missing dates stay blank; no values are invented.',
        'coverage-note',
      ),
    );
  if (h.ranks.length === 1)
    body.append(el('p', 'One observation is not enough to establish a trend.', 'coverage-note'));
  body.append(
    chartRanks(h),
    el(
      'p',
      'Smoothed between daily observations. Dots and the table show exact returned ranks; missing dates stay blank.',
      'rank-chart-note',
    ),
  );
  const data = append(
    el('details', '', 'rank-data'),
    el('summary', 'Daily observations · ' + h.ranks.length),
    table(
      ['Date', 'Domain rank', 'Change'],
      h.ranks.map((row, i) => ({
        date: row.date,
        rank: row.rank,
        previous: h.ranks[i + 1] || null,
      })),
      {
        search: false,
        cells: (row) => {
          const date = el('time', row.date);
          date.dateTime = row.date;
          const rank = el('span', '#' + row.rank.toLocaleString('en-US'), 'rank-number');
          const change = el('div', '', 'rank-change-cell');
          change.append(rankMovementNode(row.previous?.rank, row.rank));
          const gap =
            row.previous && Date.parse(row.date) - Date.parse(row.previous.date) > 86400000;
          if (!row.previous || gap)
            change.append(
              el(
                'small',
                row.previous ? 'Since ' + row.previous.date : 'First observation',
                'rank-change-note',
              ),
            );
          return [date, rank, change];
        },
        exportRows: (row) => [
          row.date,
          row.rank,
          C.rankMovement(row.previous?.rank, row.rank).places ?? '',
        ],
      },
    ),
  );
  data.classList.add('rank-observations');
  body.append(
    data,
    el(
      'p',
      'Domain: ' +
        r.host +
        ' · Updated through ' +
        h.latest.date +
        ' · Checked ' +
        new Date(r.checkedAt).toLocaleString(),
      'muted',
    ),
  );
  return [drCard, body, intro];
}
function adsense() {
  const r = remote.ads;
  return [
    audit.ads.length
      ? card(
          'Publisher IDs on this page',
          table(
            ['Publisher', 'Observed source'],
            audit.ads.map((x) => [x.publisher, x.evidence]),
          ),
        )
      : empty(
          'No AdSense publisher ID found',
          'This is the on-page AdSense check. No pub- / ca-pub- ID was found in this document; ads may load later or inside another frame. It does not establish whether this site has an AdSense account.',
        ),
    card(
      'Public ads.txt',
      el(
        'p',
        'Read ' +
          new URL(audit.url).origin +
          '/ads.txt without cookies. This lists the site’s declared advertising sellers; it does not prove an ad ran or a seller is authorized.',
      ),
      button('Check public ads.txt', () => runNetwork('ads'), 'primary'),
      r ? el('pre', r.error || 'HTTP ' + r.status + '\n' + r.text.slice(0, 30000), 'code') : null,
    ),
  ];
}
function serp() {
  const form = el('div', '', 'form-grid'),
    title = field('Preview title', audit.title),
    desc = field('Preview description', audit.description, true),
    device = el('select'),
    deviceBar = el('div', '', 'report-modes');
  deviceBar.setAttribute('role', 'group');
  deviceBar.ariaLabel = 'Preview device';
  const deviceButtons = [];
  for (const value of ['Desktop', 'Mobile']) {
    const o = el('option', value);
    o.value = value.toLowerCase();
    device.append(o);
    const b = button(
      value,
      () => {
        device.value = value.toLowerCase();
        draw();
      },
      'row-action',
    );
    b.dataset.device = value.toLowerCase();
    deviceButtons.push(b);
    deviceBar.append(b);
  }
  device.ariaLabel = 'Preview device';
  const preview = el('div', '', 'snippet serp-snippet'),
    counter = el('p', '', 'serp-counters');
  const draw = () => {
    const mobile = device.value === 'mobile';
    preview.classList.toggle('mobile', mobile);
    deviceButtons.forEach((b) =>
      b.setAttribute('aria-pressed', String(b.dataset.device === device.value)),
    );
    const identity = append(
      el('div', '', 'serp-site'),
      el('span', audit.hostname[0].toUpperCase(), 'serp-favicon'),
      append(el('div'), el('div', audit.hostname, 'site'), el('div', audit.url, 'path')),
    );
    const favicon = remote.iconPreview?.dataUrl;
    if (/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(favicon || '')) {
      const img = el('img');
      img.alt = 'Site favicon';
      img.src = favicon;
      identity.firstChild.replaceChildren(img);
    }
    preview.replaceChildren(
      identity,
      el('h2', title.input.value || 'Untitled page'),
      el('p', desc.input.value || 'No description provided.'),
    );
    counter.replaceChildren(
      el('span', title.input.value.length + '/60 title characters'),
      el('span', desc.input.value.length + '/160 description characters'),
    );
  };
  title.input.addEventListener('input', draw);
  desc.input.addEventListener('input', draw);
  device.addEventListener('change', draw);
  const reset = button(
    'Restore page values',
    () => {
      title.input.value = audit.title;
      desc.input.value = audit.description;
      draw();
    },
    'row-action',
  );
  append(form, title.wrap, desc.wrap, device, reset);
  draw();
  const engines = [
    ['Google', 'https://www.google.com/search?q='],
    ['Bing', 'https://www.bing.com/search?q='],
    ['Yahoo', 'https://search.yahoo.com/search?p='],
    ['Baidu', 'https://www.baidu.com/s?wd='],
    ['Yandex', 'https://yandex.com/search/?text='],
    ['DuckDuckGo', 'https://duckduckgo.com/?q='],
    ['Naver', 'https://search.naver.com/search.naver?query='],
    ['Qwant', 'https://www.qwant.com/?q='],
    ['Sogou', 'https://www.sogou.com/web?query='],
    ['Brave', 'https://search.brave.com/search?q='],
  ];
  const searchLinks = append(
    el('div', '', 'indexation-links'),
    engines.map(([name, url]) =>
      link(name + ' ↗', url + encodeURIComponent('site:' + audit.hostname)),
    ),
  );
  return [
    card(
      '',
      deviceBar,
      preview,
      counter,
      append(el('details', '', 'report-explanation'), el('summary', 'Edit preview'), form),
    ),
    el(
      'p',
      'Illustration only. Character counters are writing guides; search engines may rewrite titles and snippets. Edits stay in this preview.',
      'network-note',
    ),
    card(
      'Explore indexation',
      searchLinks,
      el(
        'p',
        'Manual site: searches. Returned counts can be approximate and do not establish indexed-page totals.',
        'network-note',
      ),
    ),
  ];
}
function field(label, value, multiline = false) {
  const wrap = el('label', '', 'field'),
    input = el(multiline ? 'textarea' : 'input');
  input.value = value || '';
  append(wrap, label, input);
  return { wrap, input };
}
function densityView() {
  let n = 1,
    excludeStop = true;
  const wrap = el('div'),
    tools = el('div', '', 'density-controls'),
    phrases = el('div', '', 'report-filters phrase-tabs');
  phrases.setAttribute('role', 'group');
  phrases.ariaLabel = 'Phrase length';
  for (let i = 1; i <= 5; i++) {
    const b = button(
      i + '-word',
      () => {
        n = i;
        draw();
      },
      'report-filter',
    );
    b.ariaLabel = i + '-word';
    b.replaceChildren(
      el('span', i === 1 ? '1 word' : i + ' words'),
      el('strong', '', 'phrase-count'),
    );
    b.dataset.length = i;
    phrases.append(b);
  }
  const minimum = el('input');
  minimum.type = 'number';
  minimum.min = '1';
  minimum.max = '999999';
  minimum.value = '1';
  minimum.ariaLabel = 'Minimum occurrences';
  const order = el('select');
  order.ariaLabel = 'Sort phrases';
  for (const [value, label] of [
    ['count', 'Most frequent'],
    ['alphabetical', 'Phrase A–Z'],
    ['least', 'Least frequent'],
  ]) {
    const o = el('option', label);
    o.value = value;
    order.append(o);
  }
  const check = el('input');
  check.type = 'checkbox';
  check.checked = true;
  const results = el('div'),
    description = el('p', '', 'muted');
  const positions = (text) => {
    const words = C.words(text, audit.lang),
      set = new Set();
    for (let i = 0; i <= words.length - n; i++) set.add(words.slice(i, i + n).join(' '));
    return set;
  };
  const densityCache = new Map();
  const stats = (length) => {
    const key = length + ':' + excludeStop;
    if (!densityCache.has(key))
      densityCache.set(key, C.density(audit.text, { n: length, excludeStop, lang: audit.lang }));
    return densityCache.get(key);
  };
  const draw = () => {
    for (const b of phrases.children)
      b.querySelector('.phrase-count').textContent = stats(
        +b.dataset.length,
      ).rows.length.toLocaleString();
    for (const b of phrases.children)
      b.setAttribute('aria-pressed', String(+b.dataset.length === n));
    const r = stats(n);
    const min = Math.max(1, Math.min(999999, Math.floor(+minimum.value) || 1));
    const headingPositions = new Set();
    for (const heading of audit.headings)
      for (const phrase of positions(heading.text)) headingPositions.add(phrase);
    const present = [positions(audit.title), positions(audit.description), headingPositions];
    const rows = r.rows
      .filter((x) => x.count >= min)
      .map((x) => ({ ...x, tags: present.map((s) => s.has(x.phrase)) }));
    if (order.value === 'alphabetical') rows.sort((a, b) => a.phrase.localeCompare(b.phrase));
    if (order.value === 'least')
      rows.sort((a, b) => a.count - b.count || a.phrase.localeCompare(b.phrase));
    description.textContent =
      r.tokens +
      ' tokens · ' +
      r.windows +
      ' eligible ' +
      n +
      '-token windows. Percentage = count / eligible windows. Stopwords are not removed from the text; phrase adjacency is preserved. Up to 1,000 phrases shown. T = title; D = description; H = headings. Tag presence uses exact normalized word sequences; no ideal density is implied.';
    const queryValue = results.querySelector('input[type=search]')?.value || '';
    results.replaceChildren(
      table(['Phrase', 'Found in', 'Count', 'Density'], rows, {
        stack: false,
        queryValue,
        getText: (x) => x.phrase,
        cells: (x) => [
          x.phrase,
          append(
            el('span', '', 'tag-presence'),
            ...['T', 'D', 'H'].flatMap((label, i) => {
              if (!x.tags[i]) return [];
              const tag = el('span', label, 'present');
              tag.title = ['Title', 'Description', 'Headings'][i] + ' contains this phrase';
              return [tag];
            }),
            ...(!x.tags.some(Boolean) ? [el('span', '—', 'muted')] : []),
          ),
          x.count,
          x.percent.toFixed(2) + '%',
        ],
        exportHeaders: ['Phrase', 'Count', 'Density', 'Title', 'Description', 'Headings'],
        exportRows: (x) => [
          x.phrase,
          x.count,
          x.percent.toFixed(2) + '%',
          ...x.tags.map((v) => (v ? 'Yes' : 'No')),
        ],
      }),
    );
  };
  minimum.addEventListener('input', draw);
  order.addEventListener('change', draw);
  check.addEventListener('change', () => {
    excludeStop = check.checked;
    draw();
  });
  append(
    tools,
    append(el('label'), 'Min. count ', minimum),
    order,
    append(el('label'), check, 'Exclude all-stopword phrases'),
  );
  append(
    wrap,
    phrases,
    tools,
    results,
    append(
      el('details', '', 'report-explanation'),
      el('summary', 'How density is calculated'),
      description,
    ),
  );
  draw();
  return [card('', wrap)];
}
function headings() {
  const rows = audit.headings.map((x) => ({ ...x, _filters: ['h' + x.level] }));
  return [
    table(['Level', 'Heading', 'On page'], rows, {
      renderers: { Hierarchy: headingHierarchy, Code: headingCode, Table: null },
      defaultMode: 'Hierarchy',
      filterLayout: 'heading-level-tabs',
      getText: (r) => r.text,
      filters: [['all', 'All'], ...[1, 2, 3, 4, 5, 6].map((n) => ['h' + n, 'H' + n])],
      cells: (r) => {
        const text = el('div', r.text || '(empty heading)', 'heading-outline');
        text.style.setProperty('--heading-level', r.level);
        text.dataset.level = r.level;
        return ['H' + r.level, text, locate(r.id)];
      },
      exportRows: (r) => ['H' + r.level, r.text, r.id],
    }),
  ];
}
function headingHierarchy(rows) {
  const root = el('ol', '', 'heading-tree');
  root.ariaLabel = 'Heading hierarchy';
  const stack = [];
  for (const r of rows) {
    while (stack.length && stack.at(-1).level >= r.level) stack.pop();
    let list = root;
    if (stack.length) {
      const parent = stack.at(-1);
      if (!parent.children) {
        parent.children = el('ol');
        parent.item.append(parent.children);
      }
      list = parent.children;
    }
    const item = el('li');
    item.dataset.level = r.level;
    const jump = locate(r.id);
    jump.classList.add('locate-icon');
    jump.title = 'Scroll to and highlight this heading on the current page';
    jump.ariaLabel = 'Locate';
    jump.replaceChildren(icon('locate'));
    item.append(
      append(
        el('div', '', 'heading-tree-row'),
        el('span', 'H' + r.level, 'heading-level'),
        el('span', r.text || '(empty heading)', 'heading-tree-text'),
        jump,
      ),
    );
    list.append(item);
    stack.push({ level: r.level, item });
  }
  if (!rows.length) root.append(el('li', 'No matching headings.'));
  return root;
}
function headingCode(rows) {
  const box = el('div', '', 'heading-code');
  const escape = (text) =>
    String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const text = rows
    .map((r) => '<h' + r.level + '>' + escape(r.text) + '</h' + r.level + '>')
    .join('\n');
  const copy = button(
    'Copy HTML',
    async () => {
      try {
        await navigator.clipboard.writeText(text);
        notice('Copied reconstructed heading markup.');
      } catch {
        download('html', text, 'text/html');
      }
    },
    'row-action',
  );
  box.append(
    copy,
    el('pre', text || 'No matching headings.', 'code'),
    el(
      'p',
      'Reconstructed heading tags and text only; page attributes are excluded.',
      'network-note',
    ),
  );
  return box;
}
function imagePreview(url, alt = '', { automatic = false, thumbnail = null } = {}) {
  const safe = C.safeUrl(url, audit.url);
  if (!url || !safe || !C.publicHost(new URL(safe).hostname)) return null;
  const wrap = el('div', '', 'media-preview');
  if (
    thumbnail &&
    thumbnail.length <= 16000 &&
    /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(thumbnail)
  ) {
    const image = el('img');
    image.alt = alt || 'Page image thumbnail';
    image.src = thumbnail;
    wrap.append(image);
    return wrap;
  }
  const load = button(
    'Preview image',
    () => {
      const image = el('img');
      image.loading = automatic ? 'lazy' : 'eager';
      image.crossOrigin = 'anonymous';
      image.referrerPolicy = 'no-referrer';
      image.alt = alt || 'Page image preview';
      image.addEventListener(
        'error',
        () => {
          wrap.replaceChildren(
            el('span', 'Preview unavailable', 'muted'),
            link('Open image ↗', safe),
          );
        },
        { once: true },
      );
      image.src = safe;
      wrap.replaceChildren(image);
    },
    'row-action',
  );
  load.title = 'Load this image anonymously from ' + new URL(safe).hostname;
  wrap.append(load);
  if (automatic) load.click();
  return wrap;
}
function imageLocate(id) {
  const b = locate(id);
  b.classList.add('image-locate');
  b.title = 'Show this image on the original page';
  return b;
}
function pageImage(r) {
  return append(
    el('div', '', 'image-preview-area'),
    imagePreview(r.src, r.alt, {
      automatic: r.state === 'loaded' && Math.min(r.width, r.height) > 2,
      thumbnail: r.thumbnail,
    }) || el('span', 'No source', 'muted'),
    imageLocate(r.id),
  );
}
function imageDetailRows(rows) {
  const list = el('ul', '', 'image-detail-list');
  for (const r of rows) {
    const alt =
      r.alt === null
        ? signalStatus('fair', 'Missing alt attribute')
        : el('span', r.alt || 'Empty alt (may be decorative)');
    const property = (label, value) =>
      append(
        el('div', '', 'image-property'),
        el('small', label),
        append(el('div', '', 'image-value'), value),
      );
    list.append(
      append(
        el('li'),
        pageImage(r),
        append(
          el('div', '', 'image-details'),
          property('Alt', alt),
          property('URL', Object.assign(link(r.src || '(no source)', r.src), { title: r.src })),
          el('small', r.width + ' × ' + r.height + ' px · ' + r.state, 'image-dimensions'),
        ),
      ),
    );
  }
  if (!rows.length) list.append(el('li', 'No matching images.'));
  return list;
}
function images() {
  const seen = new Set();
  const rows = audit.images.map((x) => {
    const unique = x.src && !seen.has(x.src);
    if (x.src) seen.add(x.src);
    return {
      ...x,
      _filters: [
        x.alt === null ? 'missing' : x.alt === '' ? 'empty' : 'described',
        x.state,
        ...(unique ? ['unique'] : []),
        ...(!x.title ? ['untitled'] : []),
      ],
    };
  });
  return [
    table(['Preview', 'Alt', 'URL'], rows, {
      stack: false,
      renderers: { 'Detail rows': imageDetailRows, Table: null },
      defaultMode: 'Detail rows',
      initialFilter: imageFilter,
      onFilter: (value) => {
        imageFilter = value;
      },
      getText: (r) => [r.src, r.alt, r.title].join(' '),
      filters: [
        ['all', 'All images'],
        ['unique', 'Unique URLs'],
        ['missing', 'Missing alt'],
        ['empty', 'Empty alt'],
        ['untitled', 'No title'],
      ],
      cells: (r) => [
        append(
          el('div', '', 'image-table-preview'),
          pageImage(r),
          el('small', r.width + ' × ' + r.height),
        ),
        r.alt === null
          ? signalStatus('fair', 'Missing')
          : r.alt === ''
            ? Object.assign(el('span', 'Empty', 'muted'), {
                title: 'Explicitly empty alt; may be decorative',
              })
            : el('span', r.alt),
        Object.assign(link(r.src || '(no source)', r.src), {
          className: 'image-table-url',
          title: r.src,
        }),
      ],
      exportHeaders: ['Image URL', 'Alt', 'Dimensions / state', 'Element ID'],
      exportRows: (r) => [
        r.src,
        r.alt === null ? '[missing]' : r.alt,
        r.width + 'x' + r.height + ' ' + r.state,
        r.id,
      ],
    }),
    el(
      'p',
      'Loaded thumbnails are captured locally when the page permits it. Otherwise visible previews load anonymously from the declared public image URL; blocked previews keep an Open image link. Empty alt can be decorative. A missing title is informational.',
      'network-note',
    ),
  ];
}
function links() {
  const seen = new Set();
  const rows = audit.links.map((x) => {
    const unique = x.href && !seen.has(x.href);
    if (x.href) seen.add(x.href);
    return {
      ...x,
      _filters: [
        x.kind,
        x.rel.includes('nofollow') ? 'nofollow' : 'follow',
        ...x.rel,
        ...(unique ? ['unique'] : []),
      ],
    };
  });
  return [
    table(['Text', 'URL'], rows, {
      getText: (r) => r.text + ' ' + r.href,
      filters: [
        ['all', 'All links'],
        ['unique', 'Unique URLs'],
        ['internal', 'Internal'],
        ['external', 'External'],
        ['follow', 'Dofollow'],
        ['nofollow', 'Nofollow'],
        ['sponsored', 'Sponsored'],
        ['ugc', 'UGC'],
        ['other', 'Mail / tel / other'],
      ],
      cells: (r) => [
        append(
          el('div', '', 'link-label'),
          (() => {
            const b = locate(r.id);
            b.className = 'link-locate';
            b.replaceChildren(el('span', r.text || '(no text)', 'link-text'));
            b.title = 'Show this link on the original page';
            b.ariaLabel = 'Locate: ' + (r.text || 'untitled link');
            return b;
          })(),
          el(
            'small',
            r.kind +
              ' · ' +
              (r.rel.includes('nofollow') ? 'nofollow' : 'dofollow') +
              (r.rel.includes('sponsored') ? ' · sponsored' : ''),
          ),
        ),
        Object.assign(link(r.href, r.href), { className: 'link-destination', title: r.href }),
      ],
      exportHeaders: ['Text', 'URL', 'Type', 'Rel', 'Element ID'],
      exportRows: (r) => [r.text, r.href, r.kind, r.rel.join(' '), r.id],
    }),
    el(
      'p',
      'Click link text to locate it on the current page; click its URL to open the destination. This report does not crawl destinations. “Dofollow” only means no nofollow was observed.',
      'network-note',
    ),
  ];
}
let socialPlatform = 'og';
const socialImageCaches = new WeakMap();
function socialPreviewImage(key, url, alt) {
  const safe = C.safeUrl(url, audit.url),
    wrap = el('div', '', 'media-preview social-preview-media');
  const missing = (message) => wrap.replaceChildren(icon('images'), el('span', message, 'muted'));
  if (!safe || !C.publicHost(new URL(safe).hostname)) {
    missing('No sharing image declared');
    wrap.dataset.state = 'missing';
    return wrap;
  }
  wrap.dataset.state = 'loading';
  wrap.append(el('span', 'Loading image…', 'muted'));
  const show = (src) => {
    const img = el('img');
    img.alt = alt || 'Declared sharing image';
    img.referrerPolicy = 'no-referrer';
    img.decoding = 'async';
    if (!src.startsWith('data:')) img.crossOrigin = 'anonymous';
    img.onload = () => {
      wrap.dataset.state = 'loaded';
    };
    img.onerror = () => {
      wrap.dataset.state = 'unavailable';
      missing('Image preview unavailable');
      wrap.append(link('Open image', safe));
    };
    img.src = src;
    wrap.replaceChildren(img);
  };
  let cache = socialImageCaches.get(audit);
  if (!cache) {
    cache = new Map();
    socialImageCaches.set(audit, cache);
  }
  if (!cache.has(safe))
    cache.set(
      safe,
      send({ type: 'social-image', key }).catch(() => ({ state: 'fallback' })),
    );
  void cache.get(safe).then((result) => {
    if (
      result.state === 'checked' &&
      /^data:image\/(?:png|webp);base64,[A-Za-z0-9+/=]+$/.test(result.dataUrl || '') &&
      result.dataUrl.length <= 900000
    )
      show(result.dataUrl);
    else if (result.state === 'unavailable') {
      wrap.dataset.state = 'unavailable';
      missing('Image preview unavailable');
      wrap.append(link('Open image', safe));
    } else show(safe);
  });
  return wrap;
}
function social() {
  const rows = audit.social || [];
  const get = (key) => rows.find((x) => x.key === key && x.value)?.value;
  const metadata = (title, prefix, fields) => {
    const group = rows.filter((x) => x.key.startsWith(prefix));
    const keys = [...new Set([...fields, ...group.map((x) => x.key)])];
    const values = el('dl', '', 'social-metadata');
    for (const key of keys) {
      const present = group.filter((x) => x.key === key && x.value);
      const dd = el('dd');
      if (!present.length)
        dd.append(
          signalStatus(
            ['og:title', 'og:type', 'og:image', 'og:url', 'twitter:card'].includes(key)
              ? 'fair'
              : 'neutral',
            'Not provided',
          ),
        );
      else
        for (const row of present) {
          const isUrl = /:(?:url|image|secure_url)$/.test(key);
          const url = isUrl ? C.safeUrl(row.value, audit.url) : null;
          dd.append(append(el('div'), url ? link(row.value, url) : el('span', row.value)));
        }
      append(values, el('dt', key), dd);
    }
    return card(
      title,
      el('p', group.length + ' declared tags · absent fields are shown below.', 'network-note'),
      values,
    );
  };
  const sharing = el('section', '', 'social-sharing'),
    modes = el('div', '', 'report-modes'),
    preview = el('div');
  modes.setAttribute('role', 'group');
  modes.ariaLabel = 'Sharing platform';
  function draw(platform) {
    socialPlatform = platform;
    for (const b of modes.children)
      b.setAttribute('aria-pressed', String(b.dataset.platform === platform));
    const isX = platform === 'x',
      ownKey = isX
        ? ['twitter:image', 'twitter:image:src'].find((k) => get(k))
        : ['og:image', 'og:image:secure_url'].find((k) => get(k)),
      fallbackKey = isX && !ownKey ? ['og:image', 'og:image:secure_url'].find((k) => get(k)) : null,
      key = ownKey || fallbackKey;
    const type = isX ? get('twitter:card') || 'summary_large_image' : 'summary_large_image';
    const item = el('article', '', 'sharing-card');
    item.dataset.platform = platform;
    item.dataset.cardType = type;
    const text = append(
      el('div', '', 'sharing-card-copy'),
      el('small', get('og:site_name') || audit.hostname, 'sharing-site'),
      el(
        'h3',
        (isX ? get('twitter:title') || get('og:title') : get('og:title')) ||
          audit.title ||
          'Untitled page',
      ),
      el(
        'p',
        (isX ? get('twitter:description') || get('og:description') : get('og:description')) ||
          audit.description ||
          'No description provided',
      ),
    );
    item.append(
      socialPreviewImage(
        key,
        key ? get(key) : '',
        (isX ? get('twitter:image:alt') : get('og:image:alt')) || 'Sharing image preview',
      ),
      text,
    );
    preview.replaceChildren(
      item,
      el(
        'p',
        (fallbackKey ? 'Using the declared Open Graph image for this X preview. ' : '') +
          'Illustrative preview; missing title/description can fall back to page metadata. Images load without cookies or referrer.',
        'network-note',
      ),
    );
  }
  for (const [id, label] of [
    ['og', 'Open Graph'],
    ['x', 'X Card'],
  ]) {
    const b = button(label, () => draw(id), 'row-action');
    b.dataset.platform = id;
    modes.append(b);
  }
  sharing.append(append(el('h2'), 'Sharing preview', helpButton('social')), modes, preview);
  draw(socialPlatform);
  return [
    sharing,
    metadata('Open Graph', 'og:', [
      'og:title',
      'og:type',
      'og:image',
      'og:url',
      'og:site_name',
      'og:description',
      'og:image:alt',
      'og:locale',
    ]),
    metadata('X Cards', 'twitter:', [
      'twitter:card',
      'twitter:site',
      'twitter:title',
      'twitter:image',
      'twitter:description',
      'twitter:image:alt',
      'twitter:creator',
    ]),
  ];
}

function hreflangs() {
  const rows = audit.hreflangs.map((x) => {
    const same = audit.hreflangs.filter((y) => y.lang.toLowerCase() === x.lang.toLowerCase());
    return {
      ...x,
      code: C.hreflangValid(x.lang),
      conflict: new Set(same.map((y) => y.url)).size > 1,
      _filters: [
        new Set(same.map((y) => y.url)).size > 1
          ? 'conflict'
          : !C.hreflangValid(x.lang) || !x.url
            ? 'invalid'
            : 'valid',
      ],
    };
  });
  return [
    rows.length
      ? table(['Language', 'URL', 'Markup check'], rows, {
          stack: false,
          headerHelp: {
            Language: [
              'Hreflang language',
              'The declared language and optional region. x-default is the fallback, not a separate language.',
              PageCheckHelp.hreflangs[2],
            ],
            'Markup check': [
              'Markup check',
              'Checks declaration syntax and duplicate conflicts only. A valid declaration does not mean the target returned HTTP 200 or has a return link. Target pages are not fetched.',
              PageCheckHelp.hreflangs[2],
            ],
          },
          filters: [
            ['all', 'All alternates'],
            ['valid', 'Format valid'],
            ['conflict', 'Conflicts'],
            ['invalid', 'Invalid'],
          ],
          getText: (r) => r.lang + ' ' + r.url,
          cells: (r) => [
            append(
              el('div', '', 'language-label'),
              el('b', r.lang),
              el(
                'small',
                (() => {
                  if (r.lang === 'x-default') return 'Default fallback';
                  try {
                    return new Intl.DisplayNames(['en'], { type: 'language' }).of(r.lang);
                  } catch {
                    return 'Unrecognized language';
                  }
                })(),
              ),
            ),
            link(r.url || 'Invalid / missing URL', r.url),
            append(
              el('div', '', 'hreflang-state'),
              badge(r.conflict || !r.code || !r.url ? 'warn' : 'pass'),
              el(
                'small',
                r.conflict
                  ? 'Conflicting URLs'
                  : !r.code
                    ? 'Invalid language format'
                    : !r.url
                      ? 'Invalid URL'
                      : 'Format valid · target not checked',
              ),
            ),
          ],
          exportRows: (r) => [
            r.lang,
            r.url,
            r.conflict ? 'Conflict' : r.code ? 'Format valid' : 'Invalid format',
          ],
        })
      : empty(
          'No hreflang declarations',
          'This is normal for a page without language alternatives.',
        ),
    append(
      el('details', '', 'report-explanation'),
      el('summary', 'Scope of this check'),
      el(
        'p',
        'Checks markup syntax, URLs and duplicate conflicts in this document. It does not fetch alternate pages, test return links, confirm language relevance, or check indexation. x-default is accepted.',
      ),
    ),
  ];
}
function jsonTree(raw) {
  const tree = el('div', '', 'json-tree');
  let used = 0;
  function node(key, value, depth) {
    if (++used > 500 || depth > 20)
      return el('p', '… Tree limit reached. Use raw JSON below.', 'muted');
    if (value === null || typeof value !== 'object') {
      const line = el('div', '', 'json-leaf');
      append(line, el('b', key + ': '), el('span', JSON.stringify(value)?.slice(0, 500)));
      return line;
    }
    const details = el('details'),
      entries = Object.entries(value),
      summary = el(
        'summary',
        key +
          (Array.isArray(value) ? ' [' : ' {') +
          entries.length +
          (Array.isArray(value) ? ' items]' : ' properties}'),
      );
    details.append(summary);
    let loaded = false;
    const load = () => {
      if (loaded || !details.open) return;
      loaded = true;
      const children = el('div', '', 'json-children');
      for (const [k, v] of entries.slice(0, 100)) children.append(node(k, v, depth + 1));
      if (entries.length > 100)
        children.append(el('p', '… ' + (entries.length - 100) + ' more. See raw JSON.', 'muted'));
      details.append(children);
    };
    details.addEventListener('toggle', load);
    if (depth === 0) {
      details.open = true;
      load();
    }
    return details;
  }
  try {
    tree.append(node('JSON-LD', JSON.parse(raw), 0));
  } catch {
    return null;
  }
  return tree;
}
function structuredBlock(schema, index) {
  const body = el('div'),
    modes = el('div', '', 'report-modes');
  modes.setAttribute('role', 'group');
  modes.ariaLabel = 'JSON-LD block ' + (index + 1) + ' view';
  function fields() {
    const rows = [];
    let visited = 0;
    function walk(value, path, depth = 0) {
      if (++visited > 800 || depth > 16 || rows.length >= 500) return;
      if (value && typeof value === 'object') {
        for (const [key, v] of Object.entries(value).slice(0, 100))
          walk(
            v,
            path + (Array.isArray(value) ? '[' + key + ']' : (path ? '.' : '') + key),
            depth + 1,
          );
      } else rows.push({ key: path, value: JSON.stringify(value)?.slice(0, 2000) ?? 'null' });
    }
    walk(JSON.parse(schema.raw), '');
    return append(
      el('div'),
      table(['Property', 'Value'], rows, {
        getText: (r) => r.key + ' ' + r.value,
        cells: (r) => [el('code', r.key), r.value],
        exportRows: (r) => [r.key, r.value],
      }),
      el(
        'small',
        'Local field projection · up to 500 scalar values and 16 levels. Use JSON for the complete block.',
        'muted',
      ),
    );
  }
  for (const mode of ['Tree', 'Fields', 'JSON']) {
    const b = button(
      mode,
      () => {
        for (const other of modes.children) other.setAttribute('aria-pressed', String(other === b));
        body.replaceChildren(
          mode === 'Tree'
            ? jsonTree(schema.raw)
            : mode === 'Fields'
              ? fields()
              : el('pre', schema.raw, 'code'),
        );
      },
      'row-action',
    );
    b.setAttribute('aria-pressed', String(mode === 'Tree'));
    b.disabled = !schema.valid && mode !== 'JSON';
    modes.append(b);
  }
  body.append(schema.valid ? jsonTree(schema.raw) : el('pre', schema.raw, 'code'));
  if (!schema.valid)
    for (const b of modes.children)
      b.setAttribute('aria-pressed', String(b.textContent === 'JSON'));
  const block = card(
    'JSON-LD block ' + (index + 1),
    append(
      el('div', '', 'schema-block-summary'),
      badge(schema.valid ? 'pass' : 'warn'),
      el(
        'span',
        schema.valid ? schema.types.join(', ') || 'No @type values detected' : schema.error,
      ),
    ),
    modes,
    body,
  );
  block.classList.add('schema-block');
  return block;
}
function structured() {
  return [
    overviewCounts(
      ['JSON-LD', 'Valid JSON', 'Microdata', 'RDFa'],
      [
        audit.schemas.length,
        audit.schemas.filter((x) => x.valid).length,
        audit.microdata,
        audit.rdfa,
      ],
      'Structured data counts',
    ),
    ...audit.schemas.map(structuredBlock),
    audit.schemas.length
      ? null
      : empty(
          'No JSON-LD observed',
          'This does not mean structured data is required for this page.',
        ),
    append(
      el('details', '', 'report-explanation'),
      el('summary', 'Validation boundary'),
      el(
        'p',
        'JSON syntax and detected types are inspected locally. This is not a full Schema.org or Google rich-result validator, and valid markup does not guarantee eligibility or display.',
      ),
    ),
  ];
}
function registrationFields(rows) {
  const t = el('table', '', 'registration-fields');
  t.ariaLabel = 'Domain registration fields';
  const body = el('tbody');
  const explanations = {
    Registrar:
      'The registrar named in the authoritative registry response; it may differ from the hosting provider.',
    'Registrar ID': 'The registrar IANA identifier, when published by the registry.',
    'Domain Creation':
      'The registry registration timestamp. This is not the date the website launched.',
    'Domain Expiration':
      'The expiration event published by the registry. Renewal or registrar records may differ.',
    'Last Changed':
      'The latest change event in this registry response. Other providers may have more recent records.',
    'Domain Status':
      'EPP status values returned by the registry. A transfer lock does not mean the website is unavailable.',
    'Name Servers':
      'Name servers published by the registry; these are not a live DNS resolution test.',
    DNSSEC:
      'Whether the registry reports a signed delegation. This does not validate the full DNSSEC chain.',
  };
  for (const [label, value] of rows) {
    const th = Object.assign(el('th'), { scope: 'row' });
    const field = append(el('span', '', 'field-label'), label);
    if (explanations[label])
      field.append(
        helpButton('registration-' + label, [label, explanations[label], PageCheckHelp.created[2]]),
      );
    th.append(field);
    body.append(append(el('tr'), th, append(el('td'), value)));
  }
  return append(t, body);
}
let whoisTab = 'rdap';
function whois() {
  const r = remote.rdap,
    d = remote.dns;
  const summary = r ? { ...r.summary, domain: r.domain, source: r.source } : remote.registration;
  const value = (v) =>
    v ||
    (!summary && !remote.registrationError && C.publicHost(audit.hostname)
      ? 'Loading…'
      : 'Not provided');
  const date = (v) =>
    v && Number.isFinite(Date.parse(v))
      ? new Date(v).toISOString().replace('T', ' ').slice(0, 19) + ' UTC'
      : value(null);
  const reg = card(
    'Domain registration · RDAP',
    registrationFields([
      ['Domain', summary?.domain || audit.hostname],
      ['Registrar', value(summary?.registrar)],
      ['Registrar ID', value(summary?.registrarId)],
      ['Domain Creation', date(summary?.registered)],
      ['Domain Expiration', date(summary?.expires)],
      ['Last Changed', date(summary?.changed)],
      ['Domain Status', value(summary?.statuses?.join(', '))],
      ['Name Servers', value(summary?.nameservers?.join(' · '))],
      [
        'DNSSEC',
        typeof summary?.dnssec === 'boolean'
          ? summary.dnssec
            ? 'Delegation signed'
            : 'Delegation not signed'
          : value(null),
      ],
      ...(summary?.source ? [['Source', link(summary.source, summary.source)]] : []),
    ]),
    el(
      'p',
      'Public registration summary loads automatically from the authoritative registry. Missing or redacted fields remain Not provided. Registration dates are not website launch dates.',
      'network-note',
    ),
  );
  reg.classList.add('registration-card');
  if (remote.registrationError && !summary)
    reg.append(
      signalStatus('fair', 'Public lookup unavailable'),
      el('p', remote.registrationError, 'network-note'),
      button(
        'Retry public lookup',
        () => {
          delete remote.registrationError;
          void loadRegistration();
          render();
        },
        'row-action',
      ),
    );
  const advanced = append(
    el('details', '', 'report-explanation'),
    el('summary', 'Full RDAP record · optional'),
    el(
      'p',
      'Fetch the full public record only when needed. Your browser may ask for access to the authoritative service.',
      'network-note',
    ),
  );
  advanced.open = remote.rdapExpanded === true || Boolean(r);
  advanced.addEventListener('toggle', () => {
    if (advanced.isConnected) remote.rdapExpanded = advanced.open;
  });
  advanced.append(
    button(
      'Prepare RDAP lookup',
      async () => {
        const target = audit.url;
        try {
          const value = await send({ type: 'provider', kind: 'rdap-target' });
          if (!value) throw Error('No authoritative RDAP service for this domain.');
          if (audit.url !== target) return;
          remote.rdapTarget = value;
          remote.rdapExpanded = true;
          if (active === 'whois') render();
        } catch (e) {
          notice(e.message, true);
        }
      },
      'row-action',
    ),
  );
  if (remote.rdapTarget)
    advanced.append(
      button(
        'Query ' + remote.rdapTarget.domain,
        () => runProvider('rdap', new URL(remote.rdapTarget.url).origin),
        'primary',
      ),
    );
  if (r) advanced.append(el('pre', JSON.stringify(r.data, null, 2), 'code'));
  reg.append(advanced);
  const dns = card(
    'DNS · Google Public DNS',
    el(
      'p',
      'Query A, AAAA, MX, NS, TXT and CAA records for ' +
        audit.hostname +
        '. Only the hostname is sent to dns.google. EDNS client subnet is suppressed.',
    ),
    button('Look up DNS records', () => runProvider('dns', 'https://dns.google'), 'primary'),
  );
  if (d)
    dns.append(
      table(
        ['Query', 'Status', 'Answer / TTL'],
        d.records.flatMap((x) =>
          x.answers.length
            ? x.answers.map((y) => [x.type, x.status, y.name + ' → ' + y.data + ' · TTL ' + y.TTL])
            : [[x.type, x.status, 'No answer records returned']],
        ),
      ),
    );
  const categories = el('div', '', 'report-filters phrase-tabs');
  categories.setAttribute('role', 'group');
  categories.ariaLabel = 'Domain report';
  for (const [key, label] of [
    ['rdap', 'Whois / RDAP'],
    ['dns', 'DNS'],
  ]) {
    const tab = button(
      label,
      () => {
        whoisTab = key;
        select();
      },
      'report-filter',
    );
    tab.dataset.domainReport = key;
    categories.append(tab);
  }
  function select() {
    reg.hidden = whoisTab !== 'rdap';
    dns.hidden = whoisTab !== 'dns';
    for (const tab of categories.children)
      tab.setAttribute('aria-pressed', String(tab.dataset.domainReport === whoisTab));
  }
  select();
  return [categories, reg, dns];
}
// Chrome only grants optional site access from a click, so the permission request stays first.
async function setSearchBadges(enabled, control) {
  control.disabled = true;
  try {
    if (
      enabled &&
      !(await chrome.permissions.request({
        origins: ['https://www.google.com/*'],
      }))
    )
      throw Error('Access was not granted. Search badges remain off.');
    await send({ type: 'search-config', enabled });
    settings.searchBadges = enabled;
    render();
    notice(
      enabled ? 'Search badges enabled for Google.com web results.' : 'Search badges removed.',
    );
  } catch (e) {
    notice(e.message, true);
  } finally {
    control.disabled = false;
  }
}
function searchBadgePrompt() {
  if (settings.searchBadges || settings.searchBadgesPromptDismissed) return null;
  const turnOn = button(
    'Turn on search badges',
    () => setSearchBadges(true, turnOn),
    'primary',
  );
  const prompt = card(
    'Google search badges · recommended',
    el(
      'p',
      'See domain popularity rank, registration date and Domain Rating below Google.com web results. One click to turn on; Chrome asks once to allow www.google.com. You can turn it off in Settings.',
    ),
    turnOn,
    button('Not now', () => {
      settings.searchBadgesPromptDismissed = true;
      void saveSettings({ searchBadgesPromptDismissed: true });
      render();
    }),
  );
  prompt.classList.add('search-badge-prompt');
  return prompt;
}
function searchSettings() {
  const control = button(
    settings.searchBadges ? 'Turn off search badges' : 'Enable Google search badges',
    () => setSearchBadges(!settings.searchBadges, control),
    settings.searchBadges ? '' : 'primary',
  );
  return card(
    'Google search badges · recommended',
    el(
      'p',
      'Show domain popularity rank and registration date below visible web results on Google.com. Recommended; one click to turn on. Up to 40 result rows per page; other Google country domains are not supported yet.',
    ),
    el(
      'p',
      'When enabled, result hostnames are sent to Tranco, the domain’s authoritative RDAP service, and FounderOmni’s free Ahrefs DR adapter. The adapter forwards only the domain to Ahrefs; its API key stays on the server. Search queries, titles and result paths are not sent. Tranco and RDAP see your IP; Ahrefs sees the server’s IP. Public data is cached in this browser session (up to 200 entries; rank 1 hour, DR and registration 24 hours). Some registries restrict browser access or omit dates.',
    ),
    control,
    button('Clear public lookup cache', async () => {
      await send({ type: 'clear-public-cache' });
      notice(
        'Public lookup cache cleared. Open badges keep their currently displayed text until the page is refreshed.',
      );
    }),
  );
}
function settingsView() {
  const c = card('Appearance & workflow');
  function setting(title, detail, key, options) {
    const select = el('select');
    for (const [value, label] of options) {
      const o = el('option', key === 'language' && value === 'auto' ? PageCheckI18n.translate(label) : label);
      o.value = value;
      if (key === 'language') o.setAttribute('translate', 'no');
      select.append(o);
    }
    select.value = settings[key];
    select.ariaLabel = title;
    select.addEventListener('change', () => {
      settings[key] = select.value;
      saveSettings({ [key]: select.value });
      theme();
      if (key === 'language') { localization.set(select.value); render(); }
    });
    if (key === 'language') select.setAttribute('data-language-selector', 'true');
    return append(
      el('div', '', 'setting'),
      append(
        el('div'),
        append(
          el('strong'),
          title,
          helpButton('setting-' + key, [title, detail, PageCheckHelp.settings[2]]),
        ),
        el('p', detail),
      ),
      select,
    );
  }
  c.append(
    setting('Language', 'Follow your browser, or choose an interface language. Page content stays in its original language.', 'language', PageCheckI18n.languageOptions()),
    setting('Theme', 'Choose light, dark or browser appearance.', 'theme', [
      ['auto', 'Follow system'],
      ['light', 'Light'],
      ['dark', 'Dark'],
    ]),
    setting(
      'Default report',
      'Used when opening a new audit.',
      'defaultTab',
      tabs.filter((x) => x[0] !== 'settings').map((x) => [x[0], x[1]]),
    ),
  );
  return [
    c,
    card(
      'Advanced audit options',
      profileControl,
      el(
        'p',
        'Page context is detected automatically. Override it only when the checklist needs a different context.',
      ),
      button('Open report window', openReportWindow),
      panelSwitchStatus
        ? append(
            el('details', '', 'report-explanation'),
            el('summary', 'Panel switch diagnostics'),
            el('pre', JSON.stringify(panelSwitchStatus, null, 2), 'code'),
          )
        : null,
      append(
        el('details', '', 'report-explanation'),
        el('summary', 'Audit context & actions'),
        priorityCard(),
        networkCard(),
        el('p', audit.scope),
      ),
    ),
    searchSettings(),
    card(
      'Data & permissions',
      el(
        'p',
        'Page audits stay on this device (up to five session reports; two-hour access expiry). Form values and editable content are excluded. Lookup data is cached for this browser session. Opening Overview or GEO checks the public source HTML and three same-origin site files without cookies. Overview and Whois also load public domain registration summaries. Popularity loads on opening its view; Google badges remain opt-in.',
      ),
      el(
        'p',
        'Founder Spotlight receives its product/placement IDs and short-lived delivery events; it never receives the audited URL or content. Spotlight can be hidden.',
      ),
      button('Revoke optional website access', async () => {
        const all = await chrome.permissions.getAll(),
          origins = (all.origins || []).filter(
            (x) => !x.includes('api.founderomni.com'),
          );
        if (origins.length) await chrome.permissions.remove({ origins });
        settings.searchBadges = false;
        await send({ type: 'search-config', enabled: false });
        render();
        notice('Optional website permissions revoked. Search badges are off.');
      }),
      button('Clear this audit’s remote results', () => {
        remote = {};
        refreshAnalysis();
        render();
        notice('Remote results cleared from this panel.');
      }),
    ),
    card(
      'Omni PageCheck',
      el('p', 'Version ' + C.VERSION, 'muted'),
      el(
        'p',
        'Free on-demand SEO & GEO inspection by FounderOmni. No subscription, paid lookup key, or page-content upload. Audit results are observations and guidance, not ranking guarantees.',
      ),
      append(
        el('p'),
        'Support: ',
        Object.assign(el('a', 'support@founderomni.com'), {
          href: 'mailto:support@founderomni.com',
        }),
      ),
    ),
  ];
}
const views = {
  overview: () => [searchBadgePrompt(), ...overview()],
  traffic,
  adsense,
  issues,
  geo,
  serp,
  density: densityView,
  headings,
  images,
  links,
  social,
  hreflangs,
  structured,
  whois,
  settings: settingsView,
};
function render() {
  if (!audit) return;
  localization.protect(audit);
  document.body.dataset.view = active;
  currentCSV = [];
  const tab = tabs.find((x) => x[0] === active);
  const title =
    active === 'traffic'
      ? 'Domain rank'
      : active === 'adsense'
        ? 'Google AdSense'
        : active === 'issues'
          ? 'SEO Issues'
          : tab[1];
  $('section-title').textContent = title;
  $('section-title').ariaLabel = title;
  const reportHelp = {
    traffic: 'popularity',
    adsense: 'ads',
    issues: 'issues',
    geo: 'geo',
    serp: 'serp',
    density: 'density',
    headings: 'headings',
    images: 'images',
    links: 'links',
    social: 'social',
    hreflangs: 'hreflangs',
    structured: 'structured',
    whois: 'created',
    settings: 'settings',
  }[active];
  if (reportHelp) $('section-title').append(helpButton(reportHelp));
  $('section-subtitle').textContent = tab[2];
  $('section-kicker').textContent =
    active === 'settings'
      ? 'YOUR PREFERENCES'
      : ['traffic', 'whois'].includes(active)
        ? 'PUBLIC DOMAIN DATA'
        : 'ON-PAGE INTELLIGENCE';
  $('scope-pill').textContent =
    active === 'traffic'
      ? 'Public domain data'
      : active === 'settings'
        ? 'On this device'
        : ['traffic', 'whois'].includes(active)
          ? 'Public data · optional'
          : 'Rendered page';
  const contextual = ['overview', 'issues', 'geo'].includes(active);
  if (profileControl) profileControl.hidden = false;
  $('context-note').hidden = true;
  profileControl.querySelector('select').value = pageType;
  profileControl.querySelector('option[value="auto"]').textContent =
    'Auto · ' + C.pageContext(audit).label;
  $('context-note').textContent =
    analysis.context.label +
    ' audit · ' +
    analysis.context.source +
    '. Page type is a heuristic you can override. Optional checks do not lower the score.';
  $('context-note').title = $('context-note').textContent;
  const nodes = views[active]();
  $('content').replaceChildren(...nodes.filter(Boolean));
  $('export').disabled = false;
  $('share').disabled = false;
  enhanceSelects();
  if (
    ['overview', 'geo'].includes(active) &&
    !remote.pageChecked &&
    !remote.pageLoading &&
    C.publicHost(audit.hostname)
  )
    void loadOverviewData();
  if (
    ['overview', 'whois'].includes(active) &&
    !remote.registration &&
    !remote.registrationLoading &&
    !remote.registrationError &&
    C.publicHost(audit.hostname)
  )
    void loadRegistration();
  if (active === 'traffic' && !remote.tranco && !remote.trancoLoading && !remote.trancoError)
    void loadPopularity();
  if (active === 'traffic' && !remote.domainRating && !remote.drLoading && !remote.drError)
    void loadDomainRating();
  for (const b of $('nav').querySelectorAll('button'))
    b.setAttribute('aria-current', b.dataset.tab === active ? 'page' : 'false');
}
function enhanceSelects() {
  for (const select of document.querySelectorAll('select')) {
    if (select.parentElement?.classList.contains('select-control')) continue;
    const wrapper = el('span', '', 'select-control');
    select.replaceWith(wrapper);
    wrapper.append(select, icon('chevronDown'));
  }
}
function initExport() {
  const trigger = $('export'),
    menu = $('export-menu'),
    control = $('export-control');
  trigger.append(icon('chevronDown'));
  function close(focus = false) {
    menu.hidden = true;
    trigger.setAttribute('aria-expanded', 'false');
    if (focus) trigger.focus();
  }
  function open(last = false) {
    const csv = menu.querySelector('[data-export="csv"]');
    const tableCount = [...$('content').querySelectorAll('.report-table')].filter(
      (n) => !n.closest('[hidden]') && n.getClientRects().length,
    ).length;
    csv.disabled = !currentCSV.length || tableCount !== 1;
    csv.setAttribute('aria-disabled', String(csv.disabled));
    $('csv-hint').textContent =
      tableCount > 1
        ? 'Use Copy CSV on the table you want'
        : tableCount === 1 && currentCSV.length
          ? currentCSV.length - 1 + ' matching rows in this report'
          : 'Open a table report first';
    menu.hidden = false;
    trigger.setAttribute('aria-expanded', 'true');
    const enabled = [...menu.querySelectorAll('button:not(:disabled)')];
    (last ? enabled.at(-1) : enabled[0])?.focus();
  }
  trigger.addEventListener('click', () => (menu.hidden ? open() : close(true)));
  trigger.addEventListener('keydown', (event) => {
    if (['ArrowDown', 'ArrowUp'].includes(event.key)) {
      event.preventDefault();
      open(event.key === 'ArrowUp');
    }
  });
  menu.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      close(true);
      return;
    }
    if (event.key === 'Tab') {
      close(true);
      return;
    }
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const enabled = [...menu.querySelectorAll('button:not(:disabled)')],
      index = enabled.indexOf(document.activeElement);
    const next =
      event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? enabled.length - 1
          : (index + (event.key === 'ArrowDown' ? 1 : -1) + enabled.length) % enabled.length;
    enabled[next]?.focus();
  });
  for (const b of menu.querySelectorAll('[data-export]'))
    b.addEventListener('click', () => {
      const format = b.dataset.export;
      close(true);
      if (!audit) return;
      if (format === 'json')
        download(
          'json',
          JSON.stringify({ version: C.VERSION, audit, analysis, remote, comparison }, null, 2),
          'application/json',
        );
      if (format === 'md') download('md', reportMarkdown(), 'text/markdown');
      if (format === 'csv' && currentCSV.length) download('csv', C.csv(currentCSV), 'text/csv');
    });
  document.addEventListener('pointerdown', (event) => {
    if (!control.contains(event.target)) close();
  });
}
function selectTab(id) {
  closeHelp();
  if (!views[id]) return;
  active = id;
  $('notice').hidden = true;
  render();
  window.scrollTo({ top: 0, behavior: 'instant' });
}
function download(ext, text, type) {
  const blob = new Blob([text], { type }),
    url = URL.createObjectURL(blob),
    a = el('a');
  a.href = url;
  a.download = 'omni-pagecheck-' + (audit?.hostname || 'report') + '.' + ext;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
function reportMarkdown() {
  return C.fixPlanMarkdown(audit, analysis) + '\n\n## Audit scope\n\n' + audit.scope;
}
async function copyFixPlan() {
  const text = reportMarkdown();
  try {
    await navigator.clipboard.writeText(text);
    notice('Fix plan copied. Nothing was uploaded; review it before sharing or applying changes.');
  } catch {
    download('md', text, 'text/markdown');
    notice('Clipboard unavailable here. Downloaded the local fix plan instead.');
  }
}
function syncLayoutButton() {
  const native =
    document.body.dataset.surface === 'sidepanel' ||
    new URLSearchParams(location.search).has('window');
  const narrow = innerWidth <= 440;
  const b = $('wide');
  b.replaceChildren(icon(native ? 'overlay' : narrow ? 'wide' : 'narrow'));
  b.dataset.targetSurface = native ? 'overlay' : 'resize';
  b.title = b.ariaLabel = native
    ? 'Switch to overlay'
    : narrow
      ? 'Widen overlay'
      : 'Narrow overlay';
}
function openReportWindow() {
  return send({ type: 'window' })
    .then(() => {
      if (new URLSearchParams(location.search).has('window')) window.close();
    })
    .catch((e) => notice(e.message, true));
}
let routingNative = false;
async function routeNativeReport(message = {}) {
  const query = new URLSearchParams(location.search);
  if (routingNative || query.has('window') || (session && query.get('surface') !== 'sidepanel'))
    return false;
  routingNative = true;
  try {
    const current = await chrome.windows.getCurrent();
    if (Number.isInteger(message.windowId) && message.windowId !== current.id) return false;
    const result = await send({ type: 'panel-bootstrap', windowId: current.id });
    if (
      result?.path &&
      /^panel\.html\?session=[-a-f0-9]{36}&surface=sidepanel$/.test(result.path)
    ) {
      const url = chrome.runtime.getURL(result.path);
      if (url !== location.href) {
        spotlightView?.stop();
        closeHelp();
        location.replace(url);
        return true;
      }
    } else if (!audit) $('compact-domain').textContent = 'Choose a page';
    return false;
  } catch (e) {
    notice(e.message, true);
    return false;
  } finally {
    routingNative = false;
  }
}
async function init() {
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && openHelp) {
      e.preventDefault();
      closeHelp(true);
    }
  });
  document.addEventListener('pointerdown', (e) => {
    if (openHelp && !openHelp.node.contains(e.target) && !e.target.closest('.help-button'))
      closeHelp();
  });
  window.addEventListener('resize', () => closeHelp());
  document.addEventListener(
    'scroll',
    (e) => {
      if (openHelp && !openHelp.node.contains(e.target)) closeHelp();
    },
    true,
  );
  for (const [id, label] of tabs) {
    const b = button('', () => selectTab(id));
    b.dataset.tab = id;
    b.title = label;
    b.ariaLabel = label;
    b.setAttribute('aria-current', 'false');
    append(
      b,
      icon(id),
      el('span', label, 'nav-full'),
      el(
        'span',
        { geo: 'GEO', serp: 'SERP', structured: 'Structured', whois: 'Whois', adsense: 'AdSense' }[
          id
        ] || label,
        'nav-short',
      ),
    );
    $('nav').append(b);
  }
  for (const name of ['share', 'refresh', 'wide', 'sidepanel', 'theme', 'close'])
    $(name).append(icon(name));
  initExport();
  $('share').addEventListener('click', () => {
    if (!audit) return;
    closeHelp();
    $('export-menu').hidden = true;
    $('export').setAttribute('aria-expanded', 'false');
    PageCheckShare.open({
      title: active === 'issues' ? 'SEO Issues' : tabs.find((t) => t[0] === active)[1],
      domain: audit.hostname,
      view: active,
      version: C.VERSION,
      content: $('content'),
      poweredURL: XOmniReferral.url('/'),
    });
  });
  profileControl = $('audit-context');
  $('page-profile').addEventListener('change', () => {
    pageType = $('page-profile').value;
    comparison = null;
    refreshAnalysis();
    render();
  });
  profileControl.firstChild.textContent = 'Page context ';
  profileControl.remove();
  $('brand').href = XOmniReferral.url('/');
  $('privacy').href = XOmniReferral.url('/privacy/');
  try {
    settings = {
      ...settings,
      ...(await chrome.storage.local.get('pagecheckSettings')).pagecheckSettings,
    };
  } catch {}
  if (!views[settings.defaultTab]) settings.defaultTab = 'overview';
  chrome.storage.onChanged.addListener((change, area) => {
    if (area !== 'local' || !change.pagecheckSettings) return;
    settings = { ...settings, ...change.pagecheckSettings.newValue };
    localization.set(settings.language);
    theme();
    if (audit && active === 'settings') render();
  });
  localization.set(settings.language);
  theme();
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', theme);
  $('theme').addEventListener('click', () => {
    settings.theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    saveSettings({ theme: settings.theme });
    theme();
  });
  $('refresh').addEventListener('click', async () => {
    try {
      $('refresh').disabled = true;
      const r = await send({ type: 'refresh' });
      if (audit.url !== r.audit.url) pageType = 'auto';
      comparison = C.compareAudits(audit, r.audit, { pageType });
      audit = r.audit;
      remote = {};
      refreshAnalysis();
      meta();
      render();
      notice('Audit refreshed from the current document.');
    } catch (e) {
      notice(e.message, true);
    } finally {
      $('refresh').disabled = false;
    }
  });
  $('wide').addEventListener('click', async () => {
    try {
      if (
        document.body.dataset.surface === 'sidepanel' ||
        new URLSearchParams(location.search).has('window')
      ) {
        await send({ type: 'overlay', view: active, pageType });
      } else {
        await send({ type: 'panel-width', width: innerWidth <= 440 ? 520 : 360 });
      }
    } catch (e) {
      notice(e.message, true);
    }
  });
  chrome.runtime.onMessage.addListener((m, sender) => {
    if (sender.id !== chrome.runtime.id || m?.session !== session) return;
    if (m.type === 'pagecheck-overlay-unavailable')
      notice(
        'Overlay could not load on this page. Your Chrome side panel is still available.',
        true,
      );
    if (m.type === 'pagecheck-docked' && document.body.dataset.surface === 'sidepanel')
      void send({ type: 'ready' })
        .then((r) => {
          audit = r.audit;
          pageType = r.ui?.pageType || 'auto';
          active = views[r.ui?.view] ? r.ui.view : 'overview';
          remote = {};
          refreshAnalysis();
          meta();
          render();
        })
        .catch((e) => notice(e.message, true));
  });
  $('close').addEventListener('click', () => {
    if (new URLSearchParams(location.search).has('window')) window.close();
    else send({ type: 'close' }).catch((e) => notice(e.message, true));
  });
  $('sidepanel').addEventListener('click', () => {
    if (!window.auditTabId) {
      notice('Open an audit from the toolbar first.', true);
      return;
    }
    chrome.sidePanel
      .open({ tabId: window.auditTabId })
      .then(async () => {
        if (
          document.body.dataset.surface !== 'sidepanel' &&
          !new URLSearchParams(location.search).has('window')
        )
          await send({ type: 'dock', view: active, pageType });
        if (new URLSearchParams(location.search).has('window')) window.close();
      })
      .catch((e) => notice(e.message, true));
  });
  chrome.runtime.onMessage.addListener((m, sender) => {
    if (sender.id === chrome.runtime.id && m?.type === 'pagecheck-panel-available')
      void routeNativeReport(m);
  });
  if (!session) {
    const error = new URLSearchParams(location.search).get('error');
    if (error) {
      notice('Audit could not be collected: ' + error, true);
      return;
    }
    document.body.dataset.surface = 'sidepanel';
    $('sidepanel').hidden = true;
    $('close').hidden = true;
    $('compact-domain').textContent = 'Loading audit…';
    void routeNativeReport();
    return;
  }
  try {
    if (await routeNativeReport()) return;
    const r = await send({ type: 'ready' });
    audit = r.audit;
    panelSwitchStatus = r.nativeClose;
    const nativeSurface =
      (new URLSearchParams(location.search).get('surface') === 'sidepanel' ||
        r.surface === 'sidepanel') &&
      !new URLSearchParams(location.search).has('window');
    document.body.dataset.surface = nativeSurface
      ? 'sidepanel'
      : new URLSearchParams(location.search).has('window')
        ? 'report'
        : 'overlay';
    $('sidepanel').hidden = nativeSurface;
    $('close').hidden = nativeSurface && !r.canClosePanel;
    window.auditTabId = r.tabId;
    pageType = ['auto', 'homepage', 'article', 'product', 'docs', 'general'].includes(
      r.ui?.pageType,
    )
      ? r.ui.pageType
      : 'auto';
    refreshAnalysis();
    active = views[r.ui?.view]
      ? r.ui.view
      : views[settings.defaultTab]
        ? settings.defaultTab
        : 'overview';
    meta();
    render();
    syncLayoutButton();
    spotlightView = PageCheckSpotlight.create({
      send,
      icon,
      hidden: settings.spotlightHidden,
      onHidden: (v) => {
        settings.spotlightHidden = v;
        saveSettings({ spotlightHidden: v });
      },
    });
    if (
      document.body.dataset.surface === 'overlay' &&
      new URLSearchParams(location.search).get('surface') === 'overlay'
    ) {
      // Do not reopen the native panel while its previous close is still pending.
      $('sidepanel').disabled = true;
      void send({ type: 'overlay-mounted' })
        .then((r) => {
          panelSwitchStatus = r.nativeClose;
          if (r.nativeClose?.error)
            notice(
              'Overlay is ready, but Chrome could not close its native panel: ' +
                r.nativeClose.error,
              true,
            );
        })
        .catch((e) => notice(e.message, true))
        .finally(() => {
          $('sidepanel').disabled = false;
        });
    }
  } catch (e) {
    notice(e.message, true);
  }
}
let rankResizeTimer;
window.addEventListener('resize', () => {
  syncLayoutButton();
  clearTimeout(rankResizeTimer);
  if (audit && active === 'traffic')
    rankResizeTimer = setTimeout(() => {
      if (audit && active === 'traffic') render();
    }, 80);
});
function meta() {
  $('compact-domain').textContent = audit.hostname;
  $('compact-domain').title = audit.url;
  $('domain').textContent = audit.hostname;
  $('timestamp').textContent =
    'Captured ' +
    new Date(audit.capturedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  $('scope').textContent = audit.truncated
    ? 'Large-page limits reached. Export includes the inspected subset.'
    : 'Local audit · page content stays on this device.';
}
void init();
