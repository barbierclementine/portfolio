/* Portfolio Clémentine Barbier : animations
   Règles : transform et opacity uniquement, coupé avec prefers-reduced-motion,
   le contenu reste visible si ce fichier ne charge pas. */

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

/* ---------- Outils : carrousel qui défile de gauche à droite ----------
   Les cartes rétrécissent et s'estompent en s'éloignant du centre. */
function initToolsCarousel() {
  const section = document.querySelector('.tools');
  const track = section && section.querySelector('.tools__track');
  const list = track && track.querySelector('.tools__list');
  if (!list || reduceMotion.matches) return;

  // Deuxième copie des cartes pour boucler sans saut (cachée aux lecteurs d'écran)
  const originals = [...list.children];
  originals.forEach((card) => {
    const clone = card.cloneNode(true);
    clone.setAttribute('aria-hidden', 'true');
    clone.querySelectorAll('img').forEach((img) => { img.alt = ''; });
    list.appendChild(clone);
  });
  section.classList.add('is-animated');

  const cards = [...list.children];
  const SPEED = 45;          // pixels par seconde
  const MIN_SCALE = 0.72;    // taille des cartes au bord
  const MIN_OPACITY = 0.35;
  let setWidth = 0, trackWidth = 0, offsets = [], widths = [];
  let x = 0, last = 0, running = false, hovered = false, visible = false;

  function measure() {
    list.style.transform = 'translate3d(0,0,0)';
    trackWidth = track.clientWidth;
    offsets = cards.map((c) => c.offsetLeft);
    widths = cards.map((c) => c.offsetWidth);
    setWidth = cards[originals.length].offsetLeft - cards[0].offsetLeft;
    if (!x) x = -setWidth;   // départ décalé : une copie entière à gauche
    render();
  }

  function render() {
    list.style.transform = `translate3d(${x}px,0,0)`;
    const half = trackWidth / 2;
    for (let i = 0; i < cards.length; i++) {
      const center = offsets[i] + widths[i] / 2 + x;
      const d = Math.min(Math.abs(center - half) / half, 1);
      const ease = d * d * (3 - 2 * d);           // courbe douce
      const s = 1 - (1 - MIN_SCALE) * ease;
      cards[i].style.transform = `scale(${s.toFixed(3)})`;
      cards[i].style.opacity = (1 - (1 - MIN_OPACITY) * ease).toFixed(3);
    }
  }

  function frame(t) {
    if (!running) return;
    const dt = last ? Math.min((t - last) / 1000, 0.05) : 0;
    last = t;
    if (t > userUntil && dragX === null) {
      x += SPEED * dt;
      if (x >= 0) x -= setWidth;    // boucle
    }
    render();
    requestAnimationFrame(frame);
  }

  function update() {
    const shouldRun = visible && !hovered && !document.hidden;
    if (shouldRun && !running) { running = true; last = 0; requestAnimationFrame(frame); }
    if (!shouldRun) running = false;
  }

  /* Défilement à la main : molette horizontale / trackpad / Maj + molette, ou glisser (souris ou doigt).
     La boucle reste infinie ; l'automatique reprend 1,5 s après. */
  let userUntil = 0;
  const wrapX = () => { while (x >= 0) x -= setWidth; while (x < -setWidth) x += setWidth; };
  const nudge = (dx) => { x += dx; wrapX(); render(); userUntil = performance.now() + 1500; };
  track.addEventListener('wheel', (e) => {
    const dx = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : (e.shiftKey ? e.deltaY : 0);
    if (!dx) return;                 // molette verticale : la page défile normalement
    e.preventDefault();
    nudge(-dx * (e.deltaMode === 1 ? 16 : 1));
  }, { passive: false });
  let dragX = null, moved = 0;
  track.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    dragX = e.clientX; moved = 0;
    track.setPointerCapture(e.pointerId);
  });
  track.addEventListener('pointermove', (e) => {
    if (dragX === null) return;
    const dx = e.clientX - dragX; dragX = e.clientX; moved += Math.abs(dx);
    if (moved > 3) section.classList.add('is-dragging');
    nudge(dx);
  });
  const endDrag = () => { dragX = null; section.classList.remove('is-dragging'); };
  track.addEventListener('pointerup', endDrag);
  track.addEventListener('pointercancel', endDrag);
  track.addEventListener('dragstart', (e) => e.preventDefault());

  track.addEventListener('mouseenter', () => { hovered = true; update(); });
  track.addEventListener('mouseleave', () => { hovered = false; update(); });
  document.addEventListener('visibilitychange', update);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; update(); }).observe(track);
  window.addEventListener('resize', () => { x = 0; measure(); });

  // Mesure après chargement des polices et des images pour des largeurs justes
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(measure);
  window.addEventListener('load', measure);
}

