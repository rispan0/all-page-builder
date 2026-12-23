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
  var stage = root.querySelector('.hero-stage');
  var video = root.querySelector('.hero-video');
  var scenes = Array.prototype.slice.call(root.querySelectorAll('.scene'));
  var rm = window.matchMedia('(prefers-reduced-motion: reduce)');
  var conn = navigator.connection || {};
  var raf = 0, timer = 0, entrance = 0, io = null;
  var ready = false, isStatic = false, onScreen = false;
  var duration = 0, cur = 0, last = 0, sceneKey = -2;

  function setScenes(on) {
    scenes.forEach(function (s, i) {
      var v = !!on[i];
      s.classList.toggle('is-on', v);
      if (v) s.removeAttribute('inert'); else s.setAttribute('inert', '');
    });
  }

  function stopLoop() { if (raf) cancelAnimationFrame(raf); raf = 0; }

  function makeStatic() {
    if (isStatic) return;
    isStatic = true;
    stopLoop();
    clearTimeout(timer);
    cancelAnimationFrame(entrance);
    root.classList.add('is-static');
    stage.setAttribute('data-shade', 'bottom');
    setScenes([true, false, false]);
  }

  function progress() {
    var total = root.offsetHeight - window.innerHeight;
    if (total <= 0) return 0;
    var p = -root.getBoundingClientRect().top / total;
    return p < 0 ? 0 : p > 1 ? 1 : p;
  }

  // scene 1: 0-0.25, scene 2: 0.35-0.65, scene 3: 0.75-1; gaps between them are empty so each scene fades out before the next begins
  function updateScenes(p) {
    var key = p < 0.25 ? 0 : (p >= 0.35 && p < 0.65) ? 1 : p >= 0.75 ? 2 : -1;
    var shade = p < 0.3 ? 'bottom' : p < 0.7 ? 'mid' : 'top';
    if (stage.getAttribute('data-shade') !== shade) stage.setAttribute('data-shade', shade);
    if (key === sceneKey) return;
    sceneKey = key;
    setScenes([key === 0, key === 1, key === 2]);
  }

  function tick(now) {
    raf = requestAnimationFrame(tick);
    var dt = Math.min(0.1, (now - last) / 1000 || 0.016);
    last = now;
    var p = progress();
    updateScenes(p);
    if (!ready) return;
    var target = p * Math.max(0, duration - 0.05);
    cur += (target - cur) * (1 - Math.exp(-dt * 9));
    if (Math.abs(target - cur) < 0.004) cur = target;
    if (!video.seeking && Math.abs(video.currentTime - cur) > 0.01) video.currentTime = cur;
  }

  function startLoop() {
    if (raf || isStatic) return;
    last = performance.now();
    raf = requestAnimationFrame(tick);
  }

  function init() {
    if (!video || rm.matches || conn.saveData) { makeStatic(); return; }
    rm.addEventListener('change', function () { if (rm.matches) makeStatic(); }, { signal: signal });
    video.addEventListener('error', makeStatic, { signal: signal });
    try { video.pause(); } catch (e) {}

    var onMeta = function () {
      duration = video.duration;
      if (!isFinite(duration) || duration <= 0) { makeStatic(); return; }
      ready = true;
      clearTimeout(timer);
    };
    if (video.readyState >= 1) onMeta();
    else video.addEventListener('loadedmetadata', onMeta, { signal: signal, once: true });
    timer = setTimeout(function () { if (!ready) makeStatic(); }, 10000);

    io = new IntersectionObserver(function (entries) {
      onScreen = entries[0].isIntersecting;
      if (onScreen) startLoop(); else stopLoop();
    });
    io.observe(root);

    // entrance: scene 1 words animate in once the script is running
    setScenes([false, false, false]);
    entrance = requestAnimationFrame(function () {
      entrance = requestAnimationFrame(function () { sceneKey = -2; updateScenes(progress()); });
    });
  }

  init();

  // mobile menu: Escape closes it, Tab stays inside while it is open
  var header = document.getElementById('pb-layout-header');
  var menu = document.getElementById('mobile-menu');
  var toggle = header && header.querySelector('[data-action="toggle-mobile-menu"]');
  document.addEventListener('keydown', function (e) {
    if (!menu || !toggle || menu.classList.contains('hidden')) return;
    if (e.key === 'Escape') {
      menu.classList.add('hidden');
      toggle.setAttribute('aria-expanded', 'false');
      toggle.focus();
      return;
    }
    if (e.key !== 'Tab') return;
    var items = [toggle].concat(Array.prototype.slice.call(menu.querySelectorAll('a')));
    var first = items[0], lastEl = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); lastEl.focus(); }
    else if (!e.shiftKey && document.activeElement === lastEl) { e.preventDefault(); first.focus(); }
    else if (items.indexOf(document.activeElement) === -1) { e.preventDefault(); first.focus(); }
  }, { signal: signal });
  if (toggle) toggle.setAttribute('aria-expanded', 'false');
  if (toggle) toggle.addEventListener('click', function () {
    setTimeout(function () { toggle.setAttribute('aria-expanded', menu.classList.contains('hidden') ? 'false' : 'true'); }, 0);
  }, { signal: signal });

  return function cleanup() {
    stopLoop();
    clearTimeout(timer);
    cancelAnimationFrame(entrance);
    if (io) io.disconnect();
    if (video) { try { video.pause(); } catch (e) {} }
  };
});
/* @end hero */

