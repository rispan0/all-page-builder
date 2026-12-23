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

/* @section scrub */
(function (root, { signal } = {}) {
  // Scroll-scrubbed video. The video is 1920x1080, 10.04s, 241 frames, all-intra:
  // every frame is a keyframe, so a seek lands on an exact frame instantly.
  var VIDEO_URL = "https://d2ol7oe51mr4n9.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/45567745-d826-44a2-a5ce-7ef670944e60.mp4";

  var clip = root.querySelector(".sc-video");
  var boot = root.querySelector(".sc-boot");
  var bootBar = root.querySelector(".sc-bar i");
  var bootPct = root.querySelector(".sc-boot p");
  var meter = root.querySelector(".sc-meter");
  var panels = [].slice.call(root.querySelectorAll("[data-panel]"));
  if (!clip) return function () {};

  root.classList.add("sc-js");
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // [fadeInStart, fadeInEnd, fadeOutStart, fadeOutEnd] in 0..1 section progress.
  // The gaps between one panel's fadeOutEnd and the next one's fadeInStart are
  // deliberate dead zones (video only), so two panels are never readable at once.
  var CUES = [
    [0.00, 0.00, 0.15, 0.23],
    [0.35, 0.43, 0.57, 0.65],
    [0.77, 0.85, 1.10, 1.20]
  ];
  var DRIFT = reduce ? 0 : 22; // px of counter-scroll travel per panel

  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function smooth(t) { return t * t * (3 - 2 * t); }
  function ramp(p, a, b) {
    if (b <= a) return p >= b ? 1 : 0;
    return smooth(clamp((p - a) / (b - a), 0, 1));
  }

  var progress = 0, seekTo = 0, seekAt = 0, duration = 0, ready = false;
  var started = false, attached = false, raf = 0, bail = 0, startTimer = 0;
  var blobUrl = "", controller = null;

  function readScroll() {
    var max = root.offsetHeight - window.innerHeight;
    progress = max > 0 ? clamp(-root.getBoundingClientRect().top / max, 0, 1) : 0;
    if (duration) seekTo = progress * duration;
  }

  function paint() {
    meter.style.transform = "scaleX(" + progress + ")";
    panels.forEach(function (el, i) {
      var c = CUES[i];
      var enter = ramp(progress, c[0], c[1]);
      var leave = ramp(progress, c[2], c[3]);
      var o = enter * (1 - leave);
      var y = (1 - enter) * DRIFT - leave * DRIFT;
      el.style.opacity = o;
      el.style.transform = "translate3d(0," + y + "px,0)";
      el.style.pointerEvents = o > 0.6 ? "auto" : "none";
    });
  }

  function frame() {
    if (ready && duration) {
      var gap = seekTo - seekAt;
      if (Math.abs(gap) > 0.0008) {
        seekAt += gap * 0.115; // easing factor: turns a jumpy scrub into a smooth one
        if (clip.readyState >= 2 && !clip.seeking) {
          try { clip.currentTime = Math.min(seekAt, Math.max(duration - 0.01, 0)); } catch (e) {}
        }
      }
    }
    paint();
    raf = requestAnimationFrame(frame);
  }

  function setProgress(f) {
    bootBar.style.transform = "scaleX(" + f + ")";
    bootPct.textContent = "LOADING " + Math.round(f * 100) + "%";
  }

  function start() {
    if (started) return;
    started = true;
    ready = true;
    boot.classList.add("done");
    readScroll();
    seekAt = seekTo;
  }

  function onMeta() {
    duration = clip.duration || 0;
    clip.pause();
    readScroll();
    seekAt = seekTo;
    try { clip.currentTime = seekAt; } catch (e) {}
  }

  function attach(src) {
    if (attached) return;
    attached = true;
    // Bind listeners BEFORE setting src.
    clip.addEventListener("loadedmetadata", onMeta, { signal: signal });
    clip.addEventListener("loadeddata", start, { signal: signal });
    clip.addEventListener("canplaythrough", start, { signal: signal });
    clip.addEventListener("error", start, { signal: signal });
    if (clip.getAttribute("src") !== src) {
      clip.src = src;
      clip.load();
    } else {
      // Same URL already loading from the markup: events may have fired already.
      if (clip.readyState >= 1) onMeta();
      if (clip.readyState >= 2) start();
    }
    // A stalled decode must never strand the page behind the preloader.
    startTimer = setTimeout(start, 12000);
  }

  // Fetch the mp4 fully as a Blob: seeking inside a buffered blob is near
  // instant, while range requests over the network feel like a slideshow.
  function preload() {
    controller = window.AbortController ? new AbortController() : null;
    bail = setTimeout(function () {
      if (!attached) {
        if (controller) controller.abort();
        setProgress(1);
        attach(VIDEO_URL);
      }
    }, 15000);

    fetch(VIDEO_URL, controller ? { signal: controller.signal } : {})
      .then(function (res) {
        if (!res.ok || !res.body) throw new Error("fetch failed");
        var total = +res.headers.get("content-length") || 0;
        var reader = res.body.getReader();
        var chunks = [], got = 0;
        return new Promise(function (resolve, reject) {
          (function pump() {
            reader.read().then(function (r) {
              if (r.done) { resolve(new Blob(chunks, { type: "video/mp4" })); return; }
              chunks.push(r.value);
              got += r.value.length;
              setProgress(total ? got / total : Math.min(got / 11e6, 0.95));
              pump();
            }).catch(reject);
          })();
        });
      })
      .then(function (blob) {
        clearTimeout(bail);
        setProgress(1);
        blobUrl = URL.createObjectURL(blob);
        attach(blobUrl);
      })
      .catch(function () {
        // CORS failure, abort or offline: stream the URL directly.
        clearTimeout(bail);
        setProgress(1);
        attach(VIDEO_URL);
      });
  }

  // iOS will not paint a frame from a video that has never been played:
  // nudge it once on the first interaction and pause immediately.
  function unlock() {
    var p = clip.play();
    if (p && p.then) p.then(function () { clip.pause(); }).catch(function () {});
    else clip.pause();
  }
  ["touchstart", "pointerdown", "wheel", "keydown"].forEach(function (ev) {
    window.addEventListener(ev, unlock, { once: true, passive: true, signal: signal });
  });

  window.addEventListener("scroll", readScroll, { passive: true, signal: signal });
  window.addEventListener("resize", readScroll, { signal: signal });

  readScroll();
  paint();
  preload();
  raf = requestAnimationFrame(frame);

  return function cleanup() {
    cancelAnimationFrame(raf);
    clearTimeout(bail);
    clearTimeout(startTimer);
    if (controller) controller.abort();
    if (blobUrl) URL.revokeObjectURL(blobUrl);
    root.classList.remove("sc-js");
  };
});
/* @end scrub */