initToolsCarousel();

/* ---------- Hero : métiers qui tournent ----------
   Une paire [haut, bas] par étape. Seul le mot qui change bouge :
   l'ancien monte et s'efface, le nouveau arrive par le bas. */
function initRoles() {
  const roles = document.querySelector('.hero__roles');
  if (!roles || reduceMotion.matches) return;
  let pairs;
  try { pairs = JSON.parse(roles.dataset.roles); } catch (e) { return; }
  if (!pairs || pairs.length < 2) return;

  const lines = [...roles.querySelectorAll('.hero__line')];
  const HOLD = 2400;      // temps d'affichage d'une étape (ms)
  const DUR = 650;        // durée du changement (ms)
  const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
  let step = 0, timer = null, visible = true, hovered = false;

  function swap(line, text) {
    const old = line.querySelector('.hero__word:last-child');
    if (old.textContent === text) return;
    const next = document.createElement('span');
    next.className = 'hero__word';
    next.textContent = text;
    line.appendChild(next);
    old.animate(
      [{ transform: 'translateY(0)', opacity: 1 }, { transform: 'translateY(-100%)', opacity: 0 }],
      { duration: DUR, easing: EASE, fill: 'forwards' }
    ).finished.then(() => old.remove());
    next.animate(
      [{ transform: 'translateY(100%)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }],
      { duration: DUR, easing: EASE }
    );
  }

  function tick() {
    step = (step + 1) % pairs.length;
    pairs[step].forEach((word, i) => swap(lines[i], word));
  }

  // le tout premier changement arrive plus tôt (900 ms) ; ensuite le rythme reste HOLD
  const FIRST = 900;
  let firstDone = false, firstTimer = null;
  function update() {
    const run = visible && !hovered && !document.hidden;
    if (run && !timer && !firstTimer) {
      if (!firstDone) {
        firstTimer = setTimeout(() => { firstTimer = null; firstDone = true; tick(); update(); }, FIRST);
      } else timer = setInterval(tick, HOLD);
    }
    if (!run) {
      if (timer) { clearInterval(timer); timer = null; }
      if (firstTimer) { clearTimeout(firstTimer); firstTimer = null; }
    }
  }

  const title = roles.closest('h1');
  title.addEventListener('mouseenter', () => { hovered = true; update(); });
  title.addEventListener('mouseleave', () => { hovered = false; update(); });
  document.addEventListener('visibilitychange', update);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; update(); }).observe(title);
}

initRoles();


/* Timeline : la ligne se trace depuis la gauche (le haut sur mobile), puis chaque étape
   apparaît dans l'ordre : point, trait vertical, texte. Déclenché une seule fois à l'entrée. */
function initTimeline() {
  const list = document.querySelector('.timeline__list');
  if (!list || !('IntersectionObserver' in window)) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  list.querySelectorAll('.tl-item').forEach((item, i) => item.style.setProperty('--i', i));
  list.classList.add('tl-anim');
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      list.classList.add('is-in');
      io.disconnect();
    });
  }, { threshold: 0.2, rootMargin: '0px 0px -10% 0px' });
  io.observe(list);
}
initTimeline();


/* BDD : la liste défile seule vers le haut, en boucle infinie (copie cachée aux lecteurs d'écran).
   À la molette, au trackpad ou au doigt, la liste avance ou recule mais s'arrête aux deux bouts
   (pas de boucle) ; arrivé au bout, la page reprend le défilement. L'automatique repart ensuite.
   Au survol d'un nom, une phrase de valeur apparaît à droite. */
