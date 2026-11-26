const test = require('node:test'),
  assert = require('node:assert/strict');
const S = require('../extension/search-results.js');
test('direct and traditional redirect destinations take precedence over displayed text', () => {
  assert.deepEqual(S.target('https://example.org/private-path', 'https://other.example.com'), {
    host: 'example.org',
    source: 'destination',
  });
  assert.deepEqual(S.target('/url?q=https%3A%2F%2Fwww.example.org%2Fsecret-path'), {
    host: 'www.example.org',
    source: 'destination',
  });
});
test('opaque Google goto uses the literal displayed URL without decoding or following tokens', () => {
  assert.deepEqual(
    S.target(
      '/goto?url=OPAQUE_RESULT&gsessionid=PRIVATE_TOKEN',
      'https://ahrefs.com › free-seo-tools',
    ),
    { host: 'ahrefs.com', source: 'displayed-url' },
  );
  assert.deepEqual(
    S.target('/goto?url=OPAQUE', '\u200ehttps://www.cmswire.com › digital-marketing › article…'),
    { host: 'www.cmswire.com', source: 'displayed-url' },
  );
});
test('missing or ambiguous visible domains are not guessed from brand labels or comments', () => {
  for (const text of [
    'Reddit · r/SEO',
    '150+ comments · 3 years ago',
    'Company https://example.org',
    'example.org › path',
    'https://…',
  ])
    assert.equal(S.target('/goto?url=OPAQUE', text), null);
});
test('display fallback is restricted to the supported Google goto route', () => {
  for (const href of [
    '/search?q=private',
    '/aclk?url=opaque',
    '/goto-elsewhere',
    'javascript:alert(1)',
    'data:text/html,x',
  ])
    assert.equal(S.target(href, 'https://example.org'), null);
});
test('active, credentialed, Google-internal and private-address targets are excluded', () => {
  for (const url of [
    'javascript:alert(1)',
    'file:///tmp/a',
    'https://u:p@example.org',
    'https://www.google.com/',
    'http://127.0.0.1/x',
    'http://10.0.0.1/x',
    'https://[::1]/',
    'http://localhost/',
    'https://foo.local/',
  ]) {
    assert.equal(S.target(url), null);
    assert.equal(S.target('/goto?url=OPAQUE', url), null);
  }
});
test('visible domain parsing strips bidi formatting and keeps only a public hostname', () => {
  assert.equal(
    S.displayedHost('https://www.example.org/private-path?hidden=1 › detail'),
    'www.example.org',
  );
  assert.equal(S.displayedHost('https://example.org@evil.example.com'), null);
});
