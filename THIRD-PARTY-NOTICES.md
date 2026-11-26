# Third-party components

Omni PageCheck bundles the following components. Each keeps its own license.

| Component | Version | License | Location |
| --- | --- | --- | --- |
| [tldts](https://github.com/remusao/tldts) (Thomas Parisot, Rémi Berson) | 7.4.22, unmodified UMD build with public-suffix data | MIT | `extension/vendor/tldts.js`, license in `extension/vendor/TLDTS-LICENSE.txt` |
| [html2canvas](https://github.com/niklasvh/html2canvas) (Niklas von Hertzen) | 1.4.1, unmodified build | MIT | `extension/vendor/html2canvas.js`, license in `extension/vendor/HTML2CANVAS-LICENSE.txt` |
| [Figtree](https://github.com/erikdkennedy/figtree) typeface (Latin subset) | — | SIL Open Font License 1.1 | `extension/data/figtree-latin.woff2`, license in `extension/data/Figtree-OFL.txt` |
| [IANA RDAP bootstrap](https://data.iana.org/rdap/dns.json) snapshot | published 2026-10-28 | public data | `extension/data/rdap-dns.json` |
| FounderOmni Spotlight worker, shared with [X-Omni Radar](https://github.com/FounderOmni/x-omni-radar) | — | MIT | `extension/spotlight-worker.js` |

html2canvas is used only to render the local report image. No remote code is loaded at runtime.

Omni PageCheck is an independent FounderOmni tool and is not affiliated with Google, X, Ahrefs, Tranco or any other referenced provider. Domain Rating values are shown with the attribution "Domain Rating by Ahrefs".