function initBddLoop() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const SPEED = 28;          // px par seconde en automatique
  const RESUME_AFTER = 1500; // ms d'inactivité avant de reprendre

  document.querySelectorAll('.bdd__list-wrap').forEach((wrap) => {
    const list = wrap.querySelector('.bdd__list');
    if (!list) return;
    wrap.classList.add('is-looping');
    const viewport = document.createElement('div');
    viewport.className = 'bdd__viewport';
    const track = document.createElement('div');
    track.className = 'bdd__track';
    list.replaceWith(viewport);
    viewport.appendChild(track);
    track.appendChild(list);
    const clone = list.cloneNode(true);
    clone.setAttribute('aria-hidden', 'true');
    clone.querySelectorAll('a').forEach((a) => a.setAttribute('tabindex', '-1'));
    track.appendChild(clone);

    // panneau de description
    const aside = document.createElement('p');
    aside.className = 'bdd__aside';
    aside.setAttribute('aria-hidden', 'true');
    const asideText = document.createElement('span');
    asideText.className = 'bdd__aside-text';
    aside.appendChild(asideText);
    wrap.appendChild(aside);
    let hideTimer;
    const show = (item) => {
      clearTimeout(hideTimer);
      if (asideText.textContent !== item.dataset.desc) {
        aside.classList.remove('is-on');
        requestAnimationFrame(() => { asideText.textContent = item.dataset.desc; aside.classList.add('is-on'); });
      } else aside.classList.add('is-on');
    };
    const hide = () => { hideTimer = setTimeout(() => aside.classList.remove('is-on'), 150); };
    track.querySelectorAll('.bdd__item').forEach((item) => {
      item.addEventListener('mouseenter', () => show(item));
      item.addEventListener('mouseleave', hide);
      item.addEventListener('focus', () => show(item));
      item.addEventListener('blur', hide);
    });

    let half = 0, viewH = 0, pos = 0, target = null;
    let hovering = false, focused = false, visible = false, userUntil = 0, last = 0;
    const measure = () => { half = list.offsetHeight; viewH = viewport.clientHeight; };
    measure();
    const apply = () => { track.style.transform = `translate3d(0, ${-pos}px, 0)`; };
    const end = () => Math.max(0, half - viewH); // dernier nom en bas de la fenêtre

    // déplacement manuel : borné, sans boucle. Renvoie true si la liste a bougé.
    const manual = (delta) => {
      if (pos >= half) pos -= half; // même image, sans saut
      const from = target ?? pos;
      const max = Math.max(end(), pos); // si l'automatique est déjà dans la zone de bouclage, on ne descend pas plus
      const next = Math.min(Math.max(from + delta, 0), max);
      if (Math.abs(next - from) < 0.5) return false;
      target = next;
      userUntil = performance.now() + RESUME_AFTER;
      return true;
    };

    viewport.addEventListener('wheel', (e) => {
      const d = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? viewH : 1);
      if (manual(d)) e.preventDefault(); // sinon la page défile normalement
    }, { passive: false });
    let touchY = null;
    viewport.addEventListener('touchstart', (e) => { touchY = e.touches[0].clientY; }, { passive: true });
    viewport.addEventListener('touchmove', (e) => {
      if (touchY === null) return;
      const y = e.touches[0].clientY;
      if (manual(touchY - y)) { e.preventDefault(); target = Math.min(Math.max(target, 0), Math.max(end(), pos)); pos = target; apply(); }
      touchY = y;
    }, { passive: false });
    viewport.addEventListener('touchend', () => { touchY = null; }, { passive: true });

    viewport.addEventListener('mouseenter', () => { hovering = true; });
    viewport.addEventListener('mouseleave', () => { hovering = false; });
    viewport.addEventListener('focusin', (e) => {
      focused = true;
      viewport.scrollTop = 0; // le navigateur ne doit pas faire défiler la fenêtre lui-même
      const li = e.target.closest('li');
      if (li && list.contains(li)) {
        const top = li.offsetTop, h = li.offsetHeight;
        if (top < pos || top + h > pos + viewH) { pos = Math.min(Math.max(top - viewH / 3, 0), end()); target = null; apply(); }
      }
    });
    viewport.addEventListener('focusout', () => { focused = false; });
    window.addEventListener('resize', measure);
    document.fonts && document.fonts.ready.then(measure);
    new IntersectionObserver((es) => { visible = es[0].isIntersecting; }).observe(viewport);

    const tick = (now) => {
      const dt = last ? Math.min(now - last, 64) : 16;
      last = now;
      if (target !== null) {
        pos += (target - pos) * 0.18;               // glissement doux vers la cible
        if (Math.abs(target - pos) < 0.3) { pos = target; if (now > userUntil) target = null; }
        apply();
      } else if (visible && !hovering && !focused && now > userUntil && !document.hidden) {
        pos += (SPEED * dt) / 1000;
        if (half > 0 && pos >= half) pos -= half;    // boucle infinie en automatique
        apply();
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}
initBddLoop();

/* Compétences : roue de trois mots pilotée par le scroll (boucle finie).
   La section devient « collante » ; chaque tranche de scroll fait monter la liste d'un mot.
   Mot du milieu = allumé (blanc) + trait de couleur ; mots au-dessus et en dessous = éteints (gris).
   Sans JS ou en mouvement réduit : liste simple, tout est lisible. */
function initSkillsWheel() {
  /* Roue des compétences : elle tourne à la molette (ou au doigt) uniquement quand le pointeur est
     sur les mots. Ailleurs, la page défile normalement. Arrivée au premier ou au dernier mot,
     la molette rend la main à la page (comme la liste des entreprises). */
  const section = document.querySelector('.skills');
  if (!section || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const wheel = section.querySelector('.skills__wheel');
  const list = section.querySelector('.skills__list');
  const items = [...list.children];
  const n = items.length;
  const PX_PER_WORD = 90; // distance de molette pour passer d'un mot au suivant
  section.classList.add('skills--wheel');

  let row = 0, p = 0, target = 0, lit = -1, raf = 0;
  const measure = () => {
    const word = items[0].querySelector('.skill__word');
    row = Math.ceil(word.offsetHeight * 1.35);
    section.style.setProperty('--row', row + 'px');
    render();
  };
  const render = () => {
    list.style.transform = `translate3d(0, ${(1 - p) * row}px, 0)`; // le mot p est au milieu
    items.forEach((li, i) => {
      const d = Math.abs(i - p);
      li.style.opacity = d <= 1 ? 1 : Math.max(0, 1 - (d - 1) * 2);
    });
    const now = Math.round(p);
    if (now !== lit) {
      if (lit >= 0) items[lit].classList.remove('is-lit');
      items[now].classList.add('is-lit');
      lit = now;
    }
  };
  const loop = () => {
    p += (target - p) * 0.2;
    if (Math.abs(target - p) < 0.002) p = target;
    render();
    raf = p === target ? 0 : requestAnimationFrame(loop);
  };
  const kick = () => { if (!raf) raf = requestAnimationFrame(loop); };
  // renvoie true si la roue a absorbé le mouvement, false si elle est en butée dans ce sens
  const move = (dy) => {
    const max = n - 1;
    if ((dy > 0 && target >= max) || (dy < 0 && target <= 0)) return false;
    target = Math.min(Math.max(target + dy / PX_PER_WORD, 0), max);
    kick();
    return true;
  };

  // Molette : un mot par cran, avec un temps de pause entre deux mots, pour que la roue reste
  // lisible même avec l'élan d'un trackpad. La roue ne tourne que lorsque la section est calée
  // en plein écran ; si elle est presque en place, le geste la cale d'abord en douceur.
  // Au premier ou au dernier mot, l'élan du geste en cours est absorbé ; un nouveau geste
  // rend la main à la page.
  const STEP_DELTA = 40, STEP_PAUSE = 450, GESTURE_GAP = 200;
  let acc = 0, lockUntil = 0, lastEvt = 0, hold = false, idx = 0;
  const offset = () => section.getBoundingClientRect().top;
  const aligned = () => Math.abs(offset()) <= 6;
  wheel.addEventListener('wheel', (e) => {
    if (Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
    const dy = e.deltaMode === 1 ? e.deltaY * 40 : e.deltaY;
    const now = performance.now();
    const newGesture = now - lastEvt > GESTURE_GAP;
    lastEvt = now;
    if (newGesture) { hold = false; acc = 0; }
    if (hold) { e.preventDefault(); return; }                  // fin d'élan d'un calage ou d'une butée
    if (!aligned()) {
      const off = offset();
      const towards = (dy > 0 && off > 0) || (dy < 0 && off < 0);
      if (towards && Math.abs(off) < window.innerHeight * 0.6) {
        e.preventDefault();
        window.scrollTo({ top: window.scrollY + off, behavior: 'smooth' });
        hold = true;
      }
      return;                                                    // sinon la page défile normalement
    }
    const dir = Math.sign(dy);
    const atEnd = (dir > 0 && idx >= n - 1) || (dir < 0 && idx <= 0);
    if (atEnd) {
      if (newGesture) return;                                    // nouveau geste : la page défile
      e.preventDefault(); hold = true; return;
    }
    e.preventDefault();
    if (now < lockUntil) return;
    if (Math.sign(acc) !== dir) acc = 0;
    acc += dy;
    if (Math.abs(acc) >= STEP_DELTA) {
      idx += dir; acc = 0; lockUntil = now + STEP_PAUSE;
      target = idx; kick();
    }
  }, { passive: false });

  let lastY = null;
  wheel.addEventListener('touchstart', (e) => { lastY = e.touches[0].clientY; }, { passive: true });
  wheel.addEventListener('touchmove', (e) => {
    if (lastY === null || !aligned()) { lastY = e.touches[0].clientY; return; }
    const y = e.touches[0].clientY, dy = lastY - y;
    lastY = y;
    if (move(dy * 1.4) && e.cancelable) e.preventDefault();
  }, { passive: false });
  wheel.addEventListener('touchend', () => { lastY = null; target = Math.round(target); idx = target; kick(); });


  window.addEventListener('resize', measure);
  document.fonts && document.fonts.ready.then(measure);
  measure();
}
initSkillsWheel();

/* Stats : d'après Projets_secteurs.mp4 (analyse image par image).
   - Les cartes s'ouvrent en 3D comme une porte : charnière sur leur bord extérieur, côté intérieur
     d'abord tourné vers l'arrière (~80°), qui revient à plat pendant que la carte remonte avec la page.
     Pas de translation propre : c'est le scroll normal qui les fait monter.
   - Le titre s'allume lettre par lettre (opacity 0,15 → 1), lié au scroll.
   - Les chiffres comptent en temps (ease-out) dès que les cartes entrent : ~1,2 s et ~2,7 s.
   Sans JS ou en mouvement réduit : cartes à plat, titre blanc, vrais chiffres. */
function initStats() {
  const section = document.querySelector('.numbers');
  if (!section || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const wrap = section.querySelector('.numbers__cards');
  const cards = [...wrap.querySelectorAll('.stat-card')];
  const vals = cards.map((c) => c.querySelector('.stat-card__value'));
  const title = section.querySelector('.section__title');
  const clamp = (v) => Math.min(Math.max(v, 0), 1);

  // titre découpé en lettres (le texte reste lisible par les lecteurs d'écran via aria-label)
  let letters = [];
  if (title) {
    const text = title.textContent.trim();
    title.setAttribute('aria-label', text);
    title.textContent = '';
    text.split(' ').forEach((word, wi, arr) => {
      const w = document.createElement('span');
      w.className = 'numbers__word';
      w.setAttribute('aria-hidden', 'true');
      [...word].forEach((ch) => {
        const l = document.createElement('span');
        l.className = 'numbers__char';
        l.textContent = ch;
        w.appendChild(l);
      });
      title.appendChild(w);
      if (wi < arr.length - 1) title.appendChild(document.createTextNode(' '));
    });
    letters = [...title.querySelectorAll('.numbers__char')];
  }

  // compteurs liés au scroll : le chiffre monte pendant que la carte s'ouvre,
  // puis se fixe sur le vrai nombre une fois la carte à plat (il ne redescend plus)
  const setVal = (v, n) => { v.textContent = (v.dataset.prefix || '') + n + (v.dataset.suffix || ''); };
  const locked = vals.map(() => false);
  vals.forEach((v) => setVal(v, 0));
  section.classList.add('numbers--anim');
  let ticking = false;
  const render = () => {
    ticking = false;
    const vh = window.innerHeight;
    if (letters.length) {
      const tt = title.getBoundingClientRect().top;
      const tp = clamp((vh * 0.82 - tt) / (vh * 0.27));
      const n = letters.length;
      letters.forEach((l, i) => { l.style.opacity = (0.15 + 0.85 * clamp(tp * (n + 1) - i)).toFixed(3); });
    }
    cards.forEach((card, ci) => {
      const top = card.getBoundingClientRect().top; // rotateY ne change pas le haut de la carte (charnière verticale)
      // plus ample que la v3 : part de 88° et s'ouvre sur une plus longue course (du bas jusqu'au tiers haut)
      const p = clamp((vh - top) / (vh * 0.68));
      const theta = 88 * Math.pow(1 - p, 1.4);
      card.style.opacity = (0.35 + 0.65 * clamp(p * 2.2)).toFixed(3);
      const side = card.classList.contains('stat-card--left') ? 1 : -1;
      card.style.transform = `rotateY(${(side * theta).toFixed(2)}deg)`;
      const v = vals[ci];
      if (!locked[ci]) {
        const cp = clamp((vh * 0.95 - top) / (vh * 0.5)); // de l'entrée de la carte jusqu'à ~45 % de l'écran
        setVal(v, Math.round(+v.dataset.to * (1 - Math.pow(1 - cp, 2))));
        if (cp >= 1) locked[ci] = true;
      }
    });
  };
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(render); } };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  render();
}
initStats();

