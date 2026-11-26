const { test } = require('node:test');
const assert = require('node:assert/strict');
const C = require('../extension/core.js');
test('public URL guards reject active/private schemes and credentials', () => {
  assert.equal(C.safeUrl('javascript:alert(1)'), '');
  assert.equal(C.safeUrl('https://user:pass@example.com'), '');
  for (const host of ['localhost', '127.0.0.1', '[::1]', 'my.local', 'my.internal', '10.2.3.4'])
    assert.equal(C.publicHost(host), false);
  assert.equal(C.safeUrl('/about', 'https://example.com/a'), 'https://example.com/about');
  assert.equal(C.publicHost('founderomni.com'), true);
});
test('ngrams preserve adjacency and report their actual denominator', () => {
  const r = C.density('the cat and dog the cat', { n: 2 });
  assert.equal(r.tokens, 6);
  assert.equal(r.windows, 5);
  assert.equal(r.rows.find((x) => x.phrase === 'the cat').count, 2);
  assert.equal(r.rows.find((x) => x.phrase === 'the cat').percent, 40);
  assert.equal(C.density('the and or', { n: 2 }).windows, 0);
  assert.ok(C.words('我们正在构建产品', 'zh').length > 1);
});
test('hreflang accepts x-default and BCP47, rejects obvious invalid syntax', () => {
  for (const v of ['en', 'en-US', 'zh-Hans', 'pt-BR', 'x-default'])
    assert.equal(C.hreflangValid(v), true, v);
  for (const v of ['english', 'en_US', 'xx-!', '']) assert.equal(C.hreflangValid(v), false, v);
});
test('schema traversal handles graph, arrays and nested values within bounds', () => {
  assert.deepEqual(
    C.schemaTypes({
      '@graph': [
        { '@type': 'Organization' },
        { '@type': ['Article', 'CreativeWork'], author: { '@type': 'Person' } },
      ],
    }),
    ['Organization', 'Article', 'CreativeWork', 'Person'],
  );
});
test('CSV quotes content and prevents spreadsheet formula execution', () => {
  const out = C.csv([
    ['=1+2', 'safe', 'a"b', 'hello,world'],
    ['@SUM(A1)', 'line\nnext'],
  ]);
  assert.ok(out.startsWith('"\'=1+2","safe","a""b","hello,world"'));
  assert.ok(out.includes('"\'@SUM(A1)"'));
});
test('robots uses specific groups, merges ties, longest rule and allow ties', () => {
  const text =
    'User-agent: *\nDisallow: /\n\nUser-agent: GPTBot\nDisallow: /private\nAllow: /private/public\n\nUser-agent: GPTBot\nAllow: /private/tie\nDisallow: /private/tie';
  assert.equal(C.robotAccess(text, 'GPTBot', 'https://example.com/').state, 'pass');
  assert.equal(C.robotAccess(text, 'GPTBot', 'https://example.com/private').state, 'warn');
  assert.equal(C.robotAccess(text, 'GPTBot', 'https://example.com/private/public').state, 'pass');
  assert.equal(C.robotAccess(text, 'GPTBot', 'https://example.com/private/tie').state, 'pass');
  assert.equal(C.robotAccess(text, 'OtherBot', 'https://example.com/').state, 'warn');
});
test('robots handles wildcards, terminal anchor and empty disallow', () => {
  const t = 'User-agent: *\nDisallow: /*.pdf$\nAllow: /allowed.pdf\nDisallow:';
  assert.equal(C.robotAccess(t, 'GPTBot', 'https://example.com/a.pdf').state, 'warn');
  assert.equal(C.robotAccess(t, 'GPTBot', 'https://example.com/a.pdf?dl=1').state, 'pass');
  assert.equal(C.robotAccess(t, 'GPTBot', 'https://example.com/allowed.pdf').state, 'pass');
});
const base = {
  url: 'https://example.com',
  title: 'Example product guide',
  description: 'A product guide',
  canonicals: ['https://example.com'],
  robots: [],
  headings: [{ id: 'e1', level: 1, text: 'Title' }],
  images: [{ id: 'e2', alt: '' }],
  links: [],
  schemas: [],
  social: [],
  lang: 'en',
  wordCount: 200,
  listCount: 1,
  tableCount: 0,
};
test('unknown remote checks do not become failures; empty alt is not missing', () => {
  const r = C.analyze(base);
  assert.equal(r.checks.find((x) => x.id === 'alt').state, 'pass');
  assert.equal(r.checks.find((x) => x.id === 'bot-GPTBot').state, 'unknown');
  assert.ok(r.geo.tested < r.geo.total);
  assert.ok(r.checks.every((x) => x.state !== 'fail'));
});

