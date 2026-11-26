<p align="center">
  <img src="extension/icons/icon-128.png" width="96" height="96" alt="Omni PageCheck logo">
</p>

<h1 align="center">Omni PageCheck — SEO &amp; GEO Audit</h1>

<p align="center">
  <strong>A free Chrome extension that checks the page you are on for SEO and GEO signals, shows the evidence behind each result and suggests what to improve next.</strong><br>
  Built by <a href="https://founderomni.com/?utm_source=github&amp;utm_medium=referral&amp;utm_campaign=omni-pagecheck">FounderOmni</a>, the growth hub for founders.
</p>

<p align="center">
  <a href="https://chromewebstore.google.com/detail/aaakambggljckoecfknkffdccamldccf"><img alt="Chrome Web Store" src="https://img.shields.io/chrome-web-store/v/aaakambggljckoecfknkffdccamldccf?label=Chrome%20Web%20Store&amp;logo=googlechrome&amp;logoColor=white&amp;color=1f6f43"></a>
  <img alt="Manifest V3" src="https://img.shields.io/badge/Manifest-V3-1f6f43">
  <a href="LICENSE"><img alt="MIT License" src="https://img.shields.io/badge/license-MIT-1f6f43"></a>
  <img alt="10 languages" src="https://img.shields.io/badge/languages-10-1f6f43">
</p>

<p align="center">
  <a href="https://chromewebstore.google.com/detail/aaakambggljckoecfknkffdccamldccf"><strong>Add to Chrome — it's free</strong></a>
  ·
  <a href="https://founderomni.com/extensions/omni-pagecheck/?utm_source=github&amp;utm_medium=referral&amp;utm_campaign=omni-pagecheck">Product page</a>
  ·
  <a href="https://founderomni.com/privacy/#omni-pagecheck">Privacy</a>
</p>

![Omni PageCheck: see your page more clearly](docs/images/banner.png)

## What it does

Open any public web page, click the toolbar icon (or press <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>O</kbd>) and Omni PageCheck opens a report in Chrome's side panel or in an adjustable overlay. Core page audits need no account and no paid API key.

**Inspect the current page**

- **Overview:** title, description, keywords, canonical URL, indexing directives, domain dates and page structure.
- **Issues:** observed evidence, items to review and practical next steps, each with an explanation and a source link. Copy a fix plan in one click.
- **GEO readiness:** a transparent technical and content checklist for AI search (crawler access, machine readability, structured data, content quality and trust signals). The score is a local readiness checklist, not a prediction of rankings or AI citations.
- **Headings:** hierarchy, code and table views, with a control that locates each heading on the page.
- **Images:** thumbnails, alt text, URLs, dimensions and loading observations.
- **Links:** internal and external destinations and anchor text, with on-page locate controls.
- **Social:** declared Open Graph and X Card metadata with image previews.
- **More:** keyword density, SERP preview (desktop and mobile), hreflang, structured data, public registration (RDAP/WHOIS) and DNS.

**Public domain signals**

- Tranco domain-rank observations and trends. Tranco rank is a relative popularity signal, not monthly visits or a Google position.
- Domain Rating by Ahrefs when available. Missing or limited responses stay clearly labeled.
- Optional Google.com result annotations that show domain rank, registration dates and DR for visible result domains. They are off by default and need your approval for Google.com access.

**Work your way**

- Light and dark themes, side-panel or overlay layouts.
- Export local reports, or create a shareable report image. Sharing renders an image on your device; it does not publish or upload your page.
- Ten interface languages: English, Simplified Chinese, Traditional Chinese, Spanish, Brazilian Portuguese, French, German, Japanese, Korean and Italian.

## Screenshots

| Overview | GEO readiness |
| --- | --- |
| ![Overview report](docs/images/01-overview.png) | ![GEO readiness score](docs/images/02-geo-readiness.png) |
| **SEO issues** | **Image audit** |
| ![SEO issues with evidence](docs/images/03-seo-issues.png) | ![Image audit](docs/images/04-image-audit.png) |
| **Heading hierarchy** | |
| ![Heading hierarchy](docs/images/05-heading-hierarchy.png) | |

Screenshots use a fictional sample page on `example.org`.

## Install

**From the Chrome Web Store (recommended)**

