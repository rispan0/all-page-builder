/* Page Builder Static Runtime */
window.tailwind = window.tailwind || {};
function withOpacity(varName) {
  return function(opts) {
    var o = opts && opts.opacityValue;
    if (!o || o.indexOf('var(') !== -1) {
      return 'var(' + varName + ')';
    }
    return 'color-mix(in srgb, var(' + varName + ') calc(' + o + ' * 100%), transparent)';
  };
}
tailwind.config = {
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-sans)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        heading: ['var(--font-heading)', 'var(--font-sans)', 'sans-serif'],
      },
      colors: {
        border: 'var(--border)',
        background: withOpacity('--background'),
        foreground: withOpacity('--foreground'),
        primary: {
          DEFAULT: withOpacity('--primary'),
          foreground: 'var(--primary-foreground)'
        },
        card: {
          DEFAULT: withOpacity('--card'),
          foreground: 'var(--card-foreground)'
        },
        muted: {
          DEFAULT: withOpacity('--muted'),
          foreground: 'var(--muted-foreground)'
        },
        accent: {
          DEFAULT: withOpacity('--accent'),
          foreground: 'var(--accent-foreground)'
        }
      }
    }
  }
};

document.addEventListener('click', function(e) {
  var target = e.target;
  var themeToggle = target && target.closest ? target.closest('[data-theme-toggle="true"]') : null;
  if (themeToggle) {
    document.documentElement.classList.toggle('dark');
    return;
  }
  var mobileToggle = target && target.closest ? target.closest('[data-action="toggle-mobile-menu"]') : null;
  if (mobileToggle) {
    var menu = document.getElementById('mobile-menu');
    if (menu) { menu.classList.toggle('hidden'); }
    return;
  }
});
/* Page Builder header runtime: the scroll part of the navbar behaviours, shared by the canvas and the assembled site. */
(function () {
  var header = document.getElementById('pb-layout-header');
  if (!header) return;
  var behavior = header.getAttribute('data-behavior');

  // A fixed header leaves the page flow: keep its height free at the top so it does not cover the first section.
  // A transparent header overlays the first section on purpose, so it gets no room.
  if (behavior === 'fixed') {
    var reserve = function () { document.body.style.paddingTop = header.offsetHeight + 'px'; };
    reserve();
    if (typeof ResizeObserver === 'function') new ResizeObserver(reserve).observe(header);
    return;
  }

  if (behavior === 'transparent') {
    var lastScrolled = null;
    var checkScrolled = function () {
      var scrolled = window.scrollY > 20;
      if (scrolled !== lastScrolled) {
        lastScrolled = scrolled;
        header.setAttribute('data-scrolled', scrolled ? 'true' : 'false');
      }
    };
    checkScrolled();
    window.addEventListener('scroll', checkScrolled, { passive: true });
    return;
  }

  if (behavior === 'auto-hide') {
    var lastY = window.scrollY;
    var hidden = null;
    var setHidden = function (next) {
      if (next !== hidden) {
        hidden = next;
        header.setAttribute('data-hidden', next ? 'true' : 'false');
      }
    };
    setHidden(false);
    window.addEventListener('scroll', function () {
      var y = window.scrollY;
      // Near the top the header always shows; below its own height it hides going down and returns going up.
      if (y <= header.offsetHeight) setHidden(false);
      else if (y > lastY) setHidden(true);
      else if (y < lastY) setHidden(false);
      lastY = y;
    }, { passive: true });
  }
})();

/* Page Builder section scripts: runtime.
   Each section's script region holds one function expression: function (root, { signal } = {}) { ...; return cleanup; }
   This runtime reads the regions of this file, mounts every function with its section's root element and an
   AbortSignal, and, when the page goes away, aborts the signal and calls the returned cleanup. One failing
   section never stops the others. (The same file is served by Preview and by the export.) */