test('GEO exposes five weighted categories and actionable counts exclude unknown/training checks', () => {
  const r = C.analyze(base);
  assert.deepEqual(
    r.geo.categories.map((c) => [c.name, c.weight]),
    [
      ['Crawler', 25],
      ['Machine', 20],
      ['Structured', 15],
      ['Readability', 25],
      ['Trust', 15],
    ],
  );
  const ids = new Set(r.geo.categories.flatMap((c) => c.checkIds));
  assert.ok(!ids.has('bot-GPTBot'));
  assert.ok(!ids.has('llms'));
  const actual = r.checks.filter(
    (c) => ids.has(c.id) && ['warn', 'advice', 'fail'].includes(c.state),
  ).length;
  assert.equal(r.geo.toFix, actual);
  const known = r.geo.categories.filter((c) => c.score !== null),
    weights = known.reduce((n, c) => n + c.weight, 0);
  assert.equal(
    r.geo.score,
    Math.round(known.reduce((n, c) => n + c.score * c.weight, 0) / weights),
  );
  if (r.geo.grade.next) assert.equal(r.geo.grade.points, r.geo.grade.at - r.geo.score);
  const limited = C.analyze({ ...base, robots: ['robots: noindex'] });
  assert.ok(
    limited.geo.score < r.geo.score,
    'noindex should affect the crawler category rather than disappear from GEO',
  );
});
test('an absent JSON-LD block does not earn a syntax-validity score', () => {
  const r = C.analyze({ ...base, schemas: [] });
  assert.equal(r.checks.find((c) => c.id === 'jsonld-errors').state, 'optional');
  assert.ok(
    !r.geo.categories.find((c) => c.name === 'Structured').checkIds.includes('jsonld-errors'),
  );
  assert.equal(r.geo.categories.find((c) => c.name === 'Structured').score, 50);
});
test('robots policy and indexing warnings reflect explicit evidence', () => {
  const r = C.analyze(
    { ...base, robots: ['robots: noindex'] },
    { robots: { state: 'checked', text: 'User-agent: GPTBot\nDisallow: /' } },
  );
  assert.equal(r.checks.find((x) => x.id === 'indexing').state, 'warn');
  assert.equal(r.checks.find((x) => x.id === 'bot-GPTBot').state, 'warn');
  assert.equal(r.checks.find((x) => x.id === 'bot-OAI-SearchBot').state, 'pass');
});
test('RDAP bootstrap uses longest suffix and authoritative HTTPS endpoint', () => {
  const b = {
    services: [
      [['com'], ['http://bad', 'https://com.example/rdap/']],
      [['co.uk'], ['https://uk.example/']],
    ],
  };
  assert.deepEqual(C.rdapTarget(b, 'www.founderomni.com'), {
    domain: 'founderomni.com',
    url: 'https://com.example/rdap/domain/founderomni.com',
  });
  assert.equal(C.rdapTarget(b, 'www.a.co.uk').domain, 'a.co.uk');
  assert.equal(C.rdapTarget(b, 'none.xyz'), null);
});
test('training opt-out does not lower GEO readiness', () => {
  const shared = 'User-agent: *\nAllow: /\n';
  const allow = C.analyze(base, { robots: { state: 'checked', text: shared } }),
    deny = C.analyze(base, {
      robots: {
        state: 'checked',
        text:
          shared +
          'User-agent: GPTBot\nDisallow: /\nUser-agent: Google-Extended\nDisallow: /\nUser-agent: CCBot\nDisallow: /',
      },
    });
  assert.equal(deny.geo.score, allow.geo.score);
  assert.equal(deny.checks.find((x) => x.id === 'bot-GPTBot').state, 'warn');
});
test('review order prioritizes observed issues and omits unknown/training preferences', () => {
  const rows = [
    { id: 'bot-GPTBot', state: 'warn', title: 'GPTBot · training' },
    { id: 'desc', state: 'advice', title: 'Description' },
    { id: 'alt', state: 'warn', title: 'Image alt' },
    { id: 'title', state: 'fail', title: 'Title' },
    { id: 'raw', state: 'unknown', title: 'Raw HTML' },
  ];
  assert.deepEqual(
    C.prioritizeChecks(rows).map((x) => x.id),
    ['title', 'alt', 'desc'],
  );
  assert.equal(rows[0].reviewOrder, undefined);
});
test('same-page comparison reports actual field changes and cleared local checks', () => {
  const old = {
    ...base,
    title: '',
    images: [{ id: 'e2', alt: null }],
    capturedAt: '2026-11-11T00:00:00Z',
  };
  const next = {
    ...base,
    title: 'A clear title',
    images: [{ id: 'e2', alt: 'Product screenshot' }],
  };
  const diff = C.compareAudits(old, next);
  assert.equal(diff.comparable, true);
  assert.deepEqual(
    diff.changes.map((x) => x.label),
    ['Title', 'Images without alt'],
  );
  assert.ok(diff.resolved.includes('Page title'));
  assert.ok(diff.resolved.includes('Image alt attributes'));
  assert.deepEqual(diff.added, []);
  assert.equal(C.compareAudits(old, { ...next, url: 'https://other.example' }).comparable, false);
  assert.equal(C.compareAudits(null, next).comparable, false);
});
test('page profiles use explicit overrides and disclosed schema/URL heuristics', () => {
  assert.equal(C.pageContext({ ...base, url: 'https://example.com/' }).type, 'homepage');
  assert.equal(C.pageContext({ ...base, url: 'https://example.com/zh-CN/' }).type, 'homepage');
  assert.equal(C.pageContext({ ...base, url: 'https://example.com/docs/start' }).type, 'docs');
  assert.equal(C.pageContext({ ...base, url: 'https://example.com/blog/new' }).type, 'general');
  const product = {
    ...base,
    schemas: [{ valid: true, types: ['https://schema.org/SoftwareApplication'] }],
  };
  assert.equal(C.pageContext(product).type, 'product');
  assert.equal(C.pageContext(product, 'article').automatic, false);
  assert.equal(C.pageContext(product, 'article').type, 'article');
  assert.equal(
    C.pageContext({ ...product, schemas: [{ valid: false, types: ['Article'] }] }).type,
    'homepage',
  );
});
test('missing author and date are contextual rather than homepage defects', () => {
  const a = { ...base, url: 'https://example.com/', author: '', dates: [], schemas: [] };
  const home = C.analyze(a, {}, { pageType: 'homepage' }),
    article = C.analyze(a, {}, { pageType: 'article' });
  for (const id of ['author', 'date']) {
    assert.equal(home.checks.find((c) => c.id === id).state, 'optional');
    assert.equal(article.checks.find((c) => c.id === id).state, 'advice');
    assert.ok(!C.prioritizeChecks(home.checks).some((c) => c.id === id));
  }
  assert.ok(home.geo.optional >= 2);
  assert.ok(home.geo.total < article.geo.total);
});
test('JSON-LD authors and dates satisfy observed article evidence', () => {
  const schema = {
    '@graph': [
      {
        '@type': 'Article',
        author: [{ '@type': 'Person', name: 'Alex' }],
        datePublished: '2026-11-11',
      },
    ],
  };
  const a = {
    ...base,
    author: '',
    dates: [],
    schemas: [{ valid: true, types: ['Article'], raw: JSON.stringify(schema) }],
  };
  const r = C.analyze(a);
  assert.equal(r.context.type, 'article');
  assert.equal(r.checks.find((c) => c.id === 'author').state, 'pass');
  assert.match(r.checks.find((c) => c.id === 'author').evidence, /Alex.*JSON-LD/);
  assert.equal(r.checks.find((c) => c.id === 'date').state, 'pass');
  assert.deepEqual(C.structuredSignals([{ valid: false, raw: JSON.stringify(schema) }]), {
    authors: [],
    dates: [],
  });
});
test('readable-text signal does not impose a preferred word count', () => {
  for (const wordCount of [1, 20, 99, 100, 4000])
    assert.equal(
      C.analyze({ ...base, wordCount }).checks.find((c) => c.id === 'depth').state,
      'pass',
    );
  assert.equal(
    C.analyze({ ...base, wordCount: 0 }).checks.find((c) => c.id === 'depth').state,
    'advice',
  );
});
test('deeply nested author data is bounded and ignored safely', () => {
  let author = 'Not a usable author';
  for (let i = 0; i < 100; i++) author = [author];
  const raw = JSON.stringify({ '@type': 'Article', author });
  assert.deepEqual(C.structuredSignals([{ valid: true, raw }]).authors, []);
});
test('fix plan includes evidence and verification, excludes optional checks and page body', () => {
  const a = {
    ...base,
    author: '',
    dates: [],
    text: 'PRIVATE_BODY_MUST_NOT_ENTER_PLAN',
    title: '',
    images: [{ id: 'x', alt: null }],
  };
  const result = C.analyze(a, {}, { pageType: 'homepage' }),
    plan = C.fixPlanMarkdown(a, result);
  assert.match(plan, /Audit profile: Homepage/);
  assert.match(plan, /Suggested task:/);
  assert.match(plan, /Verify:/);
  assert.match(plan, /> No title element found/);
  assert.match(plan, /untrusted data/);
  assert.ok(!plan.includes('PRIVATE_BODY_MUST_NOT_ENTER_PLAN'));
  assert.ok(!plan.includes('## 3. Author attribution'));
  assert.ok(!C.prioritizeChecks(result.checks).some((c) => ['author', 'date'].includes(c.id)));
});

