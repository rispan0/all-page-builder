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

/* @section atrium */
(function (root, { signal } = {}) {
  var stage = root.querySelector('.stage');
  var hdr = root.querySelector('.hdr');
  var btn = root.querySelector('.menu-btn');
  var MODES = ['desk', 'mob', 'mob-l', 'tab', 'tab-l', 'tab-p'];
  var EXTRAS = ['tall', 'ex1', 'ex2', 'ex3'];
  var mode = 'mob';
  var timers = [];
  var anims = [];
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var on = function (el, type, fn) { el.addEventListener(type, fn, { signal: signal }); };
  var all = function (sel) { return Array.prototype.slice.call(root.querySelectorAll(sel)); };

  // page head: title and safe-area viewport
  var oldTitle = document.title;
  document.title = 'ATRIUM MTL — An archive of light cast in stone';
  var meta = document.querySelector('meta[name="viewport"]');
  var oldViewport = meta && meta.getAttribute('content');
  if (meta) meta.setAttribute('content', 'width=device-width, initial-scale=1, viewport-fit=cover');
  var oldOverflow = document.body.style.overflow;

  // one duplicate of each column so the -50% loop is seamless
  all('[data-clone]').forEach(function (n) { n.remove(); });
  all('.col').forEach(function (col) {
    Array.prototype.slice.call(col.children).forEach(function (cell) {
      var copy = cell.cloneNode(true);
      copy.setAttribute('data-clone', '');
      col.appendChild(copy);
    });
  });

  function closeMenu(refocus) {
    if (!hdr.hasAttribute('data-open')) return;
    hdr.removeAttribute('data-open');
    btn.setAttribute('aria-expanded', 'false');
    if (refocus) btn.focus();
  }

  function fit() {
    var next = getComputedStyle(root).getPropertyValue('--mode').trim().replace(/["']/g, '');
    if (MODES.indexOf(next) < 0) next = 'mob';
    if (next !== mode) closeMenu(false);
    mode = next;
    MODES.concat(EXTRAS).forEach(function (c) { stage.classList.remove(c); });
    stage.classList.add(mode);
    if (mode.indexOf('tab') === 0) stage.classList.add('tab');
    if (mode.indexOf('mob') === 0) stage.classList.add('mob');
    if (mode === 'desk') {
      var vw = root.clientWidth, vh = root.clientHeight;
      var s = vw / vh > 1280 / 800 ? vh / 800 : vw / 1280;
      stage.style.setProperty('--s', s);
      stage.style.setProperty('--W', vw / s);
      stage.style.setProperty('--H', vh / s);
      if (vh / s > 845) stage.classList.add('tall');
      var extra = Math.max(0, Math.min(3, Math.floor((vw / s - 1294) / 218.33)));
      if (extra) stage.classList.add('ex' + extra);
    } else {
      ['--s', '--W', '--H'].forEach(function (p) { stage.style.removeProperty(p); });
    }
    // lock page scroll on phones only while this screen is the whole page
    var alone = root.parentElement && root.parentElement.querySelectorAll(':scope > section').length === 1;
    document.body.style.overflow = alone && stage.classList.contains('mob') ? 'hidden' : oldOverflow;
  }
  fit();
  on(window, 'resize', fit);
  on(window, 'orientationchange', fit);

  // menu (mobile and tablet)
  on(btn, 'click', function (e) {
    if (mode === 'desk') return;
    if (hdr.hasAttribute('data-open')) return closeMenu(false);
    hdr.setAttribute('data-open', '');
    btn.setAttribute('aria-expanded', 'true');
    if (e.detail === 0) {
      var first = root.querySelector('.nav a');
      if (first) first.focus();
    }
  });
  on(document, 'keydown', function (e) { if (e.key === 'Escape') closeMenu(true); });
  on(document, 'click', function (e) { if (!hdr.contains(e.target)) closeMenu(false); });
  on(hdr, 'click', function (e) { if (e.target.closest('a')) closeMenu(false); });

  // load entrance
  var done = false;
  function finish() {
    if (done) return;
    done = true;
    stage.classList.remove('intro');
    root.querySelector('h1').classList.remove('masking');
    anims.forEach(function (a) { a.cancel(); });
    anims = [];
    all('.col').forEach(function (c) { c.style.animationPlayState = ''; });
    stage.setAttribute('data-entrance', 'done');
  }

  if (!reduce && typeof stage.animate === 'function') {
    var EXPO = 'cubic-bezier(0.16,1,0.3,1)', QUART = 'cubic-bezier(0.25,1,0.5,1)', QUINT = 'cubic-bezier(0.22,1,0.36,1)';
    var run = function (el, frames, duration, delay, easing) {
      anims.push(el.animate(frames, { duration: duration, delay: delay, easing: easing || 'linear', fill: 'both' }));
    };
    var drop = function (px) { return [{ opacity: 0, transform: 'translateY(' + px + 'px)' }, { opacity: 1, transform: 'translateY(0)' }]; };
    var fade = [{ opacity: 0 }, { opacity: 1 }];
    stage.classList.add('intro');
    root.querySelector('h1').classList.add('masking');
    run(hdr, [{ transform: 'translateY(calc(-100% - 48px))' }, { transform: 'translateY(0)' }], 950, 0, EXPO);
    all('.util > *').forEach(function (el, i) { run(el, fade, 500, 320 + i * 60, QUART); });
    run(root.querySelector('.logo'), drop(-10), 700, 360, QUINT);
    all('.nav > *, .menu-btn').forEach(function (el, i) { run(el, drop(-8), 600, 420 + i * 60, QUINT); });
    run(root.querySelector('.main .cta'), drop(-10), 700, 660, QUINT);
    all('.ln').forEach(function (el, i) { run(el, [{ transform: 'translateY(110%)' }, { transform: 'translateY(0)' }], 1000, 300 + i * 85, EXPO); });
    run(root.querySelector('.hero p'), drop(14), 800, 760, QUINT);
    all('.acts > *').forEach(function (el, i) { run(el, drop(12), 700, 900 + i * 80, QUINT); });

    // columns glide in and arrive at cruise speed exactly when the CSS loop starts
    var HANDOFF = 2100, CRUISE = 3.42, EXTRA = 8;
    all('.col').filter(function (c) { return getComputedStyle(c).display !== 'none'; }).forEach(function (col) {
      col.style.animationPlayState = 'paused';
      col.getAnimations().forEach(function (a) { a.currentTime = 0; });
      var up = col.matches('.c2, .x1, .x3');
      var frames = [];
      for (var i = 0; i <= 60; i++) {
        var p = i / 60;
        var travel = CRUISE * (HANDOFF / 1000) * (1 - p) + EXTRA * Math.pow(1 - p, 5);
        frames.push({ transform: 'translate3d(0,' + (up ? -50 - travel : travel) + '%,0)' });
      }
      run(col, frames, HANDOFF, 0);
      run(col, fade, 900, 100, QUART);
    });
    timers.push(setTimeout(finish, HANDOFF));
    timers.push(setTimeout(finish, 4000));
  } else {
    stage.setAttribute('data-entrance', 'done');
  }

  return function cleanup() {
    timers.forEach(clearTimeout);
    finish();
    closeMenu(false);
    all('[data-clone]').forEach(function (n) { n.remove(); });
    MODES.concat(EXTRAS).forEach(function (c) { stage.classList.remove(c); });
    stage.removeAttribute('style');
    stage.removeAttribute('data-entrance');
    document.body.style.overflow = oldOverflow;
    document.title = oldTitle;
    if (meta && oldViewport) meta.setAttribute('content', oldViewport);
  };
})
/* @end atrium */