(function () {
  var src = (document.currentScript && document.currentScript.src) || "./script.js";
  var unmounts = [];

  function mount(key, body) {
    var source = String(body).replace(/^\s+|[\s;]+$/g, "");
    if (!source) return;
    var root = document.querySelector('[data-section-key="' + key + '"]');
    if (!root) return;
    var controller = new AbortController();
    try {
      // The newline before the closing bracket keeps a trailing line comment from swallowing it.
      var fn = new Function("return (" + source + "\n)")();
      if (typeof fn !== "function") return;
      var cleanup = fn(root, { signal: controller.signal });
      unmounts.push(function () {
        controller.abort();
        if (typeof cleanup === "function") cleanup();
      });
    } catch (e) {
      controller.abort();
      console.error("[page-builder] section script '" + key + "' failed:", e);
    }
  }

  function mountAll(text) {
    // The marker text is spelled with escapes so that this runtime never looks like a region itself.
    var re = new RegExp("/\\* @section ([\\w-]+) \\*/([\\s\\S]*?)/\\* @end \\1 \\*/", "g");
    var m;
    while ((m = re.exec(String(text)))) mount(m[1], m[2]);
  }

  function boot() {
    // The editor canvas runs in an iframe without an origin (so no script in it can reach the app's IPC): it cannot fetch
    // script.js, so the page hands the text over in window.__pbSectionSource. Preview and the export fetch the file.
    if (typeof window.__pbSectionSource === "string") return mountAll(window.__pbSectionSource);
    fetch(src)
      .then(function (res) { return res && res.ok ? res.text() : ""; })
      .then(mountAll)
      .catch(function (e) { console.error("[page-builder] section scripts not loaded:", e); });
  }

  window.addEventListener("pagehide", function () {
    while (unmounts.length) {
      try { unmounts.pop()(); } catch (e) { console.error("[page-builder] section cleanup failed:", e); }
    }
  });

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();

/* @section hero */
(function (root, { signal } = {}) {
  var track = root.querySelector('.hero-track');
  var stage = root.querySelector('.hero-stage');
  var strack = root.querySelector('.hero-sights-track');
  var controls = root.querySelector('.hero-controls');
  var prev = root.querySelector('.hero-prev');
  var next = root.querySelector('.hero-next');
  var intro = root.querySelector('.hero-intro');
  var panelA = root.querySelector('.hero-panel-a');
  var panelB = root.querySelector('.hero-panel-b');
  if (!track || !stage || !strack || !controls) return function cleanup() {};

  var originals = Array.prototype.slice.call(strack.children);
  var count = originals.length;
  var mq = window.matchMedia('(prefers-reduced-motion: no-preference) and (min-height: 560px)');
  var names = [];
  var on = false, ac = null, raf = 0;
  var stageTop = 0, target = 0, smooth = 0, ready = false;
  var tMouseX = 0, tMouseY = 0, mouseX = 0, mouseY = 0;
  var cards = [], active = 0;

  function clamp(v, a, b) { a = a === undefined ? 0 : a; b = b === undefined ? 1 : b; return Math.min(b, Math.max(a, v)); }
  function smoothstep(e0, e1, v) { var x = clamp((v - e0) / (e1 - e0)); return x * x * (3 - 2 * x); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function seg(s, a, b, c, d) { var en = smoothstep(a, b, s), ex = smoothstep(c, d, s); return { enter: en, exit: ex, active: en * (1 - ex) }; }
  function set(name, value) { if (names.indexOf(name) < 0) names.push(name); root.style.setProperty(name, String(value)); }
  function n4(v) { return +v.toFixed(4); }

  // ---- Slider: 3 identical sets, instant jump back to the middle set ----
  function sightUpdate() {
    if (!cards.length) return;
    var cw = cards[0].offsetWidth;
    var gap = parseFloat(getComputedStyle(strack).columnGap || '0') || 0;
    set('--sights-shift', -(cw + gap) * active + 'px');
    cards.forEach(function (c, i) { c.classList.toggle('is-active', i === active); });
  }
  function sightJump(i) {
    strack.classList.add('is-jumping');
    active = i;
    sightUpdate();
    requestAnimationFrame(function () { requestAnimationFrame(function () { strack.classList.remove('is-jumping'); }); });
  }
  function sightNormalize() {
    if (active >= count * 2) sightJump(active - count);
    else if (active < count) sightJump(active + count);
  }
  function sightMove(dir) { active += dir; sightUpdate(); }
  function sightSelect(card) { var i = Number(card.dataset.sightIndex); if (isFinite(i)) { active = i; sightUpdate(); } }
  function sightSetup(sig) {
    var clones = [];
    for (var s = 0; s < 3; s++) {
      originals.forEach(function (card, i) {
        var c = card.cloneNode(true);
        c.dataset.sightIndex = String(s * count + i);
        c.setAttribute('role', 'button');
        c.setAttribute('tabindex', '0');
        var h = c.querySelector('h3');
        c.setAttribute('aria-label', 'Pilih ' + (h ? h.textContent : 'merek'));
        clones.push(c);
      });
    }
    strack.replaceChildren.apply(strack, clones);
    cards = clones;
    active = count;
    cards.forEach(function (c) {
      c.addEventListener('click', function () { sightSelect(c); }, { signal: sig });
      c.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); sightSelect(c); }
      }, { signal: sig });
    });
    strack.addEventListener('transitionend', function (e) { if (e.target === strack) sightNormalize(); }, { signal: sig });
    sightUpdate();
  }

  // ---- Scroll rig ----
  function measure() {
    var h = document.getElementById('pb-layout-header');
    root.style.setProperty('--hero-top', (h ? h.offsetHeight : 65) + 'px');
    stageTop = parseFloat(getComputedStyle(stage).top) || 0;
  }
  function tick() { if (!raf) raf = requestAnimationFrame(update); }
  function update() {
    raf = 0;
    var maxD = Math.max(1, track.offsetHeight - stage.offsetHeight);
    target = clamp(stageTop - track.getBoundingClientRect().top, 0, maxD);
    if (!ready) { smooth = target; ready = true; } else { smooth = lerp(smooth, target, 0.14); }
    if (Math.abs(smooth - target) < 0.08) smooth = target;
    mouseX = lerp(mouseX, tMouseX, 0.12);
    mouseY = lerp(mouseY, tMouseY, 0.12);

    var s = smooth;
    var f2 = seg(s, 560, 900, 1300, 1620);
    var f3 = seg(s, 1760, 2140, 2540, 2700);
    var progress = clamp(s / 2700);
    var introExit = smoothstep(90, 650, s);
    var sEnter = Math.pow(smoothstep(2760, 3560, s), 1.55);
    var sCtl = smoothstep(3360, 3660, s);
    var blurActive = clamp(f2.active + f3.active);
    var splitDrift = Math.pow(f2.enter, 1.5);
    var backScale = 0.76 + progress * 0.2 + f2.enter * 0.18 + f3.enter * 0.16;
    var heroY = progress * -74;
    var heroScale = progress * 0.23;
    var W = stage.clientWidth, H = stage.clientHeight;
    var gutter = W < 641 ? 16 : 48;
    var screenTop = Math.min(220, Math.max(112, H * 0.19)) - 50;
    var parentTop = H - (H - screenTop) / backScale;
    var swap = smoothstep(560, 610, s);

    set('--mx', n4(mouseX)); set('--my', n4(mouseY));
    set('--back-opacity', n4(1 - f2.active * 0.06));
    set('--back-x', n4(mouseX * -12) + 'px'); set('--back-y', n4(mouseY * -4) + 'px');
    set('--back-scale', n4(backScale));
    set('--four-y', n4(10 + progress * 10) + 'vh'); set('--four-scale', n4(0.78 + progress * 0.16));
    set('--bazaar-y', n4(20 - progress * 8) + 'vh');
    set('--blur-px', n4(blurActive * 14) + 'px'); set('--back-brightness', n4(1 - blurActive * 0.255));
    set('--bazaar-blur-px', n4(f2.active * 14) + 'px');
    set('--bazaar-brightness', n4(1 - f2.active * 0.255 - f3.active * 0.06));
    set('--bazaar-saturation', n4(1 + f3.active * 0.18));
    set('--shade-z', f2.active > 0.02 ? '2' : '0');
    set('--shade-top-alpha', n4(blurActive * 0.465)); set('--shade-mid-alpha', n4(blurActive * 0.42)); set('--shade-bottom-alpha', n4(blurActive * 0.51));
    set('--title-y', n4(introExit * -210) + 'px'); set('--title-scale', n4(1 - introExit * 0.08)); set('--title-opacity', n4(1 - introExit));
    set('--bridge-x', n4(mouseX * 18) + 'px'); set('--bridge-y', n4(mouseY * 8 + heroY) + 'px');
    set('--bridge-scale', n4(1.02 + heroScale)); set('--bridge-opacity', n4(1 - swap)); set('--split-opacity', n4(swap * (1 - f2.exit)));
    set('--split-left-x', 'calc(-50% + ' + n4(-splitDrift * 46) + 'vw + ' + n4(mouseX * 22) + 'px)');
    set('--split-left-y', n4(mouseY * 10 + heroY - splitDrift * 180) + 'px');
    set('--split-left-scale', n4(1.02 + heroScale + f2.enter * 0.74));
    set('--split-right-x', 'calc(-50% + ' + n4(splitDrift * 46) + 'vw + ' + n4(mouseX * 22) + 'px)');
    set('--split-right-y', n4(mouseY * 10 + heroY - splitDrift * 180) + 'px');
    set('--split-right-scale', n4(1.02 + heroScale + f2.enter * 0.74));
    // The close-up also returns as a soft backdrop behind the brand cards.
    set('--frame2-opacity', n4(f2.active * (1 - f3.enter) + 0.5 * smoothstep(2700, 3200, s)));
    set('--frame2-x', 'calc(-61.3% + ' + n4(mouseX * 10) + 'px)');
    set('--frame2-y', 'calc(-49.6% + ' + n4(mouseY * 8 - f2.exit * 150) + 'px)');
    set('--frame2-scale', n4(1.06 + f2.enter * 0.08 + f2.exit * 0.08));
    set('--intro-copy-y', n4(introExit * 90) + 'px'); set('--intro-copy-opacity', n4(1 - introExit));
    var p2 = f2.active * (1 - f2.exit), p3 = f3.active * (1 - f3.exit);
    set('--panel2-opacity', n4(p2)); set('--panel2-y', 'calc(-50% + ' + n4(-f2.exit * 86 + (1 - f2.enter) * 58) + 'px)');
    set('--panel3-opacity', n4(p3)); set('--panel3-y', 'calc(-50% + ' + n4(-f3.exit * 86 + (1 - f3.enter) * 58) + 'px)');
    set('--sights-controls-opacity', n4(sCtl));
    controls.classList.toggle('is-ready', sCtl > 0.98);
    set('--sights-visibility', sEnter > 0.01 ? 'visible' : 'hidden');
    set('--sights-enter-x', n4((1 - sEnter) * 420) + 'vw');
    set('--sights-x', n4((gutter - (W / 2 - 0.53 * W * backScale)) / backScale) + 'px');
    set('--sights-scale', n4(1 / backScale));
    set('--sights-top', n4(parentTop) + 'px'); set('--sights-screen-top', n4(screenTop) + 'px');
    set('--sights-gutter', gutter + 'px');
    // Hidden copy must not be reachable by keyboard or pointer.
    if (intro) intro.style.visibility = introExit > 0.99 ? 'hidden' : 'visible';
    if (panelA) panelA.style.visibility = p2 > 0.02 ? 'visible' : 'hidden';
    if (panelB) panelB.style.visibility = p3 > 0.02 ? 'visible' : 'hidden';

    if (Math.abs(smooth - target) > 0.08 || Math.abs(mouseX - tMouseX) > 0.001 || Math.abs(mouseY - tMouseY) > 0.001) tick();
  }

  function enable() {
    if (on) return;
    on = true;
    root.classList.add('is-stage');
    ac = new AbortController();
    var sig = ac.signal;
    measure();
    sightSetup(sig);
    ready = false;
    window.addEventListener('scroll', tick, { passive: true, signal: sig });
    window.addEventListener('resize', function () { measure(); sightUpdate(); tick(); }, { signal: sig });
    window.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch') return;
      tMouseX = e.clientX / window.innerWidth - 0.5;
      tMouseY = e.clientY / window.innerHeight - 0.5;
      tick();
    }, { passive: true, signal: sig });
    prev.addEventListener('click', function () { sightMove(-1); }, { signal: sig });
    next.addEventListener('click', function () { sightMove(1); }, { signal: sig });
    tick();
  }
  function disable() {
    if (!on) return;
    on = false;
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    if (ac) { ac.abort(); ac = null; }
    root.classList.remove('is-stage');
    strack.classList.remove('is-jumping');
    strack.replaceChildren.apply(strack, originals);
    cards = [];
    names.forEach(function (n) { root.style.removeProperty(n); });
    names = [];
    root.style.removeProperty('--hero-top');
    [intro, panelA, panelB].forEach(function (el) { if (el) el.style.visibility = ''; });
    controls.classList.remove('is-ready');
  }
  function sync() { if (mq.matches) enable(); else disable(); }

  mq.addEventListener('change', sync);
  sync();
  if (signal) signal.addEventListener('abort', disable);
  return function cleanup() { mq.removeEventListener('change', sync); disable(); };
});
/* @end hero */

