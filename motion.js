/*
 * Laura Ribeiro — movimento entre seções.
 * Mesmo padrão do site da Vidda: títulos palavra por palavra, blocos que entram ao
 * rolar, barra de progresso e hero com leve parallax. Sem dependências.
 * Respeita prefers-reduced-motion; sem JS, todo o conteúdo aparece normalmente.
 */
(() => {
  const root = document.documentElement;
  const reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.__lauraMotion = true;

  /* ---------- Barra de progresso de leitura ---------- */
  if (!reduced) {
    const progress = document.createElement('div');
    progress.className = 'scroll-progress';
    progress.setAttribute('aria-hidden', 'true');
    document.body.prepend(progress);
    const update = () => {
      const max = root.scrollHeight - innerHeight;
      progress.style.setProperty('--progress', max > 0 ? Math.min(1, scrollY / max) : 0);
    };
    addEventListener('scroll', update, { passive: true });
    addEventListener('resize', update);
    update();
  }

  if (reduced || !('IntersectionObserver' in window)) {
    root.classList.remove('motion');
    return;
  }

  const $$ = (sel, scope = document) => [...scope.querySelectorAll(sel)];

  /* ---------- Títulos palavra por palavra ---------- */
  const splitWords = (el, delay = 0) => {
    if (el.hasAttribute('data-split')) return;
    let index = 0;
    const walk = (node) => {
      [...node.childNodes].forEach((child) => {
        if (child.nodeType === 3) {
          const frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.append(document.createTextNode(' ')); return; }
            const outer = document.createElement('span');
            outer.className = 'split-word';
            outer.setAttribute('aria-hidden', 'true');
            const inner = document.createElement('span');
            inner.textContent = part;
            inner.style.setProperty('--w', index++);
            if (delay) inner.style.setProperty('--d', `${delay}ms`);
            outer.append(inner);
            frag.append(outer);
          });
          child.replaceWith(frag);
        } else if (child.nodeType === 1 && child.tagName !== 'BR') {
          walk(child);
        }
      });
    };
    el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
    walk(el);
    el.setAttribute('data-split', '');
  };

  /* ---------- Hero ---------- */
  const heroSection = document.querySelector('.hero-copy');
  const heroBox = heroSection ? (heroSection.querySelector(':scope > .container') || heroSection) : null;
  const heroTitle = heroBox ? heroBox.querySelector('h1') : document.querySelector('main h1');
  if (heroTitle) splitWords(heroTitle, 150);
  if (heroBox) {
    let n = 0;
    [...heroBox.children].forEach((child) => {
      if (child === heroTitle) { n += 3; return; }
      child.dataset.heroItem = '';
      child.style.setProperty('--hi', n++);
    });
  }

  /* ---------- Marcação das seções ---------- */
  const isLegal = !!document.querySelector('link[href="legal.css"]');
  const outsideHero = (el) => !heroSection || !heroSection.contains(el);

  const textBlocks = [
    'main.content > p', '.about-copy > p:not(.kicker)', '.clinic-intro > p:not(.kicker)',
    '.modalities article p:not(.number)', '.faq-layout > div:first-child > p:not(.kicker)', '.literary-copy blockquote',
  ];
  if (!isLegal) {
    $$(textBlocks.join(',')).filter(outsideHero).forEach((el) => {
      if (el.classList.contains('notice') || el.querySelector('.button, .text-link')) return;
      el.dataset.reveal = 'up';
    });
  }

  $$('main h2, .contact-copy h2, .image-fragment h2').filter(outsideHero).forEach((h) => splitWords(h));

  const mark = (selector, type = 'up', stagger = false) => {
    $$(selector).filter(outsideHero).forEach((el) => {
      if (el.hasAttribute('data-reveal') || el.hasAttribute('data-split')) return;
      el.dataset.reveal = type;
      if (stagger) {
        const siblings = [...el.parentElement.children].filter((c) => c.matches(selector));
        el.style.setProperty('--i', Math.min(siblings.indexOf(el), 8));
      }
    });
  };

  $$('main .eyebrow, main .kicker').filter(outsideHero).forEach((k) => k.classList.add(k.classList.contains('kicker') ? 'kicker-line' : 'eyebrow-line'));
  mark('main .eyebrow, main .kicker', 'fade');
  mark('.about-image', 'clip');
  mark('.modalities .number, .modalities h3', 'up');
  mark('main.content > ul > li, main > ul > li', 'up', true);
  mark('.faq-list details', 'up', true);
  mark('.notice', 'up');
  $$('main p').filter(outsideHero).forEach((p) => {
    if (!p.hasAttribute('data-reveal') && [...p.children].some((c) => c.matches('.button, .text-link'))) p.dataset.reveal = 'up';
  });
  mark('main .text-link, .contact-copy .button, main > div > .text-link', 'up');
  mark('.literary-panel cite', 'fade');
  mark('.related', 'fade');
  if (isLegal) mark('main > p, main > .updated', 'up');

  heroSection?.classList.add('motion-ready');

  /* ---------- Entrada ao rolar ---------- */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      io.unobserve(el);
      el.classList.add('is-in');
      if (el.hasAttribute('data-reveal')) {
        const delay = 70 * (Number(el.style.getPropertyValue('--i')) || 0);
        setTimeout(() => {
          el.removeAttribute('data-reveal');
          el.classList.remove('is-in');
          el.style.removeProperty('--i');
        }, 1100 + delay);
      }
    });
  }, { rootMargin: '0px 0px -6% 0px', threshold: 0.04 });

  $$('[data-reveal], [data-split]').forEach((el) => {
    if (el === heroTitle) return;
    io.observe(el);
  });

  /* Hero no carregamento: título sobe palavra por palavra e o restante entra em sequência */
  requestAnimationFrame(() => {
    heroSection?.classList.add('is-loaded');
    heroTitle?.classList.add('is-in');
    if (!heroSection && heroTitle) heroTitle.parentElement.classList.add('is-loaded');
  });

  /* ---------- Hero com leve parallax ao rolar ---------- */
  const drift = heroBox && heroBox !== heroSection ? heroBox : (heroSection && heroSection.classList.contains('container') ? heroSection : null);
  if (drift) {
    let ticking = false;
    const render = () => {
      ticking = false;
      const y = scrollY;
      const h = heroSection.offsetHeight || innerHeight;
      if (y > h * 1.2) return;
      drift.style.transform = `translate3d(0, ${(y * 0.18).toFixed(1)}px, 0)`;
      drift.style.opacity = Math.max(0, 1 - y / (h * 1.05)).toFixed(3);
    };
    addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(render); } }, { passive: true });
  }
})();
