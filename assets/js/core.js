/* Núcleo de animações compartilhado — Lenis + GSAP/ScrollTrigger
   Cada site tem visual próprio; aqui ficam só os comportamentos. */
(function () {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasGsap = typeof window.gsap !== 'undefined';
  if (hasGsap && window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);

  /* Rolagem suave */
  let lenis = null;
  if (!reduce && typeof window.Lenis !== 'undefined') {
    lenis = new Lenis({ duration: 1.1, smoothWheel: true });
    window.__lenis = lenis;
    if (hasGsap) {
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add((t) => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    } else {
      const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    }
  }

  /* Links internos com rolagem suave e fechamento do menu */
  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href');
      if (id.length < 2) return;
      const el = document.querySelector(id);
      if (!el) return;
      e.preventDefault();
      document.body.classList.remove('menu-open');
      const btn = document.querySelector('[data-menu-btn]');
      if (btn) btn.setAttribute('aria-expanded', 'false');
      if (lenis) lenis.scrollTo(el, { offset: -70 });
      else el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
    });
  });

  /* Menu do celular com transição (o CSS anima body.menu-open) */
  const menuBtn = document.querySelector('[data-menu-btn]');
  if (menuBtn) {
    menuBtn.addEventListener('click', () => {
      const open = document.body.classList.toggle('menu-open');
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (lenis) open ? lenis.stop() : lenis.start();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && document.body.classList.contains('menu-open')) menuBtn.click();
    });
  }

  /* Cabeçalho muda ao rolar */
  const header = document.querySelector('[data-header]');
  if (header) {
    const onScroll = () => header.classList.toggle('scrolled', window.scrollY > 30);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* Texto dividido por palavra */
  const wrapWord = (node) => {
    const o = document.createElement('span'); o.className = 'w';
    const i = document.createElement('span'); i.className = 'wi';
    o.appendChild(i); i.appendChild(node); return o;
  };
  document.querySelectorAll('[data-split]').forEach((el) => {
    [...el.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach((w) => {
          if (!w) return;
          frag.appendChild(w.trim() ? wrapWord(document.createTextNode(w)) : document.createTextNode(w));
        });
        el.replaceChild(frag, n);
      } else if (n.nodeType === 1 && n.tagName !== 'BR') {
        const ph = document.createComment('');
        el.replaceChild(ph, n);
        el.replaceChild(wrapWord(n), ph);
      }
    });
  });

  if (!hasGsap || reduce) {
    document.documentElement.classList.add('no-anim');
    document.querySelectorAll('[data-count]').forEach((el) => {
      el.textContent = (el.dataset.prefix || '') + Number(el.dataset.count).toLocaleString('pt-BR') + (el.dataset.suffix || '');
    });
    return;
  }

  /* Entrada do texto dividido */
  document.querySelectorAll('[data-split]').forEach((el) => {
    gsap.from(el.querySelectorAll('.wi'), {
      yPercent: 110, duration: 1, ease: 'power4.out', stagger: 0.045,
      delay: el.dataset.delay ? +el.dataset.delay : 0,
      scrollTrigger: el.hasAttribute('data-now') ? null : { trigger: el, start: 'top 88%' }
    });
  });

  /* Revelar ao rolar (sempre vertical: não cria rolagem horizontal) */
  /* CSS transition em transform/opacity briga com o GSAP: desliga durante a entrada */
  const noTr = (els) => { els.forEach((e) => { e.dataset.tr = e.style.transition || ''; e.style.transition = 'none'; }); };
  const reTr = (els) => els.forEach((e) => { e.style.transition = e.dataset.tr; });
  gsap.utils.toArray('.rv').forEach((el) => {
    noTr([el]);
    gsap.from(el, { onComplete: () => reTr([el]),
      y: 46, opacity: 0, duration: 1, ease: 'power3.out',
      scrollTrigger: { trigger: el, start: 'top 90%' }
    });
  });
  gsap.utils.toArray('[data-stagger]').forEach((wrap) => {
    const kids = [...wrap.children]; noTr(kids);
    gsap.from(kids, { onComplete: () => reTr(kids),
      y: 40, opacity: 0, duration: 0.9, ease: 'power3.out', stagger: 0.09,
      scrollTrigger: { trigger: wrap, start: 'top 88%' }
    });
  });
  gsap.utils.toArray('[data-scale-in]').forEach((el) => {
    gsap.from(el, {
      scale: 1.12, duration: 1.6, ease: 'power2.out',
      scrollTrigger: { trigger: el, start: 'top 95%' }
    });
  });
  gsap.utils.toArray('[data-parallax]').forEach((el) => {
    const amt = +el.dataset.parallax || 12;
    gsap.fromTo(el, { yPercent: -amt }, {
      yPercent: amt, ease: 'none',
      scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: true }
    });
  });
  gsap.utils.toArray('[data-clip]').forEach((el) => {
    gsap.fromTo(el, { clipPath: 'inset(18% 12% 18% 12% round 24px)' }, {
      clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none',
      scrollTrigger: { trigger: el, start: 'top 85%', end: 'top 25%', scrub: true }
    });
  });

  /* Contadores */
  document.querySelectorAll('[data-count]').forEach((el) => {
    const end = Number(el.dataset.count);
    const dec = el.dataset.dec ? +el.dataset.dec : 0;
    const obj = { v: 0 };
    const fmt = (v) => (el.dataset.prefix || '') + v.toLocaleString('pt-BR', { minimumFractionDigits: dec, maximumFractionDigits: dec }) + (el.dataset.suffix || '');
    el.textContent = fmt(0);
    gsap.to(obj, {
      v: end, duration: 2, ease: 'power2.out',
      scrollTrigger: { trigger: el, start: 'top 92%' },
      onUpdate: () => { el.textContent = fmt(dec ? obj.v : Math.round(obj.v)); }
    });
  });

  /* Botões magnéticos (só com mouse) */
  if (window.matchMedia('(hover:hover) and (pointer:fine)').matches) {
    document.querySelectorAll('[data-magnetic]').forEach((b) => {
      b.addEventListener('mousemove', (e) => {
        const r = b.getBoundingClientRect();
        gsap.to(b, { x: (e.clientX - r.left - r.width / 2) * 0.25, y: (e.clientY - r.top - r.height / 2) * 0.35, duration: 0.4 });
      });
      b.addEventListener('mouseleave', () => gsap.to(b, { x: 0, y: 0, duration: 0.6, ease: 'elastic.out(1,0.4)' }));
    });
    /* Cards com inclinação 3D */
    document.querySelectorAll('[data-tilt]').forEach((c) => {
      c.addEventListener('mousemove', (e) => {
        const r = c.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        gsap.to(c, { rotateY: x * 10, rotateX: -y * 10, transformPerspective: 900, duration: 0.5 });
        c.style.setProperty('--mx', (x + 0.5) * 100 + '%');
        c.style.setProperty('--my', (y + 0.5) * 100 + '%');
      });
      c.addEventListener('mouseleave', () => gsap.to(c, { rotateY: 0, rotateX: 0, duration: 0.8, ease: 'power3.out' }));
    });
  }

  window.addEventListener('load', () => ScrollTrigger.refresh());
})();
