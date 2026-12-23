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
  var doc = document, html = doc.documentElement, body = doc.body;
  var secs = ['hero', 'concept', 'exploded', 'preorder'].map(function (k) { return doc.querySelector('[data-section-key="' + k + '"]'); });
  if (secs.some(function (s) { return !s; })) return;
  var RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var CROPS = {
    q0: { x: 76, y: 4, w: 872, h: 849, nw: 2048, cx: .501, cw: .0298 },
    q1: { x: 1100, y: 4, w: 872, h: 849, nw: 2048, cx: .501, cw: .0298 },
    q2: { x: 76, y: 1028, w: 872, h: 849, nw: 2048, cx: .501, cw: .0298 },
    q3: { x: 1100, y: 1028, w: 872, h: 849, nw: 2048, cx: .501, cw: .0298 },
    b: { x: 230, y: 0, w: 1515, h: 1294, nw: 2048, cx: .528, cw: .0284 },
    c: { x: 72, y: 0, w: 1212, h: 1956, nw: 1360, cx: .5, cw: .0305 }
  };
  var DUR = 1600, timers = [], raf = 0, tickRaf = 0, dead = false;
  var W, H, X, Y, S, port, pos = 0, idx = 0, inputOn = false, lastStep = -1e9, pending = 0, pendingT = 0, introT0 = 0;
  var giants = secs.map(function (s) { return s.querySelector('.giant'); });
  var heroLamps = Array.prototype.slice.call(secs[0].querySelectorAll('.lamp'));

  function later(fn, ms) { var t = setTimeout(function () { if (!dead) fn(); }, ms); timers.push(t); return t; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function ease(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function all(sel) { var r = []; secs.forEach(function (s) { r.push.apply(r, s.querySelectorAll(sel)); }); return r; }

  /* ---------- giant words ---------- */
  function buildGiant(el, left, baseline, width) {
    var word = el.dataset.word, st = el.style;
    var prev = el._state || (el === giants[0] ? 'in' : 'down');
    el.innerHTML = '';
    var ghost = doc.createElement('span');
    ghost.className = 'ghost'; ghost.textContent = word;
    el.appendChild(ghost);
    st.fontSize = '100px'; st.left = '0px';
    var w0 = ghost.offsetWidth || 1;
    var fs = 100 * width * X / w0;
    st.fontSize = fs + 'px';
    st.left = left * X + 'px';
    st.top = baseline * Y - fs * 1.05 + 'px';
    var ww = ghost.offsetWidth;
    st.height = fs * 1.16 + 'px'; st.width = ww + 'px';
    el._w = ww; el._fs = fs;
    var sw = Math.max(6, 26 * S), n = Math.ceil(ww / sw) + 1;
    var s0 = word.length * 7 + word.charCodeAt(0), strips = [];
    for (var i = 0; i < n; i++) {
      s0 = (s0 * 9301 + 49297) % 233280;
      var strip = doc.createElement('div');
      strip.className = 'strip'; strip.setAttribute('aria-hidden', 'true');
      strip.style.left = i * sw + 'px'; strip.style.width = sw + .6 + 'px';
      var sp = doc.createElement('span');
      sp.textContent = word; sp.style.left = -i * sw + 'px';
      strip.appendChild(sp); el.appendChild(strip);
      strips.push({ sp: sp, r: s0 / 233280 });
    }
    el._strips = strips;
    el._state = prev;
    setWordState(el, prev);
  }
  function setWordState(el, state) {
    el._state = state;
    var v = state === 'in' ? 'none' : state === 'up' ? 'translateY(-105%)' : 'translateY(105%)';
    (el._strips || []).forEach(function (o) { o.sp.getAnimations().forEach(function (a) { a.cancel(); }); o.sp.style.transform = v; });
  }
  function wordMove(el, kind, dir, base) {
    if (!el) return;
    if (RM) { setWordState(el, kind === 'leave' ? (dir > 0 ? 'up' : 'down') : 'in'); return; }
    var out = kind === 'leave' ? (dir > 0 ? 'translateY(-105%)' : 'translateY(105%)') : (dir > 0 ? 'translateY(105%)' : 'translateY(-105%)');
    el._state = kind === 'leave' ? (dir > 0 ? 'up' : 'down') : 'in';
    el._strips.forEach(function (o) {
      o.sp.getAnimations().forEach(function (a) { a.cancel(); });
      var leave = kind === 'leave';
      o.sp.style.transform = leave ? out : 'none';
      o.sp.animate(leave ? [{ transform: 'none' }, { transform: out }] : [{ transform: out }, { transform: 'none' }],
        { duration: 330, delay: base + o.r * 260, easing: leave ? 'cubic-bezier(.6,0,.8,.4)' : 'cubic-bezier(.22,.8,.3,1)', fill: 'backwards' });
    });
  }

  /* ---------- layout ---------- */
  function place(el) {
    var spec = (port && el.dataset.pp) || el.dataset.pl;
    if (!spec) return;
    var a = spec.split(',').map(Number), k = el.dataset.k, st = el.style;
    if (k === 'lamp') {
      var c = CROPS[el.dataset.crop], w = a[2] * S, kk = w / c.w, h = c.h * kk, left = a[0] * X - w / 2, top = a[1] * Y - h;
      st.width = w + 'px'; st.height = h + 'px'; st.left = left + 'px'; st.top = top + 'px';
      st.backgroundSize = c.nw * kk + 'px auto';
      st.backgroundPosition = -c.x * kk + 'px ' + -c.y * kk + 'px';
      st.filter = a[3] ? 'blur(' + a[3] * S + 'px)' : 'none';
      st.setProperty('--cx', c.cx);
      st.setProperty('--cwpx', Math.max(1.5, c.cw * w) + 'px');
      st.setProperty('--ft', 3000 - top + 58 * Y + 'px');
    } else if (k === 'text') {
      st.left = a[0] * X + 'px'; st.top = a[1] * Y + 'px'; st.width = a[2] * X + 'px';
      st.fontSize = Math.max(11, a[3] * S) + 'px'; st.lineHeight = Math.max(14, a[4] * S) + 'px';
      st.setProperty('--gap', 30 * S + 'px');
      st.setProperty('--d', Math.max(3, 4 * S) + 'px');
    } else if (k === 'btn') {
      st.left = a[0] * X + 'px'; st.top = a[1] * Y + 'px';
      st.width = Math.max(120, a[2] * S) + 'px'; st.height = Math.max(40, a[3] * S) + 'px';
      st.fontSize = Math.max(14, a[4] * S) + 'px'; st.paddingInline = Math.max(14, 18 * S) + 'px';
      st.setProperty('--ai', Math.max(13, 16 * S) + 'px');
    } else if (k === 'pt') {
      st.left = a[0] * X + 'px'; st.top = a[1] * Y + 'px';
      st.fontSize = Math.max(+el.dataset.min || 11, a[2] * S) + 'px';
    } else if (k === 'logo') {
      st.left = a[0] * X + 'px'; st.top = a[1] * Y + 'px'; st.width = a[2] * S + 'px';
    } else if (k === 'soc') {
      st.left = a[0] * X + 'px'; st.top = a[1] * Y + 'px';
      st.gap = (26 - 20) * S + 'px'; st.setProperty('--si', Math.max(16, a[2] * S) + 'px');
    } else if (k === 'giant') {
      buildGiant(el, a[0], a[1], a[2]);
    } else if (k === 'art') {
      var aw = a[2] * S, ah = aw * 300 / 306;
      st.width = aw + 'px'; st.height = ah + 'px'; st.left = a[0] * X - aw / 2 + 'px';
      var atop = a[1] * Y - ah * 282 / 300; st.top = atop + 'px';
      st.setProperty('--lw', 6 * aw / 306 + 'px'); st.setProperty('--ft', 3000 - atop + 58 * Y + 'px');
      var svg = el.querySelector('svg'); if (svg) svg.setAttribute('stroke-width', 1.6 * 306 / aw);
    }
  }
  function layout() {
    W = innerWidth; H = innerHeight;
    port = W / H < 1.05 || W < 820;
    X = W / (port ? 390 : 1440); Y = H / (port ? 844 : 810); S = Math.min(X, Y);
    html.classList.toggle('port', port);
    secs.forEach(function (s) { s.style.height = H + 'px'; });
    all('[data-pl]').forEach(place);
    render();
  }
  function render() {
    secs.forEach(function (s, i) { s.style.transform = 'translate3d(0,' + (i - pos) * H + 'px,0)'; });
    var p0 = clamp(pos, 0, 1);
    heroLamps.forEach(function (l) { l.style.translate = '0 ' + (-0.82 * p0 * H) + 'px'; });
  }

  /* ---------- stepping ---------- */
  function enter(i, dir) {
    if (i === 1 && dir > 0 && !RM && giants[1]) {
      giants[1].animate([{ transform: 'translateY(' + .1 * H + 'px)' }, { transform: 'none' }], { duration: 2400, delay: 900, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'backwards' });
    }
    if (i === 2 && !RM) {
      secs[2].querySelectorAll('.bullet').forEach(function (b, n) {
        b.animate([{ opacity: 0, transform: 'translateY(' + 14 * S + 'px)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: 1000 + n * 100, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'backwards' });
      });
    }
    var tick = secs[3].querySelector('.tick');
    if (i === 3 && tick) {
      cancelAnimationFrame(tickRaf);
      if (RM) { tick.textContent = '249'; return; }
      tick.textContent = '268';
      later(function () {
        var t0 = performance.now();
        (function f(now) {
          var t = clamp((now - t0) / 800, 0, 1), e = 1 - Math.pow(1 - t, 3);
          tick.textContent = Math.round(268 + (249 - 268) * e);
          if (t < 1) tickRaf = requestAnimationFrame(f);
        })(t0);
      }, 300);
    }
  }
  function go(dir) {
    var to = idx + dir;
    if (to < 0 || to > 3) return;
    var from = pos, old = idx;
    idx = to;
    cancelAnimationFrame(raf);
    wordMove(giants[old], 'leave', dir, 400);
    wordMove(giants[to], 'arrive', dir, 1100);
    enter(to, dir);
    if (RM) { pos = to; render(); return; }
    var t0 = performance.now();
    (function f(now) {
      var t = clamp((now - t0) / DUR, 0, 1);
      pos = from + (to - from) * ease(t); render();
      if (t < 1) raf = requestAnimationFrame(f);
    })(t0);
  }
  function step(dir) {
    if (!inputOn) return;
    var now = performance.now(), wait = RM ? 0 : DUR + 50 - (now - lastStep);
    if (wait > 0) {
      pending = dir;
      if (!pendingT) pendingT = later(function () { pendingT = 0; var d = pending; pending = 0; if (d) { lastStep = performance.now(); go(d); } }, wait);
      return;
    }
    lastStep = now; go(dir);
  }

  /* ---------- input ---------- */
  var hist = [], armed = true, lastEvt = 0;
  window.addEventListener('wheel', function (e) {
    e.preventDefault();
    var d = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
    if (e.deltaMode === 1) d *= 33; else if (e.deltaMode === 2) d *= innerHeight;
    var a = Math.abs(d), now = performance.now(), gap = now - lastEvt; lastEvt = now;
    if (a < 1) return;
    if (gap > 180) { hist = []; armed = true; }
    var prev = hist.slice(-4), avg = prev.length ? prev.reduce(function (s, v) { return s + v; }, 0) / prev.length : 0;
    hist.push(a); if (hist.length > 8) hist.shift();
    if (prev.length && a < prev[prev.length - 1] * .97) armed = true;
    var impulse = armed && (!prev.length || a > avg * 1.35 + 2); if (impulse) armed = false;
    var sustained = prev.length >= 2 && a >= avg * .98 && a >= 8 && now - lastStep >= 1650;
    if (impulse || sustained) step(d > 0 ? 1 : -1);
  }, { passive: false, signal: signal });
  window.addEventListener('keydown', function (e) {
    var dir = 0;
    if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === ' ') dir = 1;
    else if (e.key === 'ArrowUp' || e.key === 'PageUp') dir = -1;
    if (!dir) return;
    e.preventDefault(); step(dir);
  }, { signal: signal });
  var ty = 0, tdone = false;
  window.addEventListener('touchstart', function (e) { ty = e.touches[0].clientY; tdone = false; }, { passive: true, signal: signal });
  window.addEventListener('touchmove', function (e) {
    e.preventDefault();
    if (tdone) return;
    var dy = ty - e.touches[0].clientY;
    if (Math.abs(dy) > 40) { tdone = true; step(dy > 0 ? 1 : -1); }
  }, { passive: false, signal: signal });
  all('a[href="#"]').forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault(); }, { signal: signal }); });
  var rt = 0;
  window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { if (!dead) layout(); }, 80); timers.push(rt); }, { signal: signal });

  /* ---------- load intro ---------- */
  function fade(els, delay) {
    els.forEach(function (e) { e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: delay, easing: 'linear', fill: 'backwards' }); });
  }
  function intro() {
    html.classList.add('ready');
    var g = giants[0];
    if (RM) { inputOn = true; return; }
    var k = .345, left = parseFloat(g.style.left), cx = W / 2 - (left + g._w * k / 2);
    var start = 'translate(' + cx + 'px,0) scale(' + k + ')';
    g.style.transformOrigin = '0 ' + g._fs * 1.05 + 'px';
    g.style.transform = start;
    g._strips.forEach(function (o) {
      o.sp.getAnimations().forEach(function (a) { a.cancel(); });
      o.sp.style.transform = 'none';
      o.sp.animate([{ transform: 'translateY(105%)' }, { transform: 'none' }], { duration: 330, delay: 200 + o.r * 260, easing: 'cubic-bezier(.22,.8,.3,1)', fill: 'backwards' });
    });
    later(function () {
      g.animate([{ transform: start }, { transform: 'none' }], { duration: 1600, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'backwards' });
      g.style.transform = 'none';
    }, 1600);
    var h = secs[0];
    fade(Array.prototype.slice.call(h.querySelectorAll('.logo,.nav,.soc,.btn')), 1600);
    ['L1', 'L2', 'L4', 'L3'].forEach(function (id, n) {
      var l = h.querySelector('#' + id), r = l.getBoundingClientRect();
      l.animate([{ transform: 'translateY(' + -(r.bottom + 40) + 'px)' }, { transform: 'none' }], { duration: 850, delay: 2000 + n * 200, easing: 'cubic-bezier(.33,1,.68,1)', fill: 'backwards' });
    });
    Array.prototype.forEach.call(h.querySelectorAll('.price,.copy'), function (e) {
      e.animate([{ opacity: 0, transform: 'translateY(' + 10 * S + 'px)' }, { opacity: 1, transform: 'none' }], { duration: 400, delay: 2200, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'backwards' });
    });
    later(function () { inputOn = true; }, 3300);
  }

  html.classList.add('pbi');
  var oldHtmlOv = html.style.overflow, oldBodyOv = body.style.overflow;
  html.style.overflow = 'hidden'; body.style.overflow = 'hidden';
  var fonts = doc.fonts ? Promise.all([doc.fonts.load('800 100px "Inter Tight"'), doc.fonts.load('400 16px Inter'), doc.fonts.load('700 16px Inter')]).catch(function () {}) : Promise.resolve();
  Promise.race([fonts, new Promise(function (r) { later(r, 3000); })]).then(function () {
    if (dead) return;
    layout();
    html.classList.add('pb-laid');
    intro();
  });
  later(function () { html.classList.add('ready'); inputOn = true; }, 6000);

  return function cleanup() {
    dead = true;
    timers.forEach(clearTimeout);
    cancelAnimationFrame(raf); cancelAnimationFrame(tickRaf);
    doc.getAnimations().forEach(function (a) { a.cancel(); });
    html.style.overflow = oldHtmlOv; body.style.overflow = oldBodyOv;
    html.classList.remove('pbi', 'ready', 'pb-laid', 'port');
    secs.forEach(function (s) { s.style.transform = ''; });
  };
})
/* @end hero */

/* @section concept */
/* @end concept */

/* @section exploded */
/* @end exploded */

/* @section preorder */
/* @end preorder */
