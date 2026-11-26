/* Free Ahrefs DR via the fixed FounderOmni adapter. Never sends URL paths, queries or content. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.PageCheckDomainRating = api;
})(globalThis, function () {
  'use strict';
  const ENDPOINT = 'https://api.founderomni.com/v1/domain-rating';
  function validate(data, domain, now = Date.now()) {
    if (
      data?.domain !== domain ||
      typeof data.domain_rating !== 'number' ||
      !Number.isFinite(data.domain_rating) ||
      data.domain_rating < 0 ||
      data.domain_rating > 100 ||
      data.version !== 'dr3' ||
      !Number.isFinite(Date.parse(data.checked_at)) ||
      Date.parse(data.checked_at) > now + 60000
    )
      throw Error('Ahrefs did not return a valid DR for this domain');
    return {
      domain,
      score: data.domain_rating,
      version: 'dr3',
      checkedAt: data.checked_at,
      source: 'https://ahrefs.com/',
      attribution: 'Domain Rating by Ahrefs',
    };
  }
  function create({ core, storage, read = fetch, now = Date.now }) {
    const pending = new Map();
    let epoch = 0,
      write = Promise.resolve(),
      unavailableUntil = 0;
    async function rating(domain, allowed = async () => {}) {
      if (typeof domain !== 'string' || !/^[a-z0-9.-]+$/i.test(domain) || !core.publicHost(domain))
        throw Error('Public hostname required for DR');
      domain = domain.toLowerCase();
      await allowed();
      const generation = epoch;
      const all =
          (await storage.get('pagecheckDomainRatingCache')).pagecheckDomainRatingCache || {},
        hit = all[domain];
      if (hit && now() - Date.parse(hit.checkedAt) < 86400000) {
        try {
          const value = validate(
            { domain, domain_rating: hit.score, version: hit.version, checked_at: hit.checkedAt },
            domain,
            now(),
          );
          await allowed();
          return value;
        } catch (e) {
          if (e?.message !== 'Ahrefs did not return a valid DR for this domain') throw e;
        }
      }
      if (unavailableUntil > now())
        throw Error('DR lookup is temporarily unavailable; retry shortly');
      if (pending.has(domain)) {
        const value = await pending.get(domain);
        await allowed();
        return value;
      }
      const task = (async () => {
        await allowed();
        const control = new AbortController(),
          timer = setTimeout(() => control.abort(), 14000);
        try {
          const response = await read(ENDPOINT, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ domain }),
            credentials: 'omit',
            referrerPolicy: 'no-referrer',
            redirect: 'error',
            signal: control.signal,
          });
          const reader = response.body?.getReader();
          if (!reader) throw Error('DR lookup returned an incomplete result');
          let size = 0,
            text = '';
          const decoder = new TextDecoder();
          try {
            for (;;) {
              const a = await reader.read();
              if (a.done) break;
              size += a.value.length;
              if (size > 16000) throw Error('DR response exceeded its size limit');
              text += decoder.decode(a.value, { stream: true });
            }
            text += decoder.decode();
          } finally {
            await reader.cancel().catch(() => {});
          }
          let data;
          try {
            data = JSON.parse(text);
          } catch {
            throw Error('DR lookup returned an unsupported response');
          }
          if (!response.ok) {
            if (data.code === 'not_configured') unavailableUntil = now() + 60000;
            else if (response.status === 429) unavailableUntil = now() + 60000;
            throw Error(
              data.code === 'not_configured'
                ? 'Ahrefs DR is not connected on the server yet'
                : response.status === 429
                  ? 'DR lookup capacity is temporarily limited'
                  : 'Ahrefs DR is temporarily unavailable',
            );
          }
          const value = validate(data, domain, now());
          await allowed();
          if (generation === epoch) {
            write = write
              .catch(() => {})
              .then(async () => {
                if (generation !== epoch) return;
                const current =
                  (await storage.get('pagecheckDomainRatingCache')).pagecheckDomainRatingCache ||
                  {};
                current[domain] = value;
                const entries = Object.entries(current)
                  .sort((a, b) => Date.parse(b[1].checkedAt) - Date.parse(a[1].checkedAt))
                  .slice(0, 200);
                await storage.set({ pagecheckDomainRatingCache: Object.fromEntries(entries) });
              });
            await write;
          }
          return value;
        } finally {
          clearTimeout(timer);
        }
      })();
      pending.set(domain, task);
      try {
        return await task;
      } finally {
        if (pending.get(domain) === task) pending.delete(domain);
      }
    }
    async function clear() {
      epoch++;
      unavailableUntil = 0;
      await write.catch(() => {});
      await storage.remove('pagecheckDomainRatingCache');
    }
    return { rating, clear };
  }
  return { ENDPOINT, validate, create };
});