/* @section model */
(function (root, { signal } = {}) {
  var gsap = window.gsap;
  if (!gsap || !window.ScrollTrigger) return function cleanup() {};
  gsap.registerPlugin(window.ScrollTrigger);
  var mm = gsap.matchMedia();
  mm.add('(prefers-reduced-motion: no-preference)', function () {
    var head = root.querySelectorAll('.model-head > *');
    var cells = root.querySelectorAll('.cell');
    gsap.from(head, {
      autoAlpha: 0, y: 24, duration: 0.8, stagger: 0.08, ease: 'power3.out',
      scrollTrigger: { trigger: root, start: 'top 80%', once: true }
    });
    gsap.fromTo(cells,
      { clipPath: 'inset(12% 12% 12% 12% round 24px)', autoAlpha: 0 },
      {
        clipPath: 'inset(0% 0% 0% 0% round 24px)', autoAlpha: 1, duration: 0.9, ease: 'power4.out',
        stagger: { each: 0.08, grid: 'auto', from: 'start' }, clearProps: 'clipPath',
        scrollTrigger: { trigger: root.querySelector('.bento'), start: 'top 80%', once: true }
      });
  });
  return function cleanup() { mm.revert(); };
});
/* @end model */

/* @section angka */
(function (root, { signal } = {}) {
  var gsap = window.gsap;
  if (!gsap || !window.ScrollTrigger) return function cleanup() {};
  gsap.registerPlugin(window.ScrollTrigger);
  var mm = gsap.matchMedia();
  mm.add('(prefers-reduced-motion: no-preference)', function () {
    var nums = root.querySelectorAll('.angka-num');
    var labels = root.querySelectorAll('.angka-label');
    var originals = [];
    var tl = gsap.timeline({ scrollTrigger: { trigger: root.querySelector('.angka-grid'), start: 'top 80%', once: true } });
    tl.from(root.querySelector('.angka-title'), { autoAlpha: 0, y: 24, duration: 0.8, ease: 'power3.out' }, 0);
    nums.forEach(function (el, i) {
      var text = el.textContent;
      originals.push(text);
      var m = text.match(/^(\D*)(\d+)(.*)$/);
      if (!m || m[2] === '0') return;
      var counter = { v: 0 };
      var end = parseInt(m[2], 10);
      el.textContent = m[1] + '0' + m[3];
      tl.to(counter, {
        v: end, duration: 1.6, ease: 'power3.out', snap: { v: 1 },
        onUpdate: function () { el.textContent = m[1] + counter.v + m[3]; },
        onComplete: function () { el.textContent = text; }
      }, 0.15 + i * 0.08);
    });
    tl.from(labels, { autoAlpha: 0, y: 12, duration: 0.6, stagger: 0.08, ease: 'power3.out' }, 0.9);
    return function () { nums.forEach(function (el, i) { if (originals[i] != null) el.textContent = originals[i]; }); };
  });
  return function cleanup() { mm.revert(); };
});
/* @end angka */