/* @section pilihan */
/* @end pilihan */

/* @section kenapa */
/* @end kenapa */

/* @section suasana */
(function (root, { signal } = {}) {
  var chips = Array.prototype.slice.call(root.querySelectorAll('.chip'));
  var items = Array.prototype.slice.call(root.querySelectorAll('.mood-item'));
  var status = root.querySelector('[data-status]');
  var rm = window.matchMedia('(prefers-reduced-motion: reduce)');
  var timers = [];

  function apply(mood) {
    var animate = !rm.matches;
    var first = animate ? items.map(function (el) { return el.hidden ? null : el.getBoundingClientRect(); }) : [];
    var shown = 0;
    items.forEach(function (el) {
      var match = mood === 'semua' || el.getAttribute('data-mood') === mood;
      el.classList.remove('is-leaving');
      el.hidden = !match;
      if (match) shown++;
    });
    if (animate) {
      items.forEach(function (el, i) {
        if (el.hidden) return;
        var b = el.getBoundingClientRect();
        var a = first[i];
        if (!a) {
          el.style.transition = 'none'; el.style.opacity = '0'; el.style.transform = 'scale(.96)';
          void el.offsetWidth;
          el.style.transition = ''; el.style.opacity = ''; el.style.transform = '';
          return;
        }
        var dx = a.left - b.left, dy = a.top - b.top;
        if (!dx && !dy) return;
        el.style.transition = 'none';
        el.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
        void el.offsetWidth;
        el.style.transition = 'transform .45s cubic-bezier(.22,1,.36,1),opacity .25s ease';
        el.style.transform = '';
        timers.push(setTimeout(function () { el.style.transition = ''; }, 480));
      });
    }
    if (status) status.textContent = shown + ' judul ditampilkan';
  }

  chips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      chips.forEach(function (c) { c.setAttribute('aria-pressed', c === chip ? 'true' : 'false'); });
      apply(chip.getAttribute('data-mood'));
    }, { signal: signal });
  });

  return function cleanup() {
    timers.forEach(clearTimeout);
  };
});
/* @end suasana */

/* @section harga */
/* @end harga */

/* @section faq */
(function (root, { signal } = {}) {
  var items = Array.prototype.slice.call(root.querySelectorAll('.faq-item'));
  root.classList.add('js');
  items.forEach(function (item) {
    var btn = item.querySelector('.faq-q');
    var panel = item.querySelector('.faq-a');
    // collapsed panels are not reachable by keyboard or screen reader
    panel.setAttribute('inert', '');
    btn.addEventListener('click', function () {
      var open = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', open ? 'false' : 'true');
      item.classList.toggle('is-open', !open);
      if (open) panel.setAttribute('inert', ''); else panel.removeAttribute('inert');
    }, { signal: signal });
  });
  return function cleanup() {};
});
/* @end faq */

/* @section penutup */
/* @end penutup */