[Install Omni PageCheck](https://chromewebstore.google.com/detail/aaakambggljckoecfknkffdccamldccf). It updates automatically.

**From source**

1. Clone this repository: `git clone https://github.com/FounderOmni/omni-pagecheck.git`
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and select the `extension/` folder.
4. Pin Omni PageCheck, open any http(s) page and click the icon.

Requires Chrome 116 or later.

## Permissions and why they are needed

| Permission | Why |
| --- | --- |
| `activeTab` | Read the current page only after you click the toolbar icon, to collect its metadata, structure and evidence. |
| `scripting` | Run the packaged page collector and the optional overlay on the page you selected. No remote code is downloaded. |
| `storage` | Keep your preferences, UI language and short-lived audit caches on this device. |
| `sidePanel` | Show the report beside the page without replacing it. |
| `https://api.founderomni.com/*` | Fetch the domain-only Ahrefs DR adapter and the Founder Spotlight cards. It never receives page text, search terms or result URL paths. |
| Optional `http://*/*`, `https://*/*` | Requested only when a check needs it, for example public `robots.txt`, sitemaps, `llms.txt`, favicons or Google.com result annotations. You can revoke it in Chrome at any time. |

## Privacy

- Page analysis runs in your browser. Inspected page content, reports and exports stay on your device.
- Public lookups contact the relevant site, Tranco, authoritative RDAP services, Google Public DNS or FounderOmni's Ahrefs adapter as needed, and send only the public domain or hostname.
- Founder Spotlight is a small, hideable community placement. It receives product and placement identifiers plus qualified impression and click receipts, never your audited page.
- No remote code and no third-party analytics SDKs.

Full details: [PRIVACY.md](PRIVACY.md) and the [FounderOmni privacy policy](https://founderomni.com/privacy/#omni-pagecheck).

## Development

```sh
git clone https://github.com/FounderOmni/omni-pagecheck.git
cd omni-pagecheck
npm test          # 100+ unit tests, Node.js 20 or later, no dependencies to install
```

```
extension/        Manifest V3 extension (load this folder unpacked)
  background.js   service worker: routing, side panel, overlay, public lookups
  collector.js    page collector injected into the selected tab
  core.js         audit rules, GEO checklist and scoring
  panel.*         report UI
  _locales/       Chrome store strings in 10 languages
  vendor/         pinned tldts and html2canvas builds (MIT)
tests/            Node test runner unit tests
docs/images/      screenshots
```

Bug reports and pull requests are welcome. For product support, email support@founderomni.com.

## About FounderOmni

<a href="https://founderomni.com/?utm_source=github&amp;utm_medium=referral&amp;utm_campaign=omni-pagecheck"><img src="https://founderomni.com/assets/founderomni-beaver-corporate-v2-512.png" width="64" align="left" alt="FounderOmni logo"></a>

**[FounderOmni](https://founderomni.com/?utm_source=github&utm_medium=referral&utm_campaign=omni-pagecheck) — one growth hub, built for founders.** From idea to launch, from launch to growth. Pay less, get more done.

<br clear="left">

Omni PageCheck gives you a quick check of one page. **[Omni SEO & GEO](https://founderomni.com/seo-geo/?utm_source=github&utm_medium=referral&utm_campaign=omni-pagecheck)** goes further: it tracks your SEO and AI visibility across your whole site over time. The rest of the workspace:

| Product | What it does |
| --- | --- |
| [Omni Web Analytics](https://founderomni.com/web-analytics/?utm_source=github&utm_medium=referral&utm_campaign=omni-pagecheck) | Understand traffic and visitor journeys. |
| [Omni SEO & GEO](https://founderomni.com/seo-geo/?utm_source=github&utm_medium=referral&utm_campaign=omni-pagecheck) | Track SEO and AI visibility. |
| [Omni Social](https://founderomni.com/social/?utm_source=github&utm_medium=referral&utm_campaign=omni-pagecheck) | Plan and publish across 12 channels. |
| [Omni Email](https://founderomni.com/email/?utm_source=github&utm_medium=referral&utm_campaign=omni-pagecheck) | Campaigns, subscribers and automations. |
| [Omni Forms](https://founderomni.com/forms/?utm_source=github&utm_medium=referral&utm_campaign=omni-pagecheck) | Build forms and collect responses. |
| [Omni Schedule](https://founderomni.com/schedule/?utm_source=github&utm_medium=referral&utm_campaign=omni-pagecheck) | Share availability and book meetings. |
| [Omni Sign](https://founderomni.com/sign/?utm_source=github&utm_medium=referral&utm_campaign=omni-pagecheck) | Prepare, send and sign agreements. |
| [Omni Links](https://founderomni.com/links/?utm_source=github&utm_medium=referral&utm_campaign=omni-pagecheck) | Create trackable links and QR codes. |
| [Omni Affiliates](https://founderomni.com/affiliates/?utm_source=github&utm_medium=referral&utm_campaign=omni-pagecheck) | Run partner programs and commissions. |

**Free for founders:** [110 free website tools](https://founderomni.com/tools/?utm_source=github&utm_medium=referral&utm_campaign=omni-pagecheck) · [Resources](https://founderomni.com/resources/?utm_source=github&utm_medium=referral&utm_campaign=omni-pagecheck) · [Founder Spotlight](https://founderomni.com/spotlight/?utm_source=github&utm_medium=referral&utm_campaign=omni-pagecheck) · [Showcase](https://founderomni.com/showcase/?utm_source=github&utm_medium=referral&utm_campaign=omni-pagecheck) · [Blog](https://founderomni.com/blog/?utm_source=github&utm_medium=referral&utm_campaign=omni-pagecheck)

**Also from FounderOmni:** [X-Omni Radar](https://github.com/FounderOmni/x-omni-radar), a free Chrome extension that finds rising posts on X.

👉 **[Try FounderOmni free](https://founderomni.com/?utm_source=github&utm_medium=referral&utm_campaign=omni-pagecheck)** · [Pricing](https://founderomni.com/pricing/?utm_source=github&utm_medium=referral&utm_campaign=omni-pagecheck) · [X](https://x.com/FounderOmni) · [LinkedIn](https://www.linkedin.com/company/founderomni/) · [YouTube](https://www.youtube.com/@FounderOmni)

## License

The source code is released under the [MIT License](LICENSE). Bundled third-party components keep their own licenses; see [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).

The FounderOmni and Omni PageCheck names and logos are trademarks of FounderOmni and are not covered by the MIT License.

Omni PageCheck is an independent tool. It is not affiliated with or endorsed by Google, X, Ahrefs, Tranco or any other data provider it references.