/* @section hemat */
(function (root, { signal } = {}) {
  var form = root.querySelector('.hemat-form');
  if (!form) return function cleanup() {};
  var fmt = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 });
  function num(name) {
    var el = form.elements[name];
    var v = el ? parseFloat(el.value) : 0;
    return isFinite(v) && v > 0 ? v : 0;
  }
  function rp(v) { return (v < 0 ? '-Rp' : 'Rp') + fmt.format(Math.round(Math.abs(v))); }
  function out(key, v) {
    var el = root.querySelector('[data-out="' + key + '"]');
    if (el) el.textContent = rp(v);
  }
  function update() {
    var kmBulan = num('km') * Math.min(num('hari'), 31);
    var kml = num('kml'), kmk = num('kmk');
    var bensin = kml ? (kmBulan / kml) * num('bbm') : 0;
    var listrik = kmk ? (kmBulan / kmk) * num('pln') : 0;
    var hemat = bensin - listrik;
    out('bensin', bensin);
    out('listrik', listrik);
    out('hemat', hemat);
    out('tahun', hemat * 12);
  }
  form.addEventListener('input', update, { signal: signal });
  form.addEventListener('submit', function (e) { e.preventDefault(); }, { signal: signal });
  update();
  var mm = null;
  var gsap = window.gsap;
  if (gsap && window.ScrollTrigger) {
    gsap.registerPlugin(window.ScrollTrigger);
    mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', function () {
      var tl = gsap.timeline({ scrollTrigger: { trigger: root, start: 'top 75%', once: true } });
      tl.from(root.querySelectorAll('.hemat-intro > h2, .hemat-intro > p'), { autoAlpha: 0, y: 24, duration: 0.8, stagger: 0.08, ease: 'power3.out' }, 0)
        .from(root.querySelectorAll('.hemat-field'), { autoAlpha: 0, y: 16, duration: 0.6, stagger: 0.05, ease: 'power3.out' }, 0.2)
        .from(root.querySelector('.hemat-result'), { autoAlpha: 0, y: 32, scale: 0.96, duration: 0.9, ease: 'expo.out' }, 0.3)
        .from(root.querySelector('.hemat-big'), { autoAlpha: 0, y: 16, duration: 0.7, ease: 'power3.out' }, 0.6);
    });
  }
  return function cleanup() { if (mm) mm.revert(); };
});
/* @end hemat */

