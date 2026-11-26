/* Free public domain data. Never accepts a caller-provided provider URL. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.PageCheckPublicData = api;
})(globalThis, function () {
  'use strict';
  const GOOGLE = 'https://www.google.com/*';
  const TRANCO = 'https://tranco-list.eu/*';
  function isGoogleSearch(value) {
    try {
      const u = new URL(value);
      return u.origin === 'https://www.google.com' && u.pathname === '/search';
    } catch {
      return false;
    }
  }
  function registrationDetails(data, now = Date.now()) {
    const array = (v) => (Array.isArray(v) ? v.slice(0, 100) : []);
    const clean = (v) =>
      typeof v === 'string'
        ? v
            .replace(/[\u0000-\u001f]/g, '')
            .trim()
            .slice(0, 253)
        : '';
    const dates = (action, future = false) =>
      array(data?.events)
        .filter(
          (x) =>
            x?.eventAction === action &&
            typeof x.eventDate === 'string' &&
            Number.isFinite(Date.parse(x.eventDate)) &&
            (future || Date.parse(x.eventDate) <= now),
        )
        .map((x) => x.eventDate)
        .sort((a, b) => Date.parse(b) - Date.parse(a));
    const registrar = array(data?.entities).find((x) => array(x?.roles).includes('registrar'));
    const card = Array.isArray(registrar?.vcardArray) ? array(registrar.vcardArray[1]) : [];
    const name = card.find((x) => Array.isArray(x) && x[0] === 'fn' && typeof x[3] === 'string');
    const id = array(registrar?.publicIds).find(
      (x) => x?.type === 'IANA Registrar ID' && /^\d{1,9}$/.test(String(x.identifier)),
    );
    return {
      registered: dates('registration')[0] || null,
      expires: dates('expiration', true)[0] || null,
      changed: dates('last changed')[0] || null,
      registrar: clean(name?.[3]) || null,
      registrarId: id ? String(id.identifier) : null,
      statuses: array(data?.status).map(clean).filter(Boolean),
      nameservers: array(data?.nameservers)
        .map((x) => clean(x?.ldhName))
        .filter(Boolean),
      dnssec:
        typeof data?.secureDNS?.delegationSigned === 'boolean'
          ? data.secureDNS.delegationSigned
          : null,
    };
  }
  function create({
    core,
    parser,
    read,
    bootstrap,
    storage,
    now = Date.now,
    sleep = (ms) => new Promise((r) => setTimeout(r, ms)),
  }) {
    const pending = new Map(),
      cooldown = new Map();
    let tail = Promise.resolve(),
      last = 0,
      queued = 0,
      epoch = 0;
    function domain(host, privateSuffix = true) {
      if (
        typeof host !== 'string' ||
        host.length > 253 ||
        host !== host.toLowerCase() ||
        !core.publicHost(host)
      )
        throw Error('A public hostname is required');
      const parsed = parser.parse(host, {
        allowPrivateDomains: privateSuffix,
        validateHostname: true,
      });
      if (!parsed.domain || (!parsed.isIcann && !parsed.isPrivate))
        throw Error('No recognized public suffix');
      return parsed.domain;
    }
    async function cached(kind, host, ttl, task) {
      const key = kind + ':' + host;
      if (pending.has(key)) return pending.get(key);
      if (pending.size >= 30) throw Error('Lookup queue is full. Try again shortly.');
      const generation = epoch;
      const run = (async () => {
        const entries = (await storage.get('pagecheckPublicCache')).pagecheckPublicCache || {};
        const hit = Object.hasOwn(entries, key) ? entries[key] : null;
        if (hit && now() - hit.at < ttl && now() >= hit.at) return hit.value;
        const value = await task();
        // Serialize cache writes so overlapping domains cannot overwrite one another.
        cacheWrite = cacheWrite
          .catch(() => {})
          .then(async () => {
            if (generation !== epoch) return;
            const all = (await storage.get('pagecheckPublicCache')).pagecheckPublicCache || {};
            all[key] = { at: now(), value };
            const rows = Object.entries(all)
              .filter(([, v]) => now() - v.at < 86400000)
              .sort((a, b) => b[1].at - a[1].at)
              .slice(0, 200);
            await storage.set({ pagecheckPublicCache: Object.fromEntries(rows) });
          });
        await cacheWrite;
        return value;
      })();
      pending.set(key, run);
      try {
        return await run;
      } finally {
        pending.delete(key);
      }
    }
    let cacheWrite = Promise.resolve();
    function queue(task, allowed) {
      if (queued >= 24) throw Error('Lookup queue is full. Try again shortly.');
      queued++;
      const run = tail
        .catch(() => {})
        .then(async () => {
          const wait = Math.max(last + 1100, cooldown.get('tranco') || 0) - now();
          if (wait > 60000) throw Error('Tranco is rate limited. Try again later.');
          if (wait > 0) await sleep(wait);
          await allowed();
          last = now();
          return task();
        })
        .finally(() => queued--);
      tail = run;
      return run;
    }
    async function tranco(host, allowed = async () => {}) {
      const name = domain(host);
      await allowed();
      return cached('tranco', name, 3600000, () =>
        queue(async () => {
          const response = await read(
            'https://tranco-list.eu/api/ranks/domain/' + encodeURIComponent(name),
            { type: 'json', limit: 100000, publicCors: true },
          );
          if (response.status === 429) {
            const seconds = Number(response.retryAfter),
              date = Date.parse(response.retryAfter);
            const delay =
              Number.isFinite(seconds) && seconds > 0
                ? seconds * 1000
                : Number.isFinite(date)
                  ? Math.max(60000, date - now())
                  : 60000;
            cooldown.set('tranco', now() + Math.min(86400000, Math.max(60000, delay)));
          }
          if (!response.ok) throw Error('Tranco returned HTTP ' + response.status);
          if (!Array.isArray(response.text?.ranks)) throw Error('Invalid Tranco response');
          const ranks = core.rankHistory(response.text.ranks, 0).ranks;
          return {
            host: name,
            ranks,
            source: 'https://tranco-list.eu',
            checkedAt: new Date(now()).toISOString(),
          };
        }, allowed),
      );
    }
    async function target(host) {
      const name = domain(host, false);
      return core.rdapTarget(await bootstrap(), host, name);
    }
    async function registration(host, allowed = async () => {}) {
      await allowed();
      const t = await target(host);
      if (!t) throw Error('No authoritative RDAP service');
      return cached('registration-v3', t.domain, 86400000, async () => {
        const origin = new URL(t.url).origin;
        if ((cooldown.get(origin) || 0) > now()) throw Error('RDAP is rate limited');
        await allowed();
        // Public RDAP CORS only, no extra host privilege or third-party proxy.
        const r = await read(t.url, { type: 'json', limit: 800000, publicCors: true });
        if (r.status === 429) cooldown.set(origin, now() + 3600000);
        if (!r.ok) throw Error('RDAP returned HTTP ' + r.status);
        let received;
        try {
          received = new URL('https://' + r.text.ldhName).hostname;
        } catch {}
        if (received !== t.domain) throw Error('RDAP response did not match the domain');
        return {
          domain: t.domain,
          ...registrationDetails(r.text, now()),
          source: t.url,
          checkedAt: new Date(now()).toISOString(),
        };
      });
    }
    async function clear() {
      epoch++;
      await cacheWrite.catch(() => {});
      await storage.remove('pagecheckPublicCache');
    }
    return { domain, tranco, target, registration, clear };
  }
  return { GOOGLE, TRANCO, isGoogleSearch, registrationDetails, create };
});
