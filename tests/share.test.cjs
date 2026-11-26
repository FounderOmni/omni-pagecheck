const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const ctx = {
  window: { addEventListener() {} },
  chrome: { runtime: { getURL: (path) => 'chrome-extension://test/' + path } },
};
vm.createContext(ctx);
vm.runInContext(
  fs.readFileSync(require('node:path').join(__dirname, '../extension/share.js'), 'utf8'),
  ctx,
);
const S = ctx.PageCheckShare;
test('share filenames hide the site only on request and never create a path', () => {
  assert.equal(
    S.filename('EXAMPLE.ORG', 'overview', false),
    'omni-pagecheck-example.org-overview.png',
  );
  assert.equal(
    S.filename('private.example', 'images', true, new Date('2026-11-11')),
    'omni-pagecheck-images-2026-11-11.png',
  );
  const name = S.filename('../bad/path?x=1', '../../links', false);
  assert.ok(!/[\\/?:<>]/.test(name));
  assert.ok(name.length < 220);
});
test('share embeds bounded raster data and packaged icons, never arbitrary remote or blob images', () => {
  assert.equal(S.safeImage('data:image/png;base64,aGVsbG8='), true);
  assert.equal(S.safeImage('chrome-extension://test/icons/icon-128.png'), true);
  for (const url of [
    'data:image/png;base64,' + 'A'.repeat(900001),
    'https://example.org/private.png',
    'http://127.0.0.1/x',
    'blob:https://example.org/a',
    'file:///tmp/image.png',
    'data:image/svg+xml,<svg/>',
    'chrome-extension://other/icons/a.png',
  ])
    assert.equal(S.safeImage(url), false);
});
