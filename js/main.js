(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Encre (palette) */
  const encreBtn = $('.encre-btn');
  const encreMenu = $('#encre-menu');
  const encreItems = $$('[role="menuitemradio"]', encreMenu);
  function setEncre(id, save = true) {
    document.documentElement.setAttribute('data-encre', id);
    encreItems.forEach((b) => b.setAttribute('aria-checked', String(b.dataset.encre === id)));
    if (save) try { localStorage.setItem('ad-encre', id); } catch (_) {}
  }
  function toggleEncre(open) {
    encreMenu.hidden = !open;
    encreBtn.setAttribute('aria-expanded', String(open));
    if (open) (encreItems.find((b) => b.getAttribute('aria-checked') === 'true') || encreItems[0]).focus();
  }
  setEncre(document.documentElement.getAttribute('data-encre') || 'rouge', false);
  encreBtn.addEventListener('click', (e) => { e.stopPropagation(); toggleEncre(encreMenu.hidden); });
  encreItems.forEach((b) => b.addEventListener('click', () => { setEncre(b.dataset.encre); toggleEncre(false); encreBtn.focus(); }));
  encreMenu.addEventListener('keydown', (e) => {
    const i = encreItems.indexOf(document.activeElement);
    if (e.key === 'ArrowDown') { e.preventDefault(); encreItems[(i + 1) % encreItems.length].focus(); }
    if (e.key === 'ArrowUp') { e.preventDefault(); encreItems[(i - 1 + encreItems.length) % encreItems.length].focus(); }
    if (e.key === 'Escape') { toggleEncre(false); encreBtn.focus(); }
  });
  document.addEventListener('click', (e) => { if (!encreMenu.hidden && !e.target.closest('.encre')) toggleEncre(false); });

  /* Menu mobile */
  const menuToggle = $('.menu-toggle');
  const navLinks = $('#nav-links');
  function setMenu(open) {
    navLinks.classList.toggle('open', open);
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
  }
  menuToggle.addEventListener('click', () => setMenu(!navLinks.classList.contains('open')));
  $$('a', navLinks).forEach((a) => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && navLinks.classList.contains('open')) { setMenu(false); menuToggle.focus(); } });

  /* Bandes : on double le contenu pour une boucle sans couture */
  $$('.tape-track').forEach((t) => {
    const clone = t.firstElementChild.cloneNode(true);
    clone.setAttribute('aria-hidden', 'true');
    t.appendChild(clone);
  });

  /* Apparition au défilement + lien actif */
  const io = new IntersectionObserver((entries) => entries.forEach((en) => {
    if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
  }), { rootMargin: '0px 0px -8% 0px' });
  $$('.reveal').forEach((el) => io.observe(el));

  const navMap = new Map($$('.nav-links a[href^="#"]').map((a) => [a.getAttribute('href').slice(1), a]));
  const spy = new IntersectionObserver((entries) => entries.forEach((en) => {
    const a = navMap.get(en.target.id);
    if (a && en.isIntersecting) { navMap.forEach((l) => l.classList.remove('active')); a.classList.add('active'); }
  }), { rootMargin: '-45% 0px -50% 0px' });
  $$('main section[id]').forEach((s) => spy.observe(s));

  /* Suivi de commande : la ligne avance avec le défilement */
  const track = $('.track');
  const steps = $$('.step', track);
  function onScroll() {
    const r = track.getBoundingClientRect();
    const vh = innerHeight;
    const p = Math.min(1, Math.max(0, (vh * 0.75 - r.top) / (r.height + vh * 0.25)));
    track.style.setProperty('--progress', reduce ? 1 : p.toFixed(3));
    steps.forEach((s, i) => s.classList.toggle('is-done', reduce || p >= i / steps.length + 0.02));
  }
  addEventListener('scroll', () => requestAnimationFrame(onScroll), { passive: true });
  onScroll();

  /* Filtres projets */
  const orders = $$('.order');
  const empty = $('.orders-empty');
  $$('.filter').forEach((btn) => btn.addEventListener('click', () => {
    $$('.filter').forEach((b) => { b.classList.toggle('is-on', b === btn); b.setAttribute('aria-pressed', String(b === btn)); });
    const f = btn.dataset.filter;
    let shown = 0;
    orders.forEach((o) => {
      const ok = f === 'all' || o.dataset.cat.split(' ').includes(f);
      o.hidden = !ok;
      if (ok) { shown++; o.classList.add('in'); }
    });
    empty.hidden = shown > 0;
  }));

  /* Fiche projet */
  const dialog = $('#proj-dialog');
  const body = $('.pd-body', dialog);
  let opener = null;
  $$('[data-open]').forEach((b) => b.addEventListener('click', () => {
    const src = $(`.proj-data [data-proj="${b.dataset.open}"]`);
    if (!src) return;
    opener = b;
    body.innerHTML = src.innerHTML;
    $('h3', body).id = 'proj-dialog-title';
    dialog.showModal();
  }));
  $('.pd-close', dialog).addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => opener && opener.focus());

  /* Copier l'email */
  const toastEl = $('.toast');
  let toastT;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastT);
    toastT = setTimeout(() => toastEl.classList.remove('show'), 2400);
  }
  $$('[data-copy]').forEach((b) => b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(b.dataset.copy); toast('Email copié'); }
    catch (_) { toast('Copie impossible : sélectionne l’adresse à la main'); }
  }));

  /* Formulaire : validation puis ouverture de la messagerie */
  const form = $('#order-form');
  const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
  // form.name est l'attribut du formulaire lui-même : on passe par elements.
  const f = (n) => form.elements.namedItem(n);
  const [fName, fEmail, fMsg] = ['name', 'email', 'message'].map(f);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = fName.value.trim();
    const email = fEmail.value.trim();
    const msg = fMsg.value.trim();
    const bad = [];
    if (!name) bad.push(fName);
    if (!emailOk(email)) bad.push(fEmail);
    if (!msg) bad.push(fMsg);
    [fName, fEmail, fMsg].forEach((i) => i.closest('.field').classList.toggle('invalid', bad.includes(i)));
    if (bad.length) { bad[0].focus(); return; }
    const type = f('type').value;
    const subject = `${type} — ${name}`;
    const text = `${msg}\n\n${name}\n${email}`;
    location.href = `mailto:abdouldiallodev10@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
    toast('Ta messagerie s’ouvre…');
  });
  $$('input, textarea', form).forEach((i) => i.addEventListener('input', () => i.closest('.field').classList.remove('invalid')));
})();
