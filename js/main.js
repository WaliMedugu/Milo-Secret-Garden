/* Milo's Secret Garden: everything that moves. */
(function () {
  'use strict';

  // Milo can change any of these whenever she likes; the page updates itself.
  const SITE = {
    whatsapp: '', // digits only, country code first, e.g. '2348012345678'
    payment: {
      bank: '',
      accountName: '',
      accountNumber: '',
    },
    lettersEndpoint: '', // optional form endpoint (Formspree, Supabase…) for the letters list
  };

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n));
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  const ease = {
    out: (t) => 1 - Math.pow(1 - t, 3),
    in: (t) => t * t * t,
    inOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  };
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(pointer: fine)').matches;
  const store = {
    get(key) { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } },
    set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private mode */ } },
  };

  /* ---------- plant the art ---------- */

  $('#garden-defs').innerHTML = ART.defs;
  const ARTS = { vista: ART.vista, wall: ART.gateWall, front: ART.gateFront, key: () => ART.key, form: ART.dressForm };
  $$('[data-art]').forEach((el) => el.insertAdjacentHTML('afterbegin', ARTS[el.dataset.art]()));
  $$('[data-mascot]').forEach((el) => el.insertAdjacentHTML('afterbegin', ART.mascot(el.dataset.mascot, el.dataset.hold)));
  // Nobody blinks in sync.
  $$('.critter__eyes, .critter__body').forEach((el) => { el.style.animationDelay = `${(-Math.random() * 5).toFixed(2)}s`; });

  const FACES = { bunnie: '40 4 120 140', piggie: '40 30 120 118', pangie: '44 44 112 104', pidgie: '44 26 112 126' };
  const face = (name) => ART.mascot(name).replace('viewBox="0 0 200 220"', `viewBox="${FACES[name]}"`);

  /* ---------- sticker-collage headings ---------- */

  const TEXTURES = ['sprinkle', 'gingham', 'floral', 'waves', 'stripes', 'jelly', 'butter', 'mint', 'lilac', 'sky', 'chenille', 'cherry', 'autumn'];

  function stickerize(el) {
    const text = el.textContent.trim();
    const r = ART.rng([...text].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7));
    el.textContent = '';
    let i = 0, last = -1;
    text.split(/\s+/).forEach((word) => {
      const w = document.createElement('span');
      w.className = 'w';
      w.setAttribute('aria-hidden', 'true');
      for (const ch of word) {
        let t;
        do { t = Math.floor(r() * TEXTURES.length); } while (t === last);
        last = t;
        const l = document.createElement('span');
        l.className = `l tx-${TEXTURES[t]}`;
        l.dataset.l = ch;
        l.style.setProperty('--r', `${((r() - 0.5) * 13).toFixed(1)}deg`);
        l.style.setProperty('--y', `${((r() - 0.5) * 0.09).toFixed(3)}em`);
        l.style.setProperty('--i', i++);
        const inner = document.createElement('span');
        inner.textContent = ch;
        l.append(inner);
        w.append(l);
      }
      el.append(w);
    });
    const label = document.createElement('span');
    label.className = 'sr-only';
    label.textContent = text;
    el.append(label);
    el.dataset.split = '';
  }
  $$('[data-sticker]').forEach(stickerize);

  /* ---------- sounds: tiny synthesized bells, no audio files ---------- */

  const sound = (() => {
    let ctx = null;
    let on = store.get('msg-sound') !== false;
    const btn = $('.sound');
    const sync = () => btn.setAttribute('aria-pressed', String(on));
    sync();
    function audio() {
      if (!ctx) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return null;
        ctx = new Ctx();
      }
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    }
    function chime(freqs, gap = 0.07, vol = 0.07) {
      if (!on) return;
      const c = audio();
      if (!c) return;
      freqs.forEach((fq, i) => {
        const t = c.currentTime + i * gap;
        [[1, 1, 1.1], [2.76, 3, 0.4]].forEach(([mult, quiet, len]) => {
          const o = c.createOscillator(), g = c.createGain();
          o.type = 'sine';
          o.frequency.value = fq * mult;
          g.gain.setValueAtTime(0.0001, t);
          g.gain.exponentialRampToValueAtTime(vol / quiet, t + 0.012);
          g.gain.exponentialRampToValueAtTime(0.0001, t + len);
          o.connect(g).connect(c.destination);
          o.start(t);
          o.stop(t + len + 0.05);
        });
      });
    }
    btn.addEventListener('click', () => {
      on = !on;
      store.set('msg-sound', on);
      sync();
      chime([880, 1318.5], 0.08, 0.05);
    });
    const SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66];
    return {
      ting: (n) => chime([SCALE[(n - 1) % SCALE.length] * 2, SCALE[(n - 1) % SCALE.length] * 3], 0.09),
      pop: () => chime([1318.5], 0, 0.035),
      key: () => chime([392, 523.25, 659.25, 783.99], 0.1, 0.05),
      fanfare: () => chime([523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98, 2093], 0.11, 0.06),
    };
  })();

  /* ---------- petals and sparkles ---------- */

  const PETALS = ['#f49ac1', '#fde3ec', '#f6d26a', '#c9b1f2', '#ffffff', '#e8558e', '#8fd3f4'];

  function burst(x, y, n = 22, spread = 1) {
    if (reduceMotion) return;
    for (let i = 0; i < n; i++) {
      const el = document.createElement('div');
      el.className = 'petal';
      el.style.background = PETALS[i % PETALS.length];
      el.style.opacity = '0';
      document.body.append(el);
      const a = Math.random() * Math.PI * 2, v = (50 + Math.random() * 130) * spread;
      const dx = Math.cos(a) * v, dy = Math.sin(a) * v - 50 * spread;
      const rot = (Math.random() - 0.5) * 900;
      const s = 0.6 + Math.random() * 0.8;
      el.animate([
        { transform: `translate(${x}px, ${y}px) rotate(0deg) scale(${s})`, opacity: 1 },
        { transform: `translate(${x + dx}px, ${y + dy}px) rotate(${rot / 2}deg) scale(${s})`, opacity: 1, offset: 0.4 },
        { transform: `translate(${x + dx * 1.25}px, ${y + dy + 170 * spread}px) rotate(${rot}deg) scale(${s * 0.8})`, opacity: 0 },
      ], { duration: 1100 + Math.random() * 800, easing: 'cubic-bezier(.2,.7,.4,1)' }).onfinish = () => el.remove();
    }
  }

  const centerOf = (el) => {
    const b = el.getBoundingClientRect();
    return [b.left + b.width / 2, b.top + b.height / 2];
  };

  if (finePointer && !reduceMotion) {
    const pool = [];
    let last = 0, lx = 0, ly = 0;
    addEventListener('pointermove', (e) => {
      const now = performance.now();
      if (now - last < 34 || Math.hypot(e.clientX - lx, e.clientY - ly) < 16) return;
      last = now; lx = e.clientX; ly = e.clientY;
      let el = pool.pop();
      if (!el) {
        el = document.createElement('div');
        el.className = 'spark';
        el.style.opacity = '0';
        el.innerHTML = '<svg viewBox="-10 -10 20 20" width="16" height="16"><use href="#sparkle"/></svg>';
        document.body.append(el);
      }
      el.firstChild.style.fill = PETALS[Math.floor(Math.random() * PETALS.length)];
      const s = 0.45 + Math.random() * 0.7, dx = (Math.random() - 0.5) * 34, dy = 12 + Math.random() * 28;
      el.animate([
        { transform: `translate(${lx - 8}px, ${ly - 8}px) scale(${s}) rotate(0deg)`, opacity: 1 },
        { transform: `translate(${lx - 8 + dx}px, ${ly - 8 + dy}px) scale(0) rotate(140deg)`, opacity: 0 },
      ], { duration: 720, easing: 'cubic-bezier(.2,.6,.3,1)' }).onfinish = () => pool.push(el);
    }, { passive: true });
  }

  /* ---------- the toast: garden folk talking ---------- */

  const toast = $('.toast'), toastText = $('.toast__text'), toastFace = $('.toast__face');
  let toastTimer = 0, toastWho = '';
  function say(text, who = 'bunnie') {
    if (who !== toastWho) { toastFace.innerHTML = face(who); toastWho = who; }
    toastText.textContent = text;
    toast.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('is-on'), 3600);
  }

  /* ---------- 1. the gate ---------- */

  const gate = $('.gate'), sticky = $('.gate__sticky'), scene = $('.scene'), vista = $('.vista');
  const keyEl = $('.gate__key'), bunnie = $('.gate__bunnie'), intro = $('.gate__intro'), tagline = $('.gate__tagline');
  const welcomeTitle = $('.gate__welcome .st');
  const KEY_TO = { x: 831, y: 785 }; // the keyhole, in wall units (1600 × 1000)
  let gateTop = 0, gateRange = 1, sceneW = 1, sceneH = 1, bunnieX = 552, bunnieFeet = 950, pawY = 902;
  let lastP = -1;

  function layout() {
    const vh = sticky.clientHeight;
    gateTop = gate.offsetTop;
    gateRange = Math.max(1, gate.offsetHeight - vh);
    sceneW = scene.offsetWidth;
    sceneH = scene.offsetHeight;
    // On short, wide screens sink the wall a little so the door starts below the tagline.
    const taglineBottom = intro.offsetTop + tagline.offsetTop + tagline.offsetHeight;
    const doorTop = vh - sceneH * 0.44;
    sticky.style.setProperty('--scene-shift', `${-clamp(taglineBottom + 16 - doorTop, 0, sceneH * 0.09)}px`);
    bunnieX = ((bunnie.offsetLeft + bunnie.offsetWidth / 2) / sceneW) * 1600;
    bunnieFeet = ((bunnie.offsetTop + bunnie.offsetHeight) / sceneH) * 1000;
    pawY = bunnieFeet - (bunnie.offsetHeight / sceneH) * 1000 * 0.245;
    lastP = -1;
  }

  function renderGate() {
    const raw = clamp((scrollY - gateTop) / gateRange);
    const p = reduceMotion ? 0.48 : raw;
    if (p === lastP) return;
    lastP = p;

    const introT = reduceMotion ? 0 : ease.out(seg(p, 0, 0.1));
    const ivy = ease.inOut(seg(p, 0.03, 0.2));
    const fly = ease.inOut(seg(p, 0.1, 0.2));
    const turn = ease.inOut(seg(p, 0.2, 0.26));
    const door = ease.inOut(seg(p, 0.26, 0.48));
    const hop = reduceMotion ? 0 : seg(p, 0.3, 0.5);
    const zoom = reduceMotion ? 0 : ease.in(seg(p, 0.46, 0.92));
    const fade = reduceMotion ? 0 : seg(p, 0.78, 0.92);
    const welcome = reduceMotion ? 0 : ease.out(seg(p, 0.86, 1));

    const s = sticky.style;
    s.setProperty('--intro', introT.toFixed(4));
    s.setProperty('--ivy', ivy.toFixed(4));
    s.setProperty('--door', door.toFixed(4));
    s.setProperty('--fade', fade.toFixed(4));
    s.setProperty('--welcome', welcome.toFixed(4));
    document.documentElement.style.setProperty('--brand', introT.toFixed(3));

    scene.style.transform = `translateX(-50%) scale(${(1 + zoom * 8).toFixed(4)})`;
    scene.style.opacity = (1 - fade).toFixed(3);
    vista.style.transform = `translateX(-50%) scale(${(1.3 - 0.3 * ease.out(seg(p, 0.4, 0.96))).toFixed(4)})`;

    // The key flies from Bunnie's paws in an arc, lands in the keyhole and turns.
    const u = 1 - fly;
    const from = { x: bunnieX, y: pawY }, arc = { x: (bunnieX + KEY_TO.x) / 2 - 40, y: Math.min(pawY, KEY_TO.y) - 170 };
    const kx = u * u * from.x + 2 * u * fly * arc.x + fly * fly * KEY_TO.x;
    const ky = u * u * from.y + 2 * u * fly * arc.y + fly * fly * KEY_TO.y;
    const ks = 1 + Math.sin(fly * Math.PI) * 0.4;
    keyEl.style.transform = `translate(${(kx / 1600) * sceneW}px, ${(ky / 1000) * sceneH}px) translate(-50%, -50%) rotate(${-30 + fly * 390}deg) scale(${ks}, ${ks * Math.cos(turn * Math.PI)})`;
    keyEl.style.opacity = (1 - clamp(door * 4)).toFixed(3);

    // Bunnie hops through the door ahead of you, three little hops.
    const hx = hop * (800 - bunnieX);
    const hy = hop * (908 - bunnieFeet) - Math.abs(Math.sin(hop * Math.PI * 3)) * 46 * (1 - hop * 0.4);
    bunnie.style.transform = `translate(${(hx / 1600) * sceneW}px, ${(hy / 1000) * sceneH}px) scale(${1 - hop * 0.45})`;
    bunnie.style.opacity = (1 - seg(hop, 0.78, 1)).toFixed(3);

    gate.classList.toggle('gate--entered', !reduceMotion && p > 0.1);
    gate.classList.toggle('gate--welcome', welcome > 0.5);
    if (welcome > 0.3 && !welcomeTitle.classList.contains('is-in')) {
      welcomeTitle.classList.add('is-in');
      if (!found.size && !store.get('msg-hinted')) {
        store.set('msg-hinted', true);
        setTimeout(() => {
          say('Psst! I dropped seven treasures around the garden. Tap anything shiny!');
          $('.satchel').classList.add('is-hinting');
        }, 900);
      }
    }
  }

  // A slow, story-paced scroll for the "Turn the key" button.
  let glide = 0;
  function glideTo(target, ms) {
    cancelAnimationFrame(glide);
    const start = scrollY, t0 = performance.now();
    const step = (now) => {
      const t = clamp((now - t0) / ms);
      scrollTo({ top: start + (target - start) * ease.inOut(t), behavior: 'instant' });
      if (t < 1) glide = requestAnimationFrame(step);
    };
    glide = requestAnimationFrame(step);
  }
  ['wheel', 'touchstart', 'keydown'].forEach((type) => addEventListener(type, () => cancelAnimationFrame(glide), { passive: true }));

  $('[data-turn-key]').addEventListener('click', (e) => {
    sound.key();
    burst(...centerOf(e.currentTarget), 16);
    if (reduceMotion) $('#garden').scrollIntoView();
    else glideTo(gateTop + gateRange * 0.5, 2600);
  });

  /* ---------- 2. treasures ---------- */

  const TREASURES = {
    pearl: { name: 'a pearl', where: 'by the gate' },
    cherry: { name: 'a cherry charm', where: 'in the garden' },
    ring: { name: 'a pink gem ring', where: 'in the grass' },
    bell: { name: 'a lucky bell', where: 'by the dress form' },
    daisy: { name: 'a daisy clip', where: 'on the polaroid' },
    star: { name: 'a star sticker', where: 'on the seed packet' },
    locket: { name: 'a heart locket', where: 'out in the dusk' },
  };
  const ORDER = Object.keys(TREASURES);
  const found = new Set((store.get('msg-treasures') || []).filter((id) => id in TREASURES));

  // TODO(human): what Bunnie says each time a treasure lands in his satchel.
  function bunnieCheer(treasure, count, total) {
    return `You found ${treasure.name}! ${count} of ${total}.`;
  }

  const satchel = $('.satchel'), satchelPanel = $('#satchel-panel'), slots = $('.satchel-panel__slots');
  slots.innerHTML = ORDER.map((id) => `<li data-slot="${id}">${ART.trinket(id)}<span class="sr-only"></span></li>`).join('');

  function syncSatchel() {
    $('.satchel__count b').textContent = found.size;
    ORDER.forEach((id) => {
      const li = $(`[data-slot="${id}"]`, slots);
      li.classList.toggle('found', found.has(id));
      $('.sr-only', li).textContent = found.has(id) ? TREASURES[id].name : 'not found yet';
    });
  }

  function flyToSatchel(btn, id) {
    const [fx, fy] = centerOf(btn);
    const [tx, ty] = centerOf($('.satchel__bag'));
    if (reduceMotion) return;
    const outer = document.createElement('div');
    outer.className = 'flyer';
    outer.innerHTML = `<div>${ART.trinket(id)}</div>`;
    document.body.append(outer);
    const inner = outer.firstChild;
    const ms = 1000;
    // X and Y run on different easings, so the path bends into an arc.
    outer.animate([{ transform: `translateX(${fx - 21}px)` }, { transform: `translateX(${tx - 21}px)` }], { duration: ms, easing: 'cubic-bezier(.4,0,.6,1)' });
    inner.animate([
      { transform: `translateY(${fy - 21}px) scale(1.2) rotate(0deg)`, easing: 'cubic-bezier(.2,.7,.4,1)' },
      { transform: `translateY(${Math.min(fy, ty) - 150}px) scale(1.7) rotate(180deg)`, offset: 0.42, easing: 'cubic-bezier(.6,0,.8,.4)' },
      { transform: `translateY(${ty - 21}px) scale(.45) rotate(380deg)` },
    ], { duration: ms }).onfinish = () => {
      outer.remove();
      satchel.classList.remove('is-bump');
      void satchel.offsetWidth;
      satchel.classList.add('is-bump');
      syncSatchel();
    };
  }

  function collect(btn) {
    const id = btn.dataset.treasure;
    if (found.has(id)) return;
    found.add(id);
    store.set('msg-treasures', [...found]);
    satchel.classList.remove('is-hinting');
    sound.ting(found.size);
    burst(...centerOf(btn), 18);
    flyToSatchel(btn, id);
    btn.classList.add('is-found');
    if (reduceMotion) syncSatchel();
    say(bunnieCheer(TREASURES[id], found.size, ORDER.length));
    if (found.size === ORDER.length) setTimeout(celebrate, 1400);
  }

  $$('.treasure').forEach((btn) => {
    const id = btn.dataset.treasure;
    btn.innerHTML = ART.trinket(id);
    btn.setAttribute('aria-label', 'Something shiny');
    btn.style.setProperty('--gd', `${(Math.random() * 4).toFixed(2)}s`);
    btn.classList.toggle('is-found', found.has(id));
    btn.addEventListener('click', () => collect(btn));
  });
  syncSatchel();

  function setPanel(open) {
    satchelPanel.hidden = !open;
    satchel.setAttribute('aria-expanded', String(open));
  }
  satchel.addEventListener('click', () => setPanel(satchelPanel.hidden));
  document.addEventListener('click', (e) => { if (!e.target.closest('.satchel-wrap')) setPanel(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setPanel(false); });
  $('.satchel-panel__reset').addEventListener('click', () => {
    found.clear();
    store.set('msg-treasures', []);
    $$('.treasure').forEach((btn) => btn.classList.remove('is-found'));
    syncSatchel();
    say('All hidden again. Happy hunting!');
  });

  const party = $('.party');
  function celebrate() {
    sound.fanfare();
    burst(innerWidth / 2, innerHeight / 2, 90, 2.4);
    if (typeof party.showModal === 'function') party.showModal();
  }
  $$('[data-close]', party).forEach((el) => el.addEventListener('click', () => party.close()));

  /* ---------- 3. the garden folk ---------- */

  $$('.plot').forEach((plot) => {
    const who = $('[data-mascot]', plot).dataset.mascot;
    const play = () => {
      plot.classList.remove('is-playing');
      void plot.offsetWidth;
      plot.classList.add('is-playing');
      clearTimeout(plot.playTimer);
      plot.playTimer = setTimeout(() => plot.classList.remove('is-playing'), 1200);
    };
    plot.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') play(); });
    $('.plot__link', plot).addEventListener('click', (e) => {
      e.preventDefault();
      play();
      sound.pop();
      say(e.currentTarget.dataset.soon, who);
    });
  });

  /* ---------- 4. Milofy it ---------- */

  const pieces = Object.fromEntries($$('.piece').map((el) => [el.dataset.piece, el]));
  const chips = $$('.chip');
  const milofyBtn = $('[data-milofy]');
  const buds = $$('.meter__buds i');
  const meterText = $('.meter__text');
  const LEVELS = ['Plain base. Parents approve.', 'A little sneaky.', 'Getting fun.', 'Very Milo.', 'Extremely Milo.', 'Fully Milofied!'];

  function setPiece(name, on) {
    const piece = pieces[name];
    if (piece.classList.contains('on') === on) return;
    piece.classList.toggle('on', on);
    $(`.chip[data-piece="${name}"]`).setAttribute('aria-pressed', String(on));
    if (on) {
      sound.pop();
      requestAnimationFrame(() => burst(...centerOf(piece), 10, 0.6));
    }
    const count = $$('.piece.on').length;
    buds.forEach((b, i) => b.classList.toggle('on', i < count));
    meterText.textContent = LEVELS[count];
    milofyBtn.textContent = count === chips.length ? 'Back to basics' : 'Milofy it';
  }
  chips.forEach((chip) => chip.addEventListener('click', () => setPiece(chip.dataset.piece, chip.getAttribute('aria-pressed') !== 'true')));
  milofyBtn.addEventListener('click', () => {
    const names = chips.map((c) => c.dataset.piece);
    const allOn = names.every((n) => pieces[n].classList.contains('on'));
    names.forEach((n, i) => setTimeout(() => setPiece(n, !allOn), reduceMotion ? 0 : i * 170));
    if (!allOn) setTimeout(sound.fanfare, names.length * 170);
  });

  /* ---------- 5. ordering: whatever Milo puts in SITE shows up here ---------- */

  const pay = SITE.payment;
  if (pay.accountNumber) {
    $$('[data-pay]').forEach((el) => { el.textContent = pay[el.dataset.pay] || '—'; });
    $('[data-payment-details]').hidden = false;
    $('[data-payment-soon]').hidden = true;
    $('[data-copy]').addEventListener('click', async (e) => {
      try {
        await navigator.clipboard.writeText(pay.accountNumber.replace(/\s/g, ''));
        e.currentTarget.textContent = 'Copied!';
      } catch {
        e.currentTarget.textContent = 'Select it';
      }
    });
  }
  const wa = SITE.whatsapp.replace(/\D/g, '');
  $$('[data-whatsapp]').forEach((a) => {
    if (!wa) return;
    a.href = `https://wa.me/${wa}`;
    a.target = '_blank';
    a.rel = 'noopener';
    a.hidden = false;
  });

  /* ---------- 6. letters ---------- */

  $('.letters__form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const formEl = e.currentTarget, input = formEl.elements.email, msg = $('.letters__msg');
    if (!input.checkValidity()) {
      msg.textContent = "Hmm, Pidgie can't find that address. Check the spelling?";
      input.focus();
      return;
    }
    if (!SITE.lettersEndpoint) {
      msg.textContent = "The letterbox isn't open quite yet. Pidgie's still sharpening her quill, so check back soon!";
      return;
    }
    try {
      const res = await fetch(SITE.lettersEndpoint, { method: 'POST', body: new FormData(formEl), headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error(res.statusText);
      msg.textContent = "Coo! You're on the list. Your first letter is on its way.";
      formEl.reset();
      burst(...centerOf(msg), 24);
      sound.fanfare();
    } catch {
      msg.textContent = 'The post got stuck. Try again in a moment?';
    }
  });

  /* ---------- dusk fireflies ---------- */

  $('.dusk__flies').innerHTML = Array.from({ length: 26 }, () => {
    const st = [
      `left:${(Math.random() * 96 + 2).toFixed(1)}%`, `top:${(Math.random() * 80 + 6).toFixed(1)}%`,
      `--d:${(6 + Math.random() * 8).toFixed(1)}s`, `--g:${(1.6 + Math.random() * 2).toFixed(1)}s`,
      `--dx:${((Math.random() - 0.5) * 120).toFixed(0)}px`, `--dy:${((Math.random() - 0.5) * 100).toFixed(0)}px`,
      `animation-delay:${(-Math.random() * 8).toFixed(1)}s, ${(-Math.random() * 3).toFixed(1)}s`,
    ];
    return `<span style="${st.join(';')}"></span>`;
  }).join('');

  /* ---------- the growing vine (scroll progress, wide screens) ---------- */

  const vineHost = $('.vine');
  let vine = null;
  function buildVine() {
    vine = null;
    if (getComputedStyle(vineHost).display === 'none') { vineHost.innerHTML = ''; return; }
    const h = vineHost.clientHeight, mid = 28;
    let d = `M${mid} 0`;
    for (let y = 6; y <= h; y += 6) d += `L${(mid + Math.sin(y / 52) * 11).toFixed(1)} ${y}`;
    vineHost.innerHTML = `<svg viewBox="0 0 56 ${h}" preserveAspectRatio="none"><path d="${d}" fill="none" stroke="#4f8a46" stroke-width="3" stroke-linecap="round"/></svg>`;
    const svg = vineHost.firstChild, path = svg.firstChild, len = path.getTotalLength();
    path.style.strokeDasharray = `${len}`;
    const bits = [];
    let side = 1;
    for (let at = 26; at < len - 10; at += 34) {
      const pt = path.getPointAtLength(at);
      side = -side;
      const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      const bloom = Math.round(at / 34) % 6 === 0;
      if (bloom) {
        g.setAttribute('class', 'vine__bloom');
        const c = PETALS[Math.floor(Math.random() * 4)];
        g.innerHTML = `<g transform="translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)}) scale(1.5)"><use href="#fl-bloom" fill="${c}"/></g>`;
      } else {
        g.setAttribute('class', 'vine__leaf');
        g.innerHTML = `<path d="M0 0C-5-5-5-12 0-18C5-12 5-5 0 0Z" transform="translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)}) rotate(${side * 60})" fill="${side > 0 ? '#5fa35a' : '#4e9150'}" stroke="#2f5d33" stroke-opacity=".5" stroke-width="1"/>`;
      }
      svg.append(g);
      bits.push([at / len, g]);
    }
    vine = { path, len, bits };
  }
  function renderVine() {
    if (!vine) return;
    const max = document.documentElement.scrollHeight - innerHeight;
    const p = clamp(scrollY / Math.max(1, max));
    vine.path.style.strokeDashoffset = `${vine.len * (1 - p)}`;
    vine.bits.forEach(([at, g]) => g.classList.toggle('is-on', p >= at));
  }

  /* ---------- reveal on scroll ---------- */

  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-in');
      $$('.st', entry.target).forEach((st) => st.classList.add('is-in'));
      io.unobserve(entry.target);
    });
  }, { threshold: 0.18 });
  $$('.reveal').forEach((el) => io.observe(el));
  $$('.st').forEach((st) => { if (!st.closest('.reveal, .gate, .party')) io.observe(st); });
  $$('.party .st').forEach((st) => st.classList.add('is-in'));

  /* ---------- the loop ---------- */

  let ticking = false;
  function frame() {
    ticking = false;
    renderGate();
    renderVine();
  }
  const requestFrame = () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };
  addEventListener('scroll', requestFrame, { passive: true });
  addEventListener('resize', () => { layout(); buildVine(); requestFrame(); });
  layout();
  buildVine();
  frame();
  if (document.fonts) document.fonts.ready.then(() => { layout(); requestFrame(); });
})();