/* @section harga */
(function (root, { signal } = {}) {
  var gsap = window.gsap;
  if (!gsap || !window.ScrollTrigger) return function cleanup() {};
  gsap.registerPlugin(window.ScrollTrigger);
  var mm = gsap.matchMedia();
  mm.add('(prefers-reduced-motion: no-preference)', function () {
    gsap.from(root.querySelectorAll('.harga-head > *'), {
      autoAlpha: 0, y: 24, duration: 0.8, stagger: 0.08, ease: 'power3.out',
      scrollTrigger: { trigger: root, start: 'top 80%', once: true }
    });
    var tl = gsap.timeline({ scrollTrigger: { trigger: root.querySelector('.harga-list'), start: 'top 80%', once: true } });
    tl.from(root.querySelectorAll('.harga-row'), { autoAlpha: 0, x: -24, duration: 0.6, stagger: 0.06, ease: 'power3.out' }, 0)
      .fromTo(root.querySelector('.harga-row-pick'), { scale: 0.98 }, { scale: 1, duration: 0.8, ease: 'expo.out' }, 0.3);
  });
  return function cleanup() { mm.revert(); };
});
/* @end harga */

/* @section pernyataan */
(function (root, { signal } = {}) {
  var gsap = window.gsap;
  if (!gsap || !window.ScrollTrigger || !window.SplitText) return function cleanup() {};
  gsap.registerPlugin(window.ScrollTrigger, window.SplitText);
  var mm = gsap.matchMedia();
  mm.add('(prefers-reduced-motion: no-preference)', function () {
    var text = root.querySelector('.stm-text');
    if (!text) return;
    var split = window.SplitText.create(text, { type: 'words' });
    gsap.fromTo(split.words, { opacity: 0.15 }, {
      opacity: 1, duration: 0.7, ease: 'power3.out', stagger: 0.08,
      scrollTrigger: { trigger: text, start: 'top 80%', once: true }
    });
    return function () { split.revert(); };
  });
  return function cleanup() { mm.revert(); };
});
/* @end pernyataan */

