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

/* @section tur */
(function (root, { signal } = {}) {
  var mv = root.querySelector('.at-model');
  var bar = root.querySelector('.at-progress span');
  var chapters = Array.prototype.slice.call(root.querySelectorAll('.at-ch'));
  if (!mv || !chapters.length) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var nums = function (s) { return s.split(',').map(Number); };
  var shots = chapters.map(function (el) {
    return {
      el: el,
      orbit: nums(el.dataset.orbit),
      target: nums(el.dataset.target),
      shift: nums(el.dataset.shift),
      mobileY: Number(el.dataset.mobileY || -0.22),
      dim: el.dataset.dim === undefined ? 1 : Number(el.dataset.dim)
    };
  });
  var frame = 0;

  function mix(a, b, t) { return a + (b - a) * t; }

  function update() {
    frame = 0;
    var mid = window.innerHeight / 2;
    var centers = shots.map(function (s) {
      var r = s.el.getBoundingClientRect();
      return r.top + r.height / 2;
    });
    var i = 0;
    while (i < shots.length - 2 && centers[i + 1] < mid) i++;
    var raw = Math.min(1, Math.max(0, (mid - centers[i]) / (centers[i + 1] - centers[i] || 1)));
    var t = Math.min(1, Math.max(0, (raw - 0.2) / 0.6));
    t = t * t * (3 - 2 * t);
    if (reduce.matches) t = raw < 0.5 ? 0 : 1;
    var a = shots[i], b = shots[i + 1];
    var mobile = window.innerWidth < 768;
    var o = a.orbit.map(function (v, k) { return mix(v, b.orbit[k], t); });
    var tg = a.target.map(function (v, k) { return mix(v, b.target[k], t); });
    var sx = mobile ? 0 : mix(a.shift[0], b.shift[0], t);
    var sy = mobile ? mix(a.mobileY, b.mobileY, t) : mix(a.shift[1], b.shift[1], t);
    var radius = o[2] * (mobile ? 1.25 : 1);
    mv.cameraOrbit = o[0] + 'deg ' + o[1] + 'deg ' + radius + 'm';
    mv.cameraTarget = tg[0] + 'm ' + tg[1] + 'm ' + tg[2] + 'm';
    mv.style.transform = 'translate3d(' + sx / 1.5 * 100 +'%,' + sy * 100 + '%,0)';
    mv.style.opacity = mix(a.dim, b.dim, t);
    if (reduce.matches && mv.jumpCameraToGoal) mv.jumpCameraToGoal();

    var box = root.getBoundingClientRect();
    var p = Math.min(1, Math.max(0, -box.top / (box.height - window.innerHeight || 1)));
    if (bar) bar.style.transform = 'scaleX(' + p + ')';
  }

  function queue() { if (!frame) frame = requestAnimationFrame(update); }

  window.addEventListener('scroll', queue, { passive: true, signal: signal });
  window.addEventListener('resize', queue, { signal: signal });
  mv.addEventListener('load', function () { update(); if (mv.jumpCameraToGoal) mv.jumpCameraToGoal(); }, { signal: signal });
  queue();

  var mm;
  if (window.gsap && window.ScrollTrigger && window.SplitText) {
    gsap.registerPlugin(ScrollTrigger, SplitText);
    mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', function () {
      var q = function (s) { return root.querySelectorAll(s); };
      var one = function (s) { return root.querySelector(s); };
      var splits = [];
      var number = one('.at-huge');
      var numberText = number ? number.textContent : '';

      function lines(el, vars) {
        var split = new SplitText(el, { type: 'lines', mask: 'lines' });
        splits.push(split);
        split.masks.forEach(function (m) { m.style.paddingBottom = '0.15em'; m.style.marginBottom = '-0.15em'; });
        return Object.assign({ targets: split.lines, yPercent: 110, duration: 1, stagger: 0.1, ease: 'expo.out', onComplete: function () { split.revert(); } }, vars);
      }
      function reveal(tl, el, pos) {
        var v = lines(el);
        var targets = v.targets;
        delete v.targets;
        tl.from(targets, v, pos);
      }
      function at(trigger) {
        return gsap.timeline({ scrollTrigger: { trigger: trigger, start: 'top 75%', once: true } });
      }

      var hero = gsap.timeline();
      reveal(hero, one('.at-hero h1'), 0.1);
      hero.from(one('.at-hero-top p'), { autoAlpha: 0, y: 16, duration: 0.8, ease: 'power3.out' }, 0.45)
        .from(one('.at-actions'), { autoAlpha: 0, y: 16, duration: 0.8, ease: 'power3.out' }, 0.65);

      // Every chapter has its own entrance. Opacity (never autoAlpha) keeps links reachable by keyboard.
      at(one('.at-facts')).from(q('.at-facts > div'), { opacity: 0, y: 70, duration: 0.9, stagger: 0.18, ease: 'power4.out' });

      function all(copy, s) { return copy.querySelectorAll(s); }
      var open = 'inset(0% 0% 0% 0%)';
      // Same order as the text blocks in the section.
      var entrances = [
        function design(tl, c) { // lines rise, the photo opens like a curtain
          reveal(tl, c.querySelector('h2'), 0);
          tl.from(all(c, 'p'), { opacity: 0, y: 20, duration: 0.8, ease: 'power3.out' }, 0.3)
            .fromTo(all(c, '.at-photo'), { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: open, duration: 1.1, ease: 'power4.out' }, 0.4);
        },
        function paint(tl, c) { // text slides from the right, paint dots pop and turn
          tl.from(all(c, 'h2, p'), { opacity: 0, x: 80, duration: 0.9, stagger: 0.12, ease: 'power4.out' })
            .from(all(c, '.at-swatches li'), { opacity: 0, scale: 0.6, rotation: -20, duration: 0.6, stagger: 0.14, ease: 'back.out(1.8)' }, 0.45);
        },
        function headlamp(tl, c) { // switches on from a soft glow
          tl.from(all(c, 'h2, p'), { opacity: 0, filter: 'blur(8px)', scale: 1.05, transformOrigin: 'left center', duration: 1.1, stagger: 0.2, ease: 'power2.out' });
        },
        function tailLight(tl, c) { // wipes in from the right
          tl.fromTo(all(c, 'h2, p'), { clipPath: 'inset(0% 0% 0% 100%)', x: 40 }, { clipPath: open, x: 0, duration: 1, stagger: 0.15, ease: 'power4.out' });
        },
        function cockpit(tl, c) { // comes into focus
          tl.from(all(c, 'h2, p'), { opacity: 0, scale: 0.86, transformOrigin: 'left center', duration: 0.9, stagger: 0.15, ease: 'expo.out' });
        },
        function seat(tl, c) { // written out from left to right
          tl.fromTo(all(c, 'h2, p'), { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.2, stagger: 0.25, ease: 'power2.inOut' });
        },
        function panniers(tl, c) { // packed in from above
          tl.from(all(c, 'h2, p:not(.at-big)'), { opacity: 0, y: -50, duration: 0.8, stagger: 0.14, ease: 'back.out(1.6)' })
            .from(all(c, '.at-big'), { opacity: 0, scale: 0.7, transformOrigin: 'left center', duration: 0.7, ease: 'back.out(2)' }, 0.45);
        },
        function engine(tl, c) { // the number counts while the words rise
          reveal(tl, c.querySelector('h2'), 0.2);
          tl.from(all(c, '.at-huge'), { opacity: 0, duration: 0.4 }, 0)
            .from(all(c, 'p:not(.at-huge)'), { opacity: 0, y: 30, duration: 0.8, ease: 'power3.out' }, 0.5);
        },
        function wheels(tl, c) { // rolls in
          tl.from(all(c, 'h2, p'), { opacity: 0, x: -110, rotation: -5, transformOrigin: 'left bottom', duration: 1, stagger: 0.14, ease: 'power3.out' });
        },
        function booking(tl, c) { // headline by line, then the button fills and details follow
          reveal(tl, c.querySelector('h2'), 0);
          tl.from(all(c, 'p'), { opacity: 0, y: 24, duration: 0.7, ease: 'power3.out' }, 0.25)
            .fromTo(all(c, '.at-btn'), { clipPath: 'inset(0% 100% 0% 0% round 16px)' }, { clipPath: 'inset(0% 0% 0% 0% round 16px)', duration: 0.8, ease: 'power4.out', clearProps: 'clipPath' }, 0.45)
            .from(all(c, '.at-meta li'), { opacity: 0, x: -20, duration: 0.5, stagger: 0.12, ease: 'power3.out' }, 0.7);
        }
      ];
      q('.at-copy').forEach(function (copy, i) {
        if (entrances[i]) entrances[i](at(copy.parentElement), copy);
      });

      if (number) {
        var count = { v: 0 };
        gsap.to(count, {
          v: Number(numberText) || 650, duration: 1.6, ease: 'power3.out',
          scrollTrigger: { trigger: number, start: 'top 80%', once: true },
          onUpdate: function () { number.textContent = Math.round(count.v); }
        });
      }

      var spec = at(one('#spek .at-wide'));
      reveal(spec, one('#spek h2'), 0);
      spec.from(q('.at-spec > div'), { opacity: 0, x: function (i) { return i % 2 ? 48 : -48; }, duration: 0.7, stagger: 0.07, ease: 'power3.out' }, 0.2);

      var routes = at(one('.at-routes'));
      routes.fromTo(q('.at-routes .at-photo'), { clipPath: 'inset(12% 12% 12% 12% round 20px)' }, { clipPath: 'inset(0% 0% 0% 0% round 20px)', duration: 1, stagger: 0.12, ease: 'expo.out' })
        .from(q('.at-routes h3, .at-routes p'), { autoAlpha: 0, y: 14, duration: 0.6, stagger: 0.05, ease: 'power3.out' }, 0.3);

      at(one('.at-faq'))
        .from(q('.at-faq h2'), { opacity: 0, x: -60, duration: 0.8, ease: 'power3.out' })
        .from(q('.at-faq details'), { opacity: 0, y: 36, duration: 0.6, stagger: 0.12, ease: 'power3.out' }, 0.2);

      // Content that follows the scroll both ways. Opacity (not autoAlpha) keeps links reachable by keyboard.
      // Only children move: the chapter boxes must stay put because the camera reads their position.
      var far = window.innerWidth < 768 ? 60 : 120;
      function scrubbed(trigger, start, end) {
        return { trigger: trigger, start: start, end: end, scrub: 0.6 };
      }
      q('.at-ch').forEach(function (ch) {
        if (ch.classList.contains('at-hero')) {
          gsap.to(ch, { opacity: 0, ease: 'none', scrollTrigger: scrubbed(ch, 'bottom 70%', 'bottom 25%') });
          gsap.to(one('.at-hero-top'), { y: -far, ease: 'none', scrollTrigger: scrubbed(ch, 'top top', 'bottom 25%') });
          return;
        }
        var box = ch.firstElementChild;
        // Leaving is shared and quiet; only the entrances differ.
        if (!ch.classList.contains('at-book')) {
          gsap.fromTo(box, { y: 0, opacity: 1 }, { y: -far, opacity: 0, ease: 'none', immediateRender: false, scrollTrigger: scrubbed(ch, 'bottom 55%', 'bottom 10%') });
        }
      });
      if (number) gsap.fromTo(number, { yPercent: 35 }, { yPercent: -15, ease: 'none', scrollTrigger: scrubbed(number.closest('.at-ch'), 'top bottom', 'bottom top') });
      q('.at-routes article').forEach(function (card, i) {
        gsap.fromTo(card, { y: 40 + i * 50 }, { y: 0, ease: 'none', scrollTrigger: scrubbed(one('.at-routes'), 'top bottom', 'top 30%') });
      });

      return function () {
        splits.forEach(function (s) { s.revert(); });
        if (number) number.textContent = numberText;
      };
    }, root);
  }

  return function () { if (frame) cancelAnimationFrame(frame); if (mm) mm.revert(); };
})
/* @end tur */