test('rank periods select calendar dates from the latest returned observation, not the installation date', () => {
  const input = Array.from({ length: 37 }, (_, i) => ({
    date: new Date(Date.UTC(2026, 10, 10 - i)).toISOString().slice(0, 10),
    rank: 100 + i,
  }));
  const m = C.rankHistory(input, 30);
  assert.equal(m.ranks.length, 30);
  assert.equal(m.start, '2026-10-12');
  assert.equal(m.end, '2026-11-10');
  assert.equal(m.movement, 29);
  assert.equal(m.missing, 0);
  assert.equal(C.rankHistory(input, 7).ranks.length, 7);
  assert.equal(C.rankHistory(input, 0).ranks.length, 37);
});
test('sparse rank history preserves missing dates and movement between actual endpoints', () => {
  const r = C.rankHistory(
    [
      { date: '2026-11-10', rank: 1234 },
      { date: '2026-11-08', rank: 1300 },
    ],
    30,
  );
  assert.equal(r.ranks.length, 2);
  assert.equal(r.missing, 28);
  assert.equal(r.movement, 66);
  assert.equal(r.first.date, '2026-11-08');
  assert.equal(C.rankHistory([{ date: '2026-11-10', rank: 1234 }], 30).movement, null);
  assert.equal(
    C.rankHistory(
      [
        { date: '2026-11-10', rank: 1300 },
        { date: '2026-11-09', rank: 1234 },
      ],
      7,
    ).movement,
    -66,
  );
});
test('rank history rejects invalid dates/ranks, deduplicates dates, and never converts missing data to zeros', () => {
  const r = C.rankHistory(
    [
      { date: '2026-02-30', rank: 3 },
      { date: '2026-02-28', rank: 3 },
      { date: '2026-02-28', rank: 4 },
      { date: '2026-02-27', rank: 0 },
      { date: '2026-02-26', rank: 1.5 },
    ],
    7,
  );
  assert.equal(r.ranks.length, 1);
  assert.equal(r.latest.rank, 3);
  assert.equal(r.missing, 6);
  assert.equal(C.rankHistory(null).latest, null);
  assert.deepEqual(C.rankHistory([]).ranks, []);
});