/* @section cara */
(function (root, { signal } = {}) {
  var gsap = window.gsap;
  if (!gsap || !window.ScrollTrigger) return function cleanup() {};
  gsap.registerPlugin(window.ScrollTrigger);
  var mm = gsap.matchMedia();
  mm.add('(prefers-reduced-motion: no-preference)', function () {
    gsap.from(root.querySelector('.cara-title'), {
      autoAlpha: 0, y: 24, duration: 0.8, ease: 'power3.out',
      scrollTrigger: { trigger: root, start: 'top 80%', once: true }
    });
    var tl = gsap.timeline({ scrollTrigger: { trigger: root.querySelector('.cara-list'), start: 'top 80%', once: true } });
    tl.fromTo(root.querySelectorAll('.cara-num'),
      { clipPath: 'inset(100% 0% 0% 0%)', yPercent: 40 },
      { clipPath: 'inset(0% 0% 0% 0%)', yPercent: 0, duration: 0.9, stagger: 0.12, ease: 'expo.out', clearProps: 'clipPath' }, 0)
      .from(root.querySelectorAll('.cara-step-title, .cara-step p'), { autoAlpha: 0, y: 12, duration: 0.6, stagger: 0.06, ease: 'power3.out' }, 0.25)
      .from(root.querySelector('.cara-wrap > .vr-btn'), { autoAlpha: 0, y: 16, duration: 0.6, ease: 'power3.out' }, 0.7);
  });
  return function cleanup() { mm.revert(); };
});
/* @end cara */

/* @section jaminan */
(function (root, { signal } = {}) {
  var gsap = window.gsap;
  if (!gsap || !window.ScrollTrigger) return function cleanup() {};
  gsap.registerPlugin(window.ScrollTrigger);
  var mm = gsap.matchMedia();
  mm.add('(prefers-reduced-motion: no-preference)', function () {
    gsap.from(root.querySelector('.jam-title'), {
      autoAlpha: 0, y: 24, duration: 0.8, ease: 'power3.out',
      scrollTrigger: { trigger: root, start: 'top 80%', once: true }
    });
    var tl = gsap.timeline({ scrollTrigger: { trigger: root.querySelector('.jam-grid'), start: 'top 80%', once: true } });
    tl.from(root.querySelector('.jam-a'), { autoAlpha: 0, scale: 0.96, duration: 1, ease: 'expo.out' }, 0)
      .from(root.querySelectorAll('.jam-cell:not(.jam-a)'), { autoAlpha: 0, y: 32, duration: 0.8, stagger: 0.08, ease: 'power3.out' }, 0.15)
      .from(root.querySelector('.jam-icon'), { rotation: -30, autoAlpha: 0, duration: 0.8, ease: 'power3.out' }, 0.4)
      .from(root.querySelectorAll('.jam-pay li'), { autoAlpha: 0, y: 8, duration: 0.5, stagger: 0.05, ease: 'power3.out' }, 0.6);
  });
  return function cleanup() { mm.revert(); };
});
/* @end jaminan */