/* @section biji */
(function (root, { signal } = {}) {
  var g = window.gsap, ST = window.ScrollTrigger;
  if (!g || !ST) return function () {};
  g.registerPlugin(ST);
  var mm = g.matchMedia();
  mm.add("(prefers-reduced-motion: no-preference)", function () {
    g.from(root.querySelectorAll("h2, h2 + p"), { y: 28, opacity: 0, duration: 0.9, stagger: 0.1, ease: "power3.out",
      scrollTrigger: { trigger: root, start: "top 80%", once: true } });
    g.from(root.querySelectorAll(".bj-card"), { x: 80, opacity: 0, duration: 1, stagger: 0.1, ease: "power4.out",
      scrollTrigger: { trigger: root.querySelector(".bj-rail"), start: "top 85%", once: true } });
  });
  return function () { mm.revert(); };
});
/* @end biji */

/* @section pernyataan */
(function (root, { signal } = {}) {
  var g = window.gsap, ST = window.ScrollTrigger, S = window.SplitText;
  if (!g || !ST || !S) return function () {};
  g.registerPlugin(ST, S);
  var mm = g.matchMedia();
  mm.add("(prefers-reduced-motion: no-preference)", function () {
    var el = root.querySelector("p.mt-8");
    var split = new S(el, { type: "words" });
    g.fromTo(split.words, { opacity: 0.15 }, { opacity: 1, stagger: 0.12, ease: "none",
      scrollTrigger: { trigger: root, start: "top 70%", end: "bottom 65%", scrub: 0.8 } });
    return function () { split.revert(); };
  });
  return function () { mm.revert(); };
});
/* @end pernyataan */

/* @section seduh */
(function (root, { signal } = {}) {
  var g = window.gsap, ST = window.ScrollTrigger;
  if (!g || !ST) return function () {};
  g.registerPlugin(ST);
  var mm = g.matchMedia();
  mm.add("(prefers-reduced-motion: no-preference)", function () {
    var tl = g.timeline({ scrollTrigger: { trigger: root.querySelector(".sd-list"), start: "top 80%", once: true } });
    tl.from(root.querySelectorAll(".sd-num"), { yPercent: 40, opacity: 0, duration: 0.9, stagger: 0.12, ease: "power4.out" })
      .from(root.querySelectorAll(".sd-step h3, .sd-step p"), { y: 16, opacity: 0, duration: 0.7, stagger: 0.05, ease: "power3.out" }, "-=0.7")
      .from(root.querySelectorAll(".sd-step"), { borderTopColor: "transparent", duration: 0.6, stagger: 0.12, ease: "power2.out" }, 0);
  });
  return function () { mm.revert(); };
});
/* @end seduh */