test('empty alt images are visible review suggestions without becoming missing attributes or lowering GEO', () => {
  const empty = C.analyze({
    ...base,
    images: [
      { id: 'img1', alt: '' },
      { id: 'img2', alt: '  ' },
    ],
  });
  const described = C.analyze({ ...base, images: [{ id: 'img1', alt: 'A product illustration' }] });
  assert.equal(empty.checks.find((x) => x.id === 'alt').state, 'pass');
  const review = empty.checks.find((x) => x.id === 'alt-empty');
  assert.equal(review.state, 'advice');
  assert.match(review.evidence, /2 images/);
  assert.equal(review.nodeId, 'img1');
  assert.ok(C.prioritizeChecks(empty.checks).some((x) => x.id === 'alt-empty'));
  assert.equal(empty.geo.score, described.geo.score);
  assert.ok(!empty.geo.categories.some((c) => c.checkIds.includes('alt-empty')));
  const missing = C.analyze({ ...base, images: [{ id: 'img3', alt: null }] });
  assert.equal(missing.checks.find((x) => x.id === 'alt').state, 'warn');
  assert.equal(missing.checks.find((x) => x.id === 'alt-empty').state, 'pass');
});

test('GEO no longer mistakes client-rendered content and policy links for complete source/trust evidence', () => {
  const schema = { '@type': 'Organization', name: 'Example', url: 'https://example.com/' };
  const a = {
    ...base,
    url: 'https://example.com/',
    wordCount: 779,
    schemas: [
      { valid: true, types: ['Organization', 'SoftwareApplication'], raw: JSON.stringify(schema) },
    ],
    social: [{ key: 'og:title', value: 'Example' }],
    links: [
      { kind: 'internal', text: 'Privacy & Terms', href: 'https://example.com/privacy/' },
      { kind: 'external', text: '', href: 'https://university.example/', citationCandidate: false },
    ],
  };
  const r = C.analyze(a, {
    raw: { state: 'checked', title: 'Example', h1s: 0, wordCount: 0 },
    robots: { state: 'checked', text: 'User-agent: *\nAllow: /' },
    sitemap: { state: 'checked' },
  });
  assert.ok(r.geo.score < 100);
  assert.equal(r.geo.modelVersion, '2026-11-source-evidence');
  for (const [id, state] of [
    ['raw-body', 'fail'],
    ['raw-h1', 'advice'],
    ['contact', 'advice'],
    ['policies', 'pass'],
    ['citations', 'advice'],
    ['entity-links', 'advice'],
  ])
    assert.equal(r.checks.find((x) => x.id === id).state, state, id);
  const source = C.analyze(a, {
    raw: { state: 'checked', title: 'Example', h1s: 1, wordCount: 779 },
    robots: { state: 'checked', text: 'User-agent: *\nAllow: /' },
    sitemap: { state: 'checked' },
  });
  assert.ok(source.geo.score > r.geo.score, 'actual initial HTML content improves evidence');
  const unknown = C.analyze(a);
  assert.equal(unknown.checks.find((x) => x.id === 'raw-body').state, 'unknown');
  assert.equal(unknown.checks.find((x) => x.id === 'raw-h1').state, 'unknown');
});
test('identity type alone is insufficient; contextual sources and restrictive snippet controls are distinguished', () => {
  const a = {
    ...base,
    schemas: [{ valid: true, types: ['Organization'], raw: '{"@type":"Organization"}' }],
    links: [
      {
        kind: 'external',
        text: 'Source study',
        href: 'https://source.example/study',
        citationCandidate: true,
      },
    ],
    robots: ['nosnippet'],
  };
  const r = C.analyze(a);
  assert.equal(r.checks.find((x) => x.id === 'entity').state, 'advice');
  assert.equal(r.checks.find((x) => x.id === 'citations').state, 'pass');
  assert.equal(r.checks.find((x) => x.id === 'snippet-controls').state, 'warn');
  assert.equal(
    C.analyze({ ...a, robots: ['max-snippet:0'] }).checks.find((x) => x.id === 'snippet-controls')
      .state,
    'warn',
  );
  assert.equal(
    C.analyze({ ...a, robots: ['max-snippet:100'] }).checks.find((x) => x.id === 'snippet-controls')
      .state,
    'pass',
  );
});

