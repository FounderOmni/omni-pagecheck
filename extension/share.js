'use strict';
// Local report snapshots only. No provider, upload, or remote image proxy.
(() => {
  const WIDTH = 400,
    MAX_REPORT_HEIGHT = 12000;
  const make = (tag, text = '', cls = '') => {
    const n = document.createElement(tag);
    n.textContent = text;
    if (cls) n.className = cls;
    return n;
  };
  function filename(domain, view, hideDomain, date = new Date()) {
    const clean = (value) =>
      String(value || '')
        .toLowerCase()
        .replace(/[^a-z0-9.-]+/g, '-')
        .slice(0, 90)
        .replace(/^[.-]+|[.-]+$/g, '') || 'report';
    return (
      'omni-pagecheck-' +
      (hideDomain
        ? clean(view) + '-' + date.toISOString().slice(0, 10)
        : clean(domain) + '-' + clean(view)) +
      '.png'
    );
  }
  function safeImage(src) {
    return (
      (String(src || '').length <= 900000 &&
        /^data:image\/(png|webp|jpeg);base64,[a-z0-9+/=]+$/i.test(src || '')) ||
      String(src || '').startsWith(chrome.runtime.getURL('icons/'))
    );
  }
  // Do not clone a remote img first: even a detached clone can start a request.
  function cloneReport(node) {
    if (node.nodeType !== Node.ELEMENT_NODE) return node.cloneNode(false);
    if (['SCRIPT', 'IFRAME', 'VIDEO', 'AUDIO', 'OBJECT', 'EMBED'].includes(node.tagName))
      return document.createTextNode('');
    if (node.tagName === 'IMG') {
      const src = node.getAttribute('src');
      if (!safeImage(src)) return make('span', 'Image not embedded', 'share-image-omitted');
      const image = make('img');
      for (const name of ['alt', 'class', 'width', 'height', 'title']) {
        if (node.hasAttribute(name)) image.setAttribute(name, node.getAttribute(name));
      }
      image.src = src;
      return image;
    }
    const copy = node.cloneNode(false);
    for (const child of node.childNodes) copy.append(cloneReport(child));
    if (['INPUT', 'SELECT', 'TEXTAREA'].includes(node.tagName)) {
      copy.value = node.value;
      if ('checked' in node) copy.checked = node.checked;
    }
    return copy;
  }
  function clean(snapshot) {
    for (const n of snapshot.querySelectorAll(
      '.search-badge-prompt,.tools,.report-modes,.report-filters,.plan-actions,.issue-filter-options,.form-grid,.table-summary button,.locate-icon,.image-locate,.image-preview-area button,.help-button,textarea,script,iframe,video,audio',
    ))
      n.remove();
    for (const select of snapshot.querySelectorAll('select')) {
      const value = make(
        'span',
        select.selectedOptions[0]?.textContent || select.value,
        'share-static-value',
      );
      if (select.parentElement?.classList.contains('select-control'))
        select.parentElement.replaceWith(value);
      else select.replaceWith(value);
    }
    for (const input of snapshot.querySelectorAll('input')) {
      const value = input.type === 'checkbox' ? (input.checked ? 'On' : 'Off') : input.value;
      if (value) input.replaceWith(make('span', value, 'share-static-value'));
      else input.remove();
    }
    for (const n of snapshot.querySelectorAll('button')) {
      if (n.matches('.ssr-switch'))
        n.replaceWith(
          make(
            'span',
            n.getAttribute('aria-checked') === 'true' ? 'Comparison on' : 'Comparison off',
            'share-static-value',
          ),
        );
      else if (
        n.matches('.link-locate,.status-filter,.summary-jump,.to-fix,.geo-category-button')
      ) {
        const span = make('span', '', n.className);
        span.append(...n.childNodes);
        n.replaceWith(span);
      } else n.remove();
    }
    // html2canvas does not reliably exclude closed <details> bodies. Materialize
    // only the visible disclosure content before measuring or rendering it.
    for (const details of [...snapshot.querySelectorAll('details')].reverse()) {
      let summary = details.querySelector(':scope > summary');
      if (!summary) {
        summary = make('summary', 'Details');
        details.prepend(summary);
      }
      if (!details.open)
        for (const child of [...details.childNodes]) if (child !== summary) child.remove();
      details.open = true;
      summary.classList.add('share-disclosure-summary');
    }
    for (const n of snapshot.querySelectorAll('img')) {
      if (!safeImage(n.getAttribute('src')))
        n.replaceWith(make('span', 'Image not embedded', 'share-image-omitted'));
      else {
        n.removeAttribute('srcset');
        n.removeAttribute('loading');
      }
    }
    for (const pre of snapshot.querySelectorAll('pre')) {
      if (pre.textContent.length > 20000) {
        pre.textContent =
          pre.textContent.slice(0, 20000) +
          '\n… Long text shortened; export JSON for the complete data.';
        pre.dataset.shareShortened = 'true';
      }
    }
    for (const n of snapshot.querySelectorAll('[id]')) n.removeAttribute('id');
    snapshot.id = 'content';
    snapshot.classList.add('share-export-content');
    snapshot.removeAttribute('aria-live');
    return snapshot;
  }
  let dialog = null,
    generation = 0,
    imageURL = null,
    imageBlob = null,
    trigger = null,
    renderHost = null;
  let scrollPosition = null;
  function close() {
    generation++;
    if (imageURL) URL.revokeObjectURL(imageURL);
    imageURL = null;
    imageBlob = null;
    renderHost?.remove();
    renderHost = null;
    if (dialog?.open) dialog.close();
    dialog?.remove();
    dialog = null;
    document.body.classList.remove('share-open');
    if (scrollPosition) {
      const main = document.querySelector('main');
      if (main) {
        main.scrollTop = scrollPosition.mainY;
        main.scrollLeft = scrollPosition.mainX;
      }
      window.scrollTo({ left: scrollPosition.x, top: scrollPosition.y, behavior: 'instant' });
      scrollPosition = null;
    }
    trigger?.focus({ preventScroll: true });
    trigger = null;
  }
  function open({ title, domain, view, version, content, poweredURL }) {
    if (!content || dialog) return;
    const main = document.querySelector('main');
    scrollPosition = {
      x: window.scrollX,
      y: window.scrollY,
      mainX: main?.scrollLeft || 0,
      mainY: main?.scrollTop || 0,
    };
    const snapshot = clean(cloneReport(content));
    trigger = document.activeElement;
    dialog = make('dialog', '', 'share-dialog');
    dialog.id = 'share-dialog';
    dialog.ariaLabel = 'Share report image';
    const top = make('header', '', 'share-topbar');
    const back = make('button', '←', 'share-back');
    back.ariaLabel = 'Back to the report';
    back.title = back.ariaLabel;
    back.addEventListener('click', close);
    const heading = make('h1', 'Share');
    top.append(back, heading, make('span', title, 'share-report-name'));
    const scroll = make('div', '', 'share-preview-scroll');
    const state = make('p', 'Drawing the image…', 'share-state');
    state.setAttribute('role', 'status');
    const preview = make('img', '', 'share-preview');
    preview.alt = 'The report image as it will be shared';
    preview.hidden = true;
    scroll.append(state, preview);
    const bottom = make('footer', '', 'share-controls');
    const label = make('label', '', 'share-hide-row');
    const copyLabel = make('span');
    copyLabel.append(make('b', 'Hide domain in title'));
    const privacy = make(
      'small',
      'Only the image header and filename are hidden. URLs and report content may still identify this site.',
    );
    copyLabel.append(privacy);
    const hide = make('input');
    hide.type = 'checkbox';
    hide.setAttribute('role', 'switch');
    hide.ariaLabel = 'Hide domain in title';
    label.append(copyLabel, hide);
    const buttons = make('div', '', 'share-buttons');
    const copy = make('button', 'Copy image', 'primary');
    const download = make('button', 'Download PNG');
    buttons.append(copy, download);
    const file = make('small', '', 'share-file');
    const result = make('p', '', 'share-result');
    result.setAttribute('role', 'status');
    const powered = make('a', 'Powered by Omni PageCheck · FounderOmni ↗', 'share-powered-link');
    powered.href = poweredURL;
    powered.target = '_blank';
    powered.rel = 'noopener noreferrer';
    bottom.append(label, buttons, file, result, powered);
    dialog.append(top, scroll, bottom);
    document.body.append(dialog);
    dialog.addEventListener('cancel', (e) => {
      e.preventDefault();
      close();
    });
    document.body.classList.add('share-open');
    dialog.showModal();
    const created = new Date();
    const busy = (value) => {
      copy.disabled = value;
      download.disabled = value;
      hide.disabled = value;
    };
    async function draw() {
      const token = ++generation;
      busy(true);
      result.textContent = '';
      state.hidden = false;
      state.textContent = 'Drawing the image…';
      preview.hidden = true;
      if (imageURL) URL.revokeObjectURL(imageURL);
      imageURL = null;
      imageBlob = null;
      const host = make('div', '', 'share-render-host');
      renderHost = host;
      const sheet = make('article', '', 'share-sheet');
      sheet.dataset.shareCapture = 'true';
      sheet.style.width = WIDTH + 'px';
      const header = make('header', '', 'share-sheet-header');
      const logo = make('img');
      logo.src = chrome.runtime.getURL('icons/icon-128.png');
      logo.alt = '';
      const identity = make('div');
      identity.append(
        make('strong', hide.checked ? title : domain),
        make('span', hide.checked ? 'Local report snapshot' : title + ' · Local report snapshot'),
      );
      header.append(logo, identity);
      const report = make('div', '', 'share-export-report');
      report.append(snapshot.cloneNode(true));
      const warning = make(
        'p',
        'This image is shortened. Export CSV or JSON for the complete data.',
        'share-truncated',
      );
      warning.hidden = true;
      const footer = make('footer', '', 'share-sheet-footer');
      footer.append(
        make('strong', 'Powered by Omni PageCheck'),
        make('span', 'Free SEO & GEO tools by FounderOmni'),
        make('span', 'founderomni.com · v' + version),
      );
      sheet.append(header, report, warning, footer);
      host.append(sheet);
      document.body.append(host);
      try {
        if (report.scrollHeight > MAX_REPORT_HEIGHT) {
          report.style.height = MAX_REPORT_HEIGHT + 'px';
          report.style.overflow = 'hidden';
          warning.hidden = false;
        }
        if (report.querySelector('[data-share-shortened]')) warning.hidden = false;
        const canvas = await html2canvas(sheet, {
          scale: 2,
          backgroundColor: '#ffffff',
          logging: false,
          allowTaint: false,
          useCORS: false,
          proxy: undefined,
          foreignObjectRendering: false,
          imageTimeout: 1500,
          width: WIDTH,
          height: Math.min(sheet.scrollHeight, MAX_REPORT_HEIGHT + 600),
          windowWidth: WIDTH,
          windowHeight: 900,
          ignoreElements: (n) =>
            n.matches('main,.sidebar,.share-dialog') ||
            (n.tagName === 'IMG' && !safeImage(n.getAttribute('src'))),
          onclone: (doc) => {
            doc.documentElement.dataset.theme = 'light';
          },
        });
        const width = canvas.width,
          height = canvas.height;
        const blob = await new Promise((resolve, reject) =>
          canvas.toBlob(
            (b) => (b ? resolve(b) : reject(Error('Could not encode the image.'))),
            'image/png',
          ),
        );
        canvas.width = 0;
        canvas.height = 0;
        if (token !== generation || !dialog) return;
        imageBlob = blob;
        imageURL = URL.createObjectURL(blob);
        preview.src = imageURL;
        file.textContent =
          filename(domain, view, hide.checked, created) + ' · ' + width + ' × ' + height + ' px';
        state.hidden = true;
        preview.hidden = false;
        busy(false);
        if (!navigator.clipboard?.write || typeof ClipboardItem !== 'function') {
          copy.disabled = true;
          result.textContent = 'Image copying is unavailable here. Download PNG instead.';
        }
      } catch (e) {
        if (token !== generation || !dialog) return;
        state.textContent = 'The image could not be drawn. Return to the report and try again.';
        result.textContent = e?.message || 'Image generation failed.';
        hide.disabled = false;
      } finally {
        host.remove();
        document.querySelectorAll('iframe.html2canvas-container').forEach((n) => n.remove());
        if (renderHost === host) renderHost = null;
      }
    }
    hide.addEventListener('change', draw);
    copy.addEventListener('click', async () => {
      if (!imageBlob) return;
      try {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': imageBlob })]);
        result.textContent = 'Image copied. Nothing was uploaded.';
      } catch {
        result.textContent = 'Chrome could not copy the image here. Use Download PNG instead.';
      }
    });
    download.addEventListener('click', () => {
      if (!imageURL || !imageBlob) return;
      const a = make('a');
      a.href = imageURL;
      a.download = filename(domain, view, hide.checked, created);
      a.click();
      result.textContent = 'PNG downloaded. Nothing was uploaded.';
    });
    void draw();
  }
  window.addEventListener('pagehide', close);
  globalThis.PageCheckShare = Object.freeze({ open, close, filename, safeImage });
})();