/* @section angka */
(function (root, { signal } = {}) {
  var g = window.gsap, ST = window.ScrollTrigger;
  if (!g || !ST) return function () {};
  g.registerPlugin(ST);
  var mm = g.matchMedia();
  mm.add("(prefers-reduced-motion: no-preference)", function () {
    var nums = [].slice.call(root.querySelectorAll(".ag-num"));
    var originals = nums.map(function (n) { return n.textContent; });
    nums.forEach(function (n, i) {
      var m = /^(\d+)(.*)$/.exec(originals[i]);
      if (!m || originals[i].indexOf(".") !== -1) return; // "04.00" is a clock time, it slides in instead
      var target = parseInt(m[1], 10), suffix = m[2], o = { v: 0 };
      g.to(o, { v: target, duration: 1.6, ease: "power2.out", snap: { v: 1 },
        onUpdate: function () { n.textContent = Math.round(o.v) + suffix; },
        scrollTrigger: { trigger: root, start: "top 80%", once: true } });
      n.textContent = "0" + suffix;
    });
    g.from(root.querySelectorAll(".ag-cell"), { y: 24, opacity: 0, duration: 0.8, stagger: 0.1, ease: "power3.out",
      scrollTrigger: { trigger: root, start: "top 80%", once: true } });
    return function () { nums.forEach(function (n, i) { n.textContent = originals[i]; }); };
  });
  return function () { mm.revert(); };
});
/* @end angka */

/* @section menu */
(function (root, { signal } = {}) {
  var g = window.gsap, ST = window.ScrollTrigger;
  if (!g || !ST) return function () {};
  g.registerPlugin(ST);
  var mm = g.matchMedia();
  mm.add("(prefers-reduced-motion: no-preference)", function () {
    g.from(root.querySelectorAll(".mn-row"), { x: -24, opacity: 0, duration: 0.6, stagger: 0.06, ease: "power3.out",
      scrollTrigger: { trigger: root.querySelector(".mn-list"), start: "top 80%", once: true } });
    g.from(root.querySelector(".mn-row--pick"), { clipPath: "inset(0 100% 0 0 round 16px)", duration: 1, delay: 0.5, ease: "power3.inOut",
      scrollTrigger: { trigger: root.querySelector(".mn-list"), start: "top 80%", once: true } });
  });
  return function () { mm.revert(); };
});
/* @end menu */

/* @section kirim */
/* @end kirim */

/* @section paket */
(function (root, { signal } = {}) {
  var g = window.gsap, ST = window.ScrollTrigger;
  if (!g || !ST) return function () {};
  g.registerPlugin(ST);
  var mm = g.matchMedia();
  mm.add("(prefers-reduced-motion: no-preference)", function () {
    g.from(root.querySelectorAll(".pk-cell"), { clipPath: "inset(12% 12% 12% 12% round 24px)", opacity: 0, duration: 1, ease: "power3.out",
      stagger: { each: 0.08, from: "start" },
      scrollTrigger: { trigger: root.querySelector(".pk-grid"), start: "top 80%", once: true } });
  });
  return function () { mm.revert(); };
});
/* @end paket */

/* @section cerita */
(function (root, { signal } = {}) {
  var g = window.gsap, ST = window.ScrollTrigger, S = window.SplitText;
  if (!g || !ST) return function () {};
  g.registerPlugin(ST);
  if (S) g.registerPlugin(S);
  var mm = g.matchMedia();
  mm.add("(prefers-reduced-motion: no-preference)", function () {
    var photo = root.querySelector(".ct-photo");
    g.from(photo, { clipPath: "inset(100% 0 0 0)", duration: 1.3, ease: "power4.inOut",
      scrollTrigger: { trigger: photo, start: "top 80%", once: true } });
    g.from(photo.querySelector("img"), { scale: 1.12, duration: 1.6, ease: "power3.out",
      scrollTrigger: { trigger: photo, start: "top 80%", once: true } });
    var split;
    var q = root.querySelector("blockquote");
    if (S && q) {
      split = new S(q, { type: "lines", mask: "lines" });
      split.masks.forEach(function (m) { m.style.paddingBottom = "0.15em"; m.style.marginBottom = "-0.15em"; });
      g.from(split.lines, { yPercent: 100, duration: 1, stagger: 0.1, ease: "expo.out",
        scrollTrigger: { trigger: q, start: "top 85%", once: true } });
    }
    g.from(root.querySelectorAll(".ct-text p"), { y: 20, opacity: 0, duration: 0.8, stagger: 0.1, ease: "power3.out",
      scrollTrigger: { trigger: q, start: "top 80%", once: true } });
    return function () { if (split) split.revert(); };
  });
  return function () { mm.revert(); };
});
/* @end cerita */

