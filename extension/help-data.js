/* Original concise explanations with primary-source links. */
globalThis.PageCheckHelp = {
  'seo-alt-empty': [
    'Empty image alternative text',
    'An empty alt attribute can correctly mark a decorative or redundant image. Review informative images individually; this is a suggestion, not a confirmed failure, and does not lower the GEO score.',
    'https://www.w3.org/WAI/tutorials/images/decorative/',
  ],
  issues: [
    'Review checklist',
    'Observed issues, items to review and optional checks are separate. Filter by status or category and open a recommendation to inspect its evidence. The fix plan uses this page’s selected context.',
    'https://developers.google.com/search/docs/fundamentals/seo-starter-guide',
  ],
  serp: [
    'Search preview',
    'Edit a local preview of the title and description. These edits do not modify the website. Search engines can rewrite both fields and their layout varies with the query and device.',
    'https://developers.google.com/search/docs/appearance/snippet',
  ],
  indexation: [
    'Indexation searches',
    'Open a site: search in a search engine. Its returned count may be approximate or incomplete; it is not an authoritative indexed-page total. The links perform no automatic search or scraping.',
    'https://developers.google.com/search/docs/monitor-debug/search-operators/all-search-site',
  ],
  density: [
    'Phrase density',
    'Counts contiguous phrases in the inspected visible text. Percentage is occurrences divided by eligible phrase positions. Stopword-only phrases can be excluded without joining words across gaps. There is no target keyword density recommended by Google.',
    'https://developers.google.com/search/docs/fundamentals/creating-helpful-content',
  ],
  social: [
    'Social metadata',
    'Open Graph and Twitter Card properties describe a sharing preview. This report lists the page’s declarations; a social platform may cache or replace them. Remote preview images are not automatically fetched.',
    'https://ogp.me/',
  ],
  hreflangs: [
    'Language alternatives',
    'These declarations connect localized versions of a page. This local check validates language formats, URLs and conflicting duplicate declarations. It does not fetch the other pages to verify reciprocal links.',
    'https://developers.google.com/search/docs/specialty/international/localized-versions',
  ],
  structured: [
    'Structured data',
    'JSON-LD syntax, declared types, microdata and RDFa counts are inspected locally. Valid JSON is not a complete rich-result eligibility check. Use a type-specific validator to inspect required properties.',
    'https://developers.google.com/search/docs/appearance/structured-data/intro-structured-data',
  ],
  dns: [
    'DNS records',
    'Public DNS responses describe the hostname’s declared records, including answer TTL. No answer does not by itself mean the website is offline. This optional lookup sends only the public hostname to Google Public DNS.',
    'https://developers.google.com/speed/public-dns/docs/doh',
  ],
  adstxt: [
    'ads.txt',
    'A public text file listing authorized digital advertising sellers declared by the site. Its presence does not prove that ads are currently serving or that a particular ad impression was authorized.',
    'https://iabtechlab.com/ads-txt/',
  ],
  popularity: [
    'Domain rank',
    'A daily domain rank from the public Tranco research list, combining provider rankings over a rolling 30-day period. The 7/30-day chart selector only changes which daily observations are displayed. A smaller number indicates a higher relative position. Rank movement is not a monthly visit estimate or a search-engine ranking. Missing observations are left blank.',
    'https://tranco-list.eu/methodology',
  ],
  settings: [
    'Preferences and permissions',
    'Appearance and report preferences are saved locally. Optional website access can be revoked here. Chrome controls the native side-panel width: drag its edge to give reports more space.',
    'https://developer.chrome.com/docs/extensions/reference/api/sidePanel',
  ],
  title: [
    'Title tag',
    'The document title helps identify a page in browser tabs and search results. The counter uses a 60-character writing guide, not a Google limit: displayed titles depend on pixel width and may be rewritten.',
    'https://developers.google.com/search/docs/appearance/title-link',
  ],
  description: [
    'Meta description',
    'A summary supplied by this page. Search engines may instead select text that matches the query. The 160-character counter is a writing guide, not a ranking rule or a display guarantee.',
    'https://developers.google.com/search/docs/appearance/snippet',
  ],
  keywords: [
    'Meta keywords',
    'These are the keywords declared in the page metadata. Google Search does not use the meta keywords tag for indexing or ranking. A missing value is informational.',
    'https://developers.google.com/search/docs/crawling-indexing/special-tags',
  ],
  url: [
    'Page URL',
    'The address of the document inspected in this tab. URL fragments can identify a position inside the page; they do not necessarily identify another document.',
    'https://developers.google.com/search/docs/crawling-indexing/url-structure',
  ],
  canonical: [
    'Canonical URL',
    'The preferred URL declared by the page for duplicate or similar content. A canonical is a signal; search engines can choose a different URL.',
    'https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls',
  ],
  created: [
    'Domain creation',
    'The registration event returned by the authoritative public RDAP service for the registered domain, including the parent domain for a hosted subdomain. It is not the launch date of this website.',
    'https://www.icann.org/rdap',
  ],
  expires: [
    'Domain expiration',
    'The expiration event published by the registry. Some registries omit it or show a date that differs from a registrar account. An old date alone does not establish that the domain is available.',
    'https://www.icann.org/rdap',
  ],
  favicon: [
    'Favicon',
    'The declared icon is requested in the inspected page’s origin with cookies and referrer omitted, limited to 128 KB, and converted locally into a 32px PNG. Only that inline preview is displayed by the extension. CORS or format failures keep a manual link.',
    'https://developers.google.com/search/docs/appearance/favicon-in-search',
  ],
  ssr: [
    'Source HTML comparison',
    'Compare a cookie-free HTML fetch (which a site service worker may intercept) with the rendered page. This can reveal metadata that depends on JavaScript. Response differences can also reflect personalization or bot controls; this does not prove full server-side rendering.',
    'https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics',
  ],
  robots: [
    'Robots meta tag',
    'Indexing and preview instructions declared in the rendered document. These are separate from robots.txt crawl rules and HTTP X-Robots-Tag headers.',
    'https://developers.google.com/search/docs/crawling-indexing/robots-meta-tag',
  ],
  header: [
    'X-Robots-Tag',
    'Indexing directives returned in the HTTP response header of the cookie-free public HTML request. Unknown means the response could not be checked, not that indexing is allowed.',
    'https://developers.google.com/search/docs/crawling-indexing/robots-meta-tag',
  ],
  robotsfile: [
    'robots.txt',
    'Site-level crawl rules retrieved from the root of this origin. The file can describe rules for different crawlers, but it cannot prove that a crawler gets past a WAF or login screen.',
    'https://developers.google.com/search/docs/crawling-indexing/robots/intro',
  ],
  sitemap: [
    'XML sitemap',
    'A sitemap lists URLs the site wants crawlers to discover. Availability here means an XML sitemap format was observed at the root path, not that every URL is indexed.',
    'https://developers.google.com/search/docs/crawling-indexing/sitemaps/overview',
  ],
  analytics: [
    'Google Analytics',
    'A matching Google Analytics or Tag Manager script was observed in this document. This does not prove that data collection is configured or currently active.',
    'https://support.google.com/analytics/answer/9304153',
  ],
  ads: [
    'Google AdSense',
    'An AdSense publisher identifier was observed in this page markup. A script or ID does not prove that ads are currently serving or that the account is approved.',
    'https://support.google.com/adsense/answer/9274516',
  ],
  words: [
    'Word count',
    'Segmented words in inspected visible text. Hidden content, form values and editable fields are excluded. Languages and visibility rules can produce different counts in different tools.',
    'https://developers.google.com/search/docs/fundamentals/creating-helpful-content',
  ],
  language: [
    'Document language',
    'The lang attribute on the document element. It helps describe the language of the page; hreflang describes links to language alternatives.',
    'https://developer.mozilla.org/en-US/docs/Web/HTML/Global_attributes/lang',
  ],
  opengraph: [
    'Open Graph',
    'Open Graph tags describe the title, description, image and URL a sharing service may use. The values shown here are declarations observed on this page, not a guarantee of the rendered card.',
    'https://ogp.me/',
  ],
  xcards: [
    'X Cards',
    'twitter: tags describe a card for links shared on X. X may also use Open Graph fallback values. This report shows the explicit tags present in the document.',
    'https://developer.x.com/en/docs/x-for-websites/cards/overview/markup',
  ],
  headings: [
    'Headings',
    'Counts of visible H1 through H6 elements in the inspected document. A useful hierarchy follows the content structure; more headings do not automatically mean better SEO.',
    'https://developer.mozilla.org/en-US/docs/Web/HTML/Element/Heading_Elements',
  ],
  images: [
    'Image summary',
    'Counts include inspected image elements. Missing alt differs from explicitly empty alt, which can be appropriate for decorative images. Missing image titles are informational.',
    'https://developers.google.com/search/docs/appearance/google-images',
  ],
  links: [
    'Link summary',
    'Counts describe links present in this page. Internal uses the same hostname; external uses another hostname. Mail, telephone and unsupported schemes stay in Other and are included in total. Dofollow means no nofollow attribute was observed, not a promise that an engine follows it.',
    'https://developers.google.com/search/docs/crawling-indexing/qualify-outbound-links',
  ],
  geo: [
    'GEO score',
    'A local checklist score across five categories: crawler access 25%, machine readability 20%, structured data 15%, content and citability 25%, and trust 15%. Unknown categories are excluded and remaining weights are normalized. This is our disclosed heuristic, not AITDK’s score or a prediction of AI citations.',
    'https://developers.google.com/search/docs/appearance/ai-features',
  ],
  fixes: [
    'To fix',
    'The number of assessed scored checks marked issue, review or suggestion. Untested checks, optional signals and training preferences are excluded. Review each recommendation in the context of this page.',
    'https://developers.google.com/search/docs/fundamentals/creating-helpful-content',
  ],
  Crawler: [
    'AI crawler access',
    'Observed robots policy and indexing directives. Search and user-triggered fetchers are shown separately from training crawlers. Public files cannot verify the response every bot receives.',
    'https://developers.google.com/search/docs/crawling-indexing/robots/intro',
  ],
  Machine: [
    'Machine readability',
    'Language, canonical metadata, social metadata and the inspected server HTML help describe what is available without relying solely on rendered JavaScript. Unknown network checks remain unscored.',
    'https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics',
  ],
  Structured: [
    'Structured data',
    'Checks for parseable JSON-LD and identity markup. Syntax and a declared type do not prove rich-result eligibility or that a search engine accepts the data.',
    'https://developers.google.com/search/docs/appearance/structured-data/intro-structured-data',
  ],
  Readability: [
    'Content and citability',
    'Observable headings, image alternatives, lists, tables and external references help a reader follow the page. We do not impose an ideal word count or predict citation increases.',
    'https://developers.google.com/search/docs/fundamentals/creating-helpful-content',
  ],
  Trust: [
    'Trust and E-E-A-T',
    'Checks for HTTPS, identity links, authors and dates. Byline and date recommendations depend on page type. These observed signals do not certify credibility or expertise.',
    'https://developers.google.com/search/docs/fundamentals/creating-helpful-content',
  ],
};
