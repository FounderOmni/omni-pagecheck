/* Pure Google result-domain resolution. No navigation, redirect fetch, or provider call. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.PageCheckSearchResults = api;
})(globalThis, function () {
  'use strict';
  const GOOGLE = 'https://www.google.com';
  function externalHost(value) {
    try {
      const u = new URL(value),
        host = u.hostname.toLowerCase();
      if (
        !['https:', 'http:'].includes(u.protocol) ||
        u.username ||
        u.password ||
        !host.includes('.') ||
        host === 'google.com' ||
        host.endsWith('.google.com') ||
        /^[\d.]+$/.test(host) ||
        /[:\[\]]/.test(host) ||
        /(?:^|\.)(?:localhost|local|internal|invalid|test|onion)$/.test(host)
      )
        return null;
      return host;
    } catch {
      return null;
    }
  }
  function displayedHost(value) {
    const text = String(value || '')
      .slice(0, 1000)
      .replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '')
      .trim();
    const match = text.match(/^https?:\/\/[^\s\/?#›»…]+/i);
    return match ? externalHost(match[0]) : null;
  }
  function target(href, displayedURL = '') {
    try {
      const u = new URL(href, GOOGLE);
      if (u.origin === GOOGLE && u.pathname === '/url') {
        const host = externalHost(u.searchParams.get('q') || u.searchParams.get('url'));
        return host ? { host, source: 'destination' } : null;
      }
      if (u.origin === GOOGLE && u.pathname === '/goto') {
        const explicit = externalHost(u.searchParams.get('url'));
        if (explicit) return { host: explicit, source: 'destination' };
        const host = displayedHost(displayedURL);
        return host ? { host, source: 'displayed-url' } : null;
      }
      const host = externalHost(u.href);
      return host ? { host, source: 'destination' } : null;
    } catch {
      return null;
    }
  }
  return Object.freeze({ target, displayedHost });
});