/* @section pesan */
(function (root, { signal } = {}) {
  var g = window.gsap, ST = window.ScrollTrigger;
  if (!g || !ST) return function () {};
  g.registerPlugin(ST);
  var mm = g.matchMedia();
  mm.add("(prefers-reduced-motion: no-preference)", function () {
    // Each step brightens as it reaches the middle of the screen.
    [].slice.call(root.querySelectorAll(".ps-item")).forEach(function (item) {
      g.fromTo(item, { opacity: 0.3 }, { opacity: 1, ease: "none",
        scrollTrigger: { trigger: item, start: "top 80%", end: "top 50%", scrub: true } });
    });
  });
  return function () { mm.revert(); };
});
/* @end pesan */

/* @section beda */
(function (root, { signal } = {}) {
  var g = window.gsap, ST = window.ScrollTrigger;
  if (!g || !ST) return function () {};
  g.registerPlugin(ST);
  var mm = g.matchMedia();
  mm.add("(prefers-reduced-motion: no-preference)", function () {
    g.from(root.querySelectorAll(".bd-row"), { y: 20, opacity: 0, duration: 0.7, stagger: 0.1, ease: "power3.out",
      scrollTrigger: { trigger: root.querySelector(".bd-table"), start: "top 80%", once: true } });
  });
  return function () { mm.revert(); };
});
/* @end beda */

/* @section faq */
(function (root, { signal } = {}) {
  var g = window.gsap, ST = window.ScrollTrigger;
  if (!g || !ST) return function () {};
  g.registerPlugin(ST);
  var mm = g.matchMedia();
  mm.add("(prefers-reduced-motion: no-preference)", function () {
    g.from(root.querySelectorAll(".fq-item"), { y: 24, opacity: 0, duration: 0.7, stagger: 0.08, ease: "power3.out",
      scrollTrigger: { trigger: root.querySelector(".fq-list"), start: "top 80%", once: true } });
  });
  return function () { mm.revert(); };
});
/* @end faq */

/* @section lokasi */
(function (root, { signal } = {}) {
  var g = window.gsap, ST = window.ScrollTrigger;
  if (!g || !ST) return function () {};
  g.registerPlugin(ST);
  var mm = g.matchMedia();
  mm.add("(prefers-reduced-motion: no-preference)", function () {
    var grid = root.querySelector(".lk-grid");
    g.from(root.querySelectorAll(".lk-card"), { y: 32, opacity: 0, duration: 0.8, stagger: 0.1, ease: "power3.out",
      scrollTrigger: { trigger: grid, start: "top 80%", once: true } });
    // A soft pulse on the WhatsApp button, once.
    g.fromTo(root.querySelector(".lk-btn--dark"), { scale: 1 }, { scale: 1.04, duration: 0.35, yoyo: true, repeat: 1, ease: "power2.inOut", delay: 1,
      scrollTrigger: { trigger: grid, start: "top 70%", once: true } });
  });
  return function () { mm.revert(); };
});
/* @end lokasi */

/* @section penutup */
(function (root, { signal } = {}) {
  var g = window.gsap, ST = window.ScrollTrigger, S = window.SplitText;
  if (!g || !ST) return function () {};
  g.registerPlugin(ST);
  if (S) g.registerPlugin(S);
  var mm = g.matchMedia();
  mm.add("(prefers-reduced-motion: no-preference)", function () {
    g.fromTo(root, { scale: 0.94, borderRadius: 32 }, { scale: 1, borderRadius: 0, ease: "none",
      scrollTrigger: { trigger: root, start: "top bottom", end: "top 30%", scrub: true } });
    var split;
    var h = root.querySelector("h2");
    if (S && h) {
      split = new S(h, { type: "lines", mask: "lines" });
      split.masks.forEach(function (m) { m.style.paddingBottom = "0.15em"; m.style.marginBottom = "-0.15em"; });
      g.from(split.lines, { yPercent: 100, duration: 1.1, stagger: 0.1, ease: "expo.out",
        scrollTrigger: { trigger: h, start: "top 85%", once: true } });
    }
    g.from(root.querySelectorAll(".pn-btn, .pn-btn + p"), { y: 16, opacity: 0, duration: 0.7, stagger: 0.1, ease: "power3.out",
      scrollTrigger: { trigger: h, start: "top 70%", once: true } });
    return function () { if (split) split.revert(); };
  });
  return function () { mm.revert(); };
});
/* @end penutup */