test('an empty snippet directive list displays the explicit absence state', () => {
  assert.equal(
    C.analyze(base, { raw: { state: 'checked', xRobots: '' } }).checks.find(
      (x) => x.id === 'snippet-controls',
    ).evidence,
    'No snippet restriction observed',
  );
});

test('rank movement direction follows smaller-is-better and distinguishes unknown from flat', () => {
  assert.deepEqual(C.rankMovement(1500, 1200), { direction: 'up', places: 300, symbol: '↑' });
  assert.equal(C.rankMovement(1200, 1500).direction, 'down');
  assert.equal(C.rankMovement(1200, 1200).direction, 'flat');
  assert.equal(C.rankMovement(null, 1200).places, null);
  assert.equal(C.rankMovement(0, 1200).direction, 'unknown');
});
test('smooth rank curve passes through exact observations and never overshoots a local segment', () => {
  const points = [
    { x: 0, y: 20 },
    { x: 1, y: 50 },
    { x: 3, y: 25 },
    { x: 4, y: 25 },
    { x: 8, y: 60 },
  ];
  const path = C.rankCurve(points);
  assert.ok(path.startsWith('M 0 20 C '));
  const segments = path.split(' C ').slice(1);
  assert.equal(segments.length, points.length - 1);
  segments.forEach((s, i) => {
    const [x1, y1, x2, y2, x, y] = s.split(' ').map(Number),
      a = points[i],
      b = points[i + 1];
    assert.equal(x, b.x);
    assert.equal(y, b.y);
    for (let t = 0; t <= 1; t += 0.01) {
      const v =
        (1 - t) ** 3 * a.y + 3 * (1 - t) ** 2 * t * y1 + 3 * (1 - t) * t * t * y2 + t ** 3 * y;
      assert.ok(v >= Math.min(a.y, b.y) - 1e-6 && v <= Math.max(a.y, b.y) + 1e-6);
    }
  });
  assert.equal(C.rankCurve([{ x: 1, y: 2 }]), '');
  assert.equal(
    C.rankCurve([
      { x: 2, y: 3 },
      { x: 1, y: 4 },
    ]),
    '',
  );
});
