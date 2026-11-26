/* Product-level attribution only. Shared worker compatibility name is intentional. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.XOmniReferral = api;
})(globalThis, function () {
  'use strict';
  const product = 'omni_pagecheck';
  function url(value = '/') {
    const u = new URL(value, 'https://founderomni.com');
    if (
      u.protocol !== 'https:' ||
      !['founderomni.com', 'www.founderomni.com'].includes(u.hostname) ||
      u.username ||
      u.password ||
      u.port
    )
      throw Error('Unsupported destination');
    u.hostname = 'founderomni.com';
    for (const key of [...u.searchParams.keys()])
      if (/^utm_/i.test(key)) u.searchParams.delete(key);
    for (const key of ['utm_source', 'utm_medium', 'utm_campaign'])
      u.searchParams.set(key, product);
    return u.href;
  }
  function maybe(value) {
    try {
      return url(value);
    } catch {
      return value;
    }
  }
  return { product, url, maybe, join: url('/auth/?mode=signup&next=%2Fdashboard%2F') };
});
