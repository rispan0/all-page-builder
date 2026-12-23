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
/* @end hero */

/* @section strip */
/* @end strip */

/* @section pernyataan */
/* @end pernyataan */

/* @section langkah */
/* @end langkah */

/* @section fitur */
/* @end fitur */

/* @section angka */
/* @end angka */

/* @section katalog */
/* @end katalog */

/* @section cetak */
/* @end cetak */

/* @section banding */
/* @end banding */

/* @section untuk */
/* @end untuk */

/* @section harga */
/* @end harga */

/* @section baru */
/* @end baru */

/* @section faq */
/* @end faq */

/* @section penutup */
/* @end penutup */