/* @section faq */
(function (root, { signal } = {}) {
  var gsap = window.gsap;
  if (!gsap || !window.ScrollTrigger) return function cleanup() {};
  gsap.registerPlugin(window.ScrollTrigger);
  var mm = gsap.matchMedia();
  mm.add('(prefers-reduced-motion: no-preference)', function () {
    var tl = gsap.timeline({ scrollTrigger: { trigger: root, start: 'top 80%', once: true } });
    tl.from(root.querySelectorAll('.faq-side > *'), { autoAlpha: 0, y: 20, duration: 0.7, stagger: 0.08, ease: 'power3.out' }, 0)
      .from(root.querySelectorAll('.faq-item'), { autoAlpha: 0, y: 16, duration: 0.6, stagger: 0.06, ease: 'power3.out' }, 0.15);
    root.querySelectorAll('.faq-item').forEach(function (item) {
      item.addEventListener('toggle', function () {
        if (!item.open) return;
        var a = item.querySelector('.faq-a');
        if (a) gsap.fromTo(a, { autoAlpha: 0, y: -6 }, { autoAlpha: 1, y: 0, duration: 0.35, ease: 'power3.out' });
      }, { signal: signal });
    });
  });
  return function cleanup() { mm.revert(); };
});
/* @end faq */

