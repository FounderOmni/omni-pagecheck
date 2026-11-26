/* Product-neutral view adapter for the shared, reviewed Spotlight service. */
globalThis.PageCheckSpotlight = {
  create({ send, icon, hidden = false, onHidden }) {
    const box = document.getElementById('spotlight'),
      body = document.getElementById('spotlight-card'),
      toggle = document.getElementById('spotlight-toggle'),
      joinButton = document.getElementById('spotlight-join');
    const rotation = FounderOmniSpotlightRotation;
    let realTurns = 0,
      pendingInvites = [],
      emptyInvitation = 0;
    let delivery = null,
      step = 0,
      count = 0,
      capacity = 40,
      visible = false,
      qualifiedTimer = null,
      qualified = false,
      stopped = false,
      busy = false,
      hover = false;
    const el = (tag, text, cls) => {
      const n = document.createElement(tag);
      if (text) n.textContent = text;
      if (cls) n.className = cls;
      return n;
    };
    let paintSequence = 0,
      arrival = null;
    function paint(node) {
      const sequence = ++paintSequence;
      arrival?.cancel();
      arrival = null;
      body.replaceChildren(node);
      body.dataset.transitioning = 'false';
      if (
        stopped ||
        hidden ||
        document.hidden ||
        matchMedia('(prefers-reduced-motion: reduce)').matches
      ) {
        qualify();
        return;
      }
      body.dataset.transitioning = 'true';
      node.inert = true;
      arrival = node.animate(
        [
          { opacity: 0, transform: 'translateX(18px)' },
          { opacity: 1, transform: 'translateX(0)' },
        ],
        { duration: 260, easing: 'cubic-bezier(.22,1,.36,1)' },
      );
      void arrival.finished
        .catch(() => {})
        .then(() => {
          if (stopped || sequence !== paintSequence) return;
          node.inert = false;
          body.dataset.transitioning = 'false';
          arrival = null;
          qualify();
        });
    }
    function cancel() {
      clearTimeout(qualifiedTimer);
      qualifiedTimer = null;
    }
    function qualify() {
      cancel();
      if (
        stopped ||
        hidden ||
        !visible ||
        document.hidden ||
        !delivery ||
        qualified ||
        body.dataset.transitioning === 'true'
      )
        return;
      const id = delivery.deliveryId;
      qualifiedTimer = setTimeout(async () => {
        if (stopped || hidden || !visible || document.hidden || delivery?.deliveryId !== id) return;
        try {
          const r = await send({ type: 'spotlight:event', kind: 'impression', deliveryId: id });
          qualified = !!r.qualified;
        } catch {}
      }, 1100);
    }
    async function join() {
      try {
        await send({ type: 'spotlight:join' });
      } catch {
        window.open(XOmniReferral.join, '_blank', 'noopener,noreferrer');
      }
    }
    function invitation(which = 0) {
      delivery = null;
      qualified = false;
      cancel();
      box.dataset.cardKind = 'invitation';
      box.dataset.invitation = String(which);
      const invite = el('button', '', 'invitation-copy'),
        tile = el('span', '', 'spotlight-invite-mark'),
        copy = el('span', '', 'spotlight-invite-copy'),
        tag = el('span', 'Free', 'spotlight-free-badge');
      invite.type = 'button';
      invite.addEventListener('click', join);
      tile.setAttribute('aria-hidden', 'true');
      tile.append(icon(which ? 'geo' : 'overview'));
      copy.append(
        el('strong', which ? 'Free for founders' : 'Your product could be here'),
        el(
          'small',
          which
            ? 'Create a card · Opt in · Human review'
            : 'Founder → your product · Join Spotlight',
        ),
      );
      invite.append(tile, copy, tag);
      invite.title = 'Join Founder Spotlight · Free, opt-in and human-reviewed';
      paint(invite);
    }

    function identity(card, company) {
      const row = el('div', '', 'identity'),
        src = company ? card.companyAvatarUrl : card.founderAvatarUrl,
        name = company ? card.companyName : card.founderName,
        handle = company ? card.companyX : card.founderX;
      const avatar = src
        ? el('img')
        : el(
            'span',
            String(name || '?')
              .charAt(0)
              .toUpperCase(),
          );
      row.dataset.kind = company ? 'building' : 'founder';
      avatar.className = 'avatar';
      if (src) {
        avatar.src = src;
        avatar.alt = '';
        avatar.referrerPolicy = 'no-referrer';
        avatar.addEventListener(
          'error',
          () => avatar.replaceWith(el('span', String(name || '?').charAt(0), 'avatar')),
          { once: true },
        );
      }
      const b = el('button');
      b.append(
        el('small', company ? 'Building' : 'Founder'),
        el('b', handle ? '@' + handle : name),
      );
      b.title = (company ? 'Building: ' : 'Founder: ') + name;
      b.ariaLabel = b.title;
      b.addEventListener('click', async () => {
        const d = delivery;
        if (!d) return;
        b.disabled = true;
        try {
          const r = await send({
            type: 'spotlight:event',
            kind: company ? 'company_click' : 'founder_click',
            deliveryId: d.deliveryId,
          });
          if (!r.active) {
            invitation();
          }
        } catch {
        } finally {
          b.disabled = false;
        }
      });
      row.append(avatar, b);
      return row;
    }
    async function next() {
      if (stopped || hidden || document.hidden || hover || busy || (!visible && step > 0)) return;
      busy = true;
      cancel();
      try {
        if (pendingInvites.length) {
          invitation(pendingInvites.shift());
          step++;
          return;
        }
        const r = await send({ type: 'spotlight:next' });
        count = r.inventoryCount || 0;
        capacity = r.capacity || 40;
        step++;
        if (!r.card) {
          invitation(emptyInvitation++ % 2);
          pendingInvites = [emptyInvitation++ % 2];
          return;
        }
        realTurns++;
        pendingInvites = rotation.afterReal(realTurns, r.inventoryCount, capacity);
        delivery = r;
        box.dataset.cardKind = 'founder';
        delete box.dataset.invitation;
        qualified = r.qualified === true;
        const pane = el('div', '', 'spotlight-pane');
        pane.append(
          identity(r.card, false),
          el('span', '→', 'spotlight-arrow'),
          identity(r.card, true),
        );
        if (r.card.intro) {
          const description = el('p', r.card.intro, 'spotlight-description');
          description.title = r.card.intro;
          pane.append(description);
        }
        paint(pane);
      } catch {
        invitation();
      } finally {
        busy = false;
      }
    }
    function applyHidden(value) {
      hidden = value;
      box.classList.toggle('collapsed', hidden);
      toggle.replaceChildren(icon(hidden ? 'chevronDown' : 'chevronUp'));
      toggle.title = toggle.ariaLabel = hidden
        ? 'Show Founder Spotlight'
        : 'Hide Founder Spotlight';
      toggle.setAttribute('aria-expanded', String(!hidden));
      cancel();
      if (!hidden) {
        if (delivery) qualify();
        else void next();
      }
      onHidden?.(hidden);
    }
    const toggleHidden = () => applyHidden(!hidden),
      pause = () => (hover = true),
      resume = () => (hover = false);
    toggle.addEventListener('click', toggleHidden);
    joinButton.addEventListener('click', join);
    body.addEventListener('mouseenter', pause);
    body.addEventListener('mouseleave', resume);
    body.addEventListener('focusin', pause);
    body.addEventListener('focusout', resume);
    const observer = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.intersectionRatio >= 0.5;
        qualify();
      },
      { threshold: [0, 0.5, 1] },
    );
    observer.observe(box);
    document.addEventListener('visibilitychange', qualify);
    applyHidden(hidden);
    const timer = setInterval(() => void next(), 9000);
    return {
      next,
      stop() {
        stopped = true;
        paintSequence++;
        arrival?.cancel();
        arrival = null;
        body.dataset.transitioning = 'false';
        body.firstElementChild && (body.firstElementChild.inert = false);
        clearInterval(timer);
        cancel();
        observer.disconnect();
        document.removeEventListener('visibilitychange', qualify);
        toggle.removeEventListener('click', toggleHidden);
        joinButton.removeEventListener('click', join);
        body.removeEventListener('mouseenter', pause);
        body.removeEventListener('mouseleave', resume);
        body.removeEventListener('focusin', pause);
        body.removeEventListener('focusout', resume);
      },
    };
  },
};