/* @section ajakan */
(function (root, { signal } = {}) {
  var gsap = window.gsap;
  if (!gsap || !window.ScrollTrigger) return function cleanup() {};
  gsap.registerPlugin(window.ScrollTrigger);
  if (window.SplitText) gsap.registerPlugin(window.SplitText);
  var mm = gsap.matchMedia();
  mm.add('(prefers-reduced-motion: no-preference)', function () {
    var title = root.querySelector('.cta-title');
    var split = null;
    var tl = gsap.timeline({ scrollTrigger: { trigger: root, start: 'top 75%', once: true } });
    if (window.SplitText && title) {
      split = window.SplitText.create(title, { type: 'lines', mask: 'lines' });
      (split.masks || []).forEach(function (m) { m.style.paddingBottom = '0.15em'; m.style.marginBottom = '-0.15em'; });
      tl.from(split.lines, { yPercent: 115, duration: 1.1, stagger: 0.1, ease: 'expo.out', onComplete: function () { split.revert(); } }, 0);
    } else if (title) {
      tl.from(title, { autoAlpha: 0, y: 24, duration: 1, ease: 'expo.out' }, 0);
    }
    tl.from(root.querySelector('.cta-label'), { autoAlpha: 0, y: 12, duration: 0.6, ease: 'power3.out' }, 0)
      .from(root.querySelectorAll('.cta-copy, .cta-actions'), { autoAlpha: 0, y: 16, duration: 0.7, stagger: 0.08, ease: 'power3.out' }, 0.4);
    return function () { if (split) split.revert(); };
  });
  mm.add('(prefers-reduced-motion: no-preference) and (min-width: 768px)', function () {
    var card = root.querySelector('.cta-card');
    var bg = root.querySelector('.cta-bg');
    var st = { trigger: root, start: 'top bottom', end: 'top 15%', scrub: 0.8 };
    gsap.fromTo(card, { clipPath: 'inset(0% 4% 0% 4% round 32px)' }, { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none', scrollTrigger: st });
    if (bg) gsap.fromTo(bg, { scale: 1.15 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: root, start: 'top bottom', end: 'top 15%', scrub: 0.8 } });
  });
  return function cleanup() { mm.revert(); };
});
/* @end ajakan */

/* @section lokasi */
(function (root, { signal } = {}) {
  var gsap = window.gsap;
  if (!gsap || !window.ScrollTrigger) return function cleanup() {};
  gsap.registerPlugin(window.ScrollTrigger);
  var mm = gsap.matchMedia();
  mm.add('(prefers-reduced-motion: no-preference)', function () {
    var tl = gsap.timeline({ scrollTrigger: { trigger: root, start: 'top 80%', once: true } });
    tl.from(root.querySelectorAll('.lok-title, .lok-addr'), { autoAlpha: 0, y: 24, duration: 0.8, stagger: 0.08, ease: 'power3.out' }, 0)
      .from(root.querySelector('.lok-map'), { autoAlpha: 0, y: 24, duration: 0.8, ease: 'power3.out' }, 0.15)
      .from(root.querySelectorAll('.lok-hours tr'), { autoAlpha: 0, x: 16, duration: 0.5, stagger: 0.07, ease: 'power3.out' }, 0.2)
      .from(root.querySelectorAll('.lok-actions .vr-btn, .lok-side > p'), { autoAlpha: 0, y: 12, duration: 0.6, stagger: 0.07, ease: 'power3.out' }, 0.45)
      .to(root.querySelector('.lok-actions .vr-btn'), { scale: 1.04, duration: 0.3, ease: 'power2.out', yoyo: true, repeat: 1 }, 1.2);
  });
  return function cleanup() { mm.revert(); };
});
/* @end lokasi */

/* @section galeri */
(function (root, { signal } = {}) {
  var chips = Array.prototype.slice.call(root.querySelectorAll('.gal-chip'));
  var items = Array.prototype.slice.call(root.querySelectorAll('.gal-item'));
  var empty = root.querySelector('.gal-empty');
  var dlg = root.querySelector('.gal-lightbox');
  var lbImg = root.querySelector('.gal-lb-img');
  var lbCap = root.querySelector('.gal-lb-cap');
  var gsap = window.gsap;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var current = 0;
  var lastTrigger = null;

  function visible() { return items.filter(function (it) { return !it.hidden; }); }

  function applyFilter(f) {
    chips.forEach(function (c) { c.setAttribute('aria-pressed', c.getAttribute('data-filter') === f ? 'true' : 'false'); });
    items.forEach(function (it) { it.hidden = !(f === 'semua' || it.getAttribute('data-brand') === f); });
    var shown = visible();
    if (empty) empty.hidden = shown.length > 0;
    if (gsap && !reduce.matches && shown.length) {
      gsap.fromTo(shown, { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.5, stagger: 0.04, ease: 'power3.out', overwrite: true });
    }
  }

  function captionOf(it) {
    var p = it.querySelector('.gal-cap p');
    return p ? p.textContent.replace(/\s+/g, ' ').trim() : '';
  }

  function show(index) {
    var list = visible();
    if (!list.length || !lbImg) return;
    current = (index + list.length) % list.length;
    var img = list[current].querySelector('.gal-img');
    lbImg.src = img.getAttribute('src');
    lbImg.alt = img.getAttribute('alt') || '';
    if (lbCap) lbCap.textContent = captionOf(list[current]);
    if (gsap && !reduce.matches) gsap.fromTo(lbImg, { autoAlpha: 0, scale: 0.97 }, { autoAlpha: 1, scale: 1, duration: 0.35, ease: 'power3.out', overwrite: true });
  }

  chips.forEach(function (c) {
    c.addEventListener('click', function () { applyFilter(c.getAttribute('data-filter')); }, { signal: signal });
  });

  root.querySelectorAll('.gal-open').forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (!dlg || typeof dlg.showModal !== 'function') return;
      lastTrigger = btn;
      show(visible().indexOf(btn.closest('.gal-item')));
      dlg.showModal();
    }, { signal: signal });
  });

  if (dlg) {
    dlg.addEventListener('click', function (e) {
      var b = e.target.closest('[data-lb]');
      if (b) {
        var a = b.getAttribute('data-lb');
        if (a === 'prev') show(current - 1);
        else if (a === 'next') show(current + 1);
        else dlg.close();
        return;
      }
      if (e.target === dlg) {
        var r = dlg.getBoundingClientRect();
        var inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
        if (!inside) dlg.close();
      }
    }, { signal: signal });
    dlg.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); show(current - 1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); show(current + 1); }
    }, { signal: signal });
    dlg.addEventListener('close', function () { if (lastTrigger) lastTrigger.focus(); }, { signal: signal });
  }

  var mm = null;
  if (gsap && window.ScrollTrigger) {
    gsap.registerPlugin(window.ScrollTrigger);
    mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', function () {
      var tl = gsap.timeline({ scrollTrigger: { trigger: root, start: 'top 80%', once: true } });
      tl.from(root.querySelectorAll('.gal-head > *'), { autoAlpha: 0, y: 24, duration: 0.8, stagger: 0.08, ease: 'power3.out' }, 0)
        .from(root.querySelectorAll('.gal-chip'), { autoAlpha: 0, x: -16, duration: 0.5, stagger: 0.05, ease: 'power3.out' }, 0.2);
      gsap.from(root.querySelectorAll('.gal-item'), {
        autoAlpha: 0, y: 32, scale: 0.97, duration: 0.8, ease: 'expo.out',
        stagger: { each: 0.06, from: 'start' },
        scrollTrigger: { trigger: root.querySelector('.gal-grid'), start: 'top 85%', once: true }
      });
    });
  }

  return function cleanup() {
    if (mm) mm.revert();
    if (dlg && dlg.open) dlg.close();
  };
});
/* @end galeri */
