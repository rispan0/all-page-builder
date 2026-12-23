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

/* @section runway */
(function (root, { signal } = {}) {
  if (window.customElements && !customElements.get('runway-section')) {
    customElements.define('runway-section', class RunwaySection extends HTMLElement {});
  }
  var el = root.querySelector('runway-section');
  if (!el) return function () {};

  var ASSETS = 'https://reel-ref-try-the-look.vercel.app/assets/';
  var SHOP = 'https://nike-makknzjs.myshopify.com/products/';
  var SHOE = ['40', '41', '42', '43', '44', '45', '46'];
  var APPAREL = ['S', 'L', 'M', 'XL'];
  function seq(start, step, n) { var out = []; for (var i = 0; i < n; i++) out.push(start + step * i); return out; }
  function item(id, name, price, image, sizes, ids) {
    return { id: id, name: name, price: price, image: ASSETS + image + '.webp', url: SHOP + id,
      variants: ids.map(function (v, i) { return { id: v, a: true, o: [sizes[i]] }; }) };
  }
  var ITEMS = [
    item('tatum-5-orbit-copy', 'Air Jordan 12 Retro', 149, 'source-tatum-5-orbit-copy', SHOE, seq(57015167025457, 32768, 7)),
    item('tshirt', 'Tshirt', 199, 'source-tshirt', APPAREL, seq(56835911582001, 32768, 4)),
    item('sweatshirt', 'Sweatshirt', 199, 'source-sweatshirt', APPAREL, seq(56835806396721, 32768, 4)),
    item('tatum-5-orbit', 'Tatum 5 Orbit', 149, 'source-tatum-5-orbit', SHOE, seq(57015166730545, 32768, 7)),
    item('hoodie-black', 'Hoodie Black', 199, 'source-hoodie-black', APPAREL, seq(56836251681073, 32768, 4)),
    item('sweatshirt-plus', 'Sweatshirt Plus', 199, 'source-sweatshirt-plus', APPAREL, seq(56836143743281, 32768, 4)),
    item('hoodie', 'Hoodie', 199, 'source-hoodie', APPAREL, seq(56836002185521, 32768, 4)),
    item('air-jordan-12-retro-copy', 'Luka 5', 149, 'source-air-jordan-12-retro-copy', SHOE, seq(57015176364337, 32768, 7))
  ];
  var byProduct = {}, byVariant = {};
  ITEMS.forEach(function (it) {
    byProduct[it.id] = it;
    it.variants.forEach(function (v) { byVariant[v.id] = { item: it, variant: v }; });
  });

  function on(t, type, fn, opts) { t.addEventListener(type, fn, Object.assign({ signal: signal }, opts || {})); }
  function $(s, c) { return (c || el).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || el).querySelectorAll(s)); }
  function make(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function icon(cls, w, h, sw, d) {
    var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    var p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    [['class', cls], ['width', w], ['height', h], ['viewBox', '0 0 24 24'], ['fill', 'none'], ['stroke', 'currentColor'], ['stroke-width', sw], ['aria-hidden', 'true']]
      .forEach(function (a) { s.setAttribute(a[0], a[1]); });
    p.setAttribute('d', d); s.appendChild(p); return s;
  }

  var reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var mqPhone = matchMedia('(max-width: 749px)');
  var inEditor = typeof window.__pbSectionSource === 'string';
  var created = [], timers = {}, observers = [];

  var stage = $('[data-rw-stage]'), actors = $('[data-rw-actors]'), live = $('[data-rw-live]'), panel = $('.rw__panel');
  var lb = $('[data-rw-lb]'), lbStage = $('[data-rw-lb-stage]'), autoBtn = $('[data-rw-auto]'), piecesLabel = $('[data-rw-pieces]');
  var heroes = $$('[data-rw-hero]'), ticks = $$('[data-rw-tick]'), panels = $$('[data-rw-panel]'), cards = $$('.rw__item');
  var n = heroes.length, N = n * Math.ceil(8 / n);

  /* Bodies: originals plus clones */
  var originals = $$('[data-rw-model]');
  for (var c = n; c < N; c++) {
    var clone = originals[c % n].cloneNode(true);
    clone.setAttribute('data-rw-clone', '');
    $$('img', clone).forEach(function (i) { i.loading = 'lazy'; });
    actors.appendChild(clone); created.push(clone);
  }
  var bodies = $$('[data-rw-model]').map(function (node) { return { el: node, hit: $('.rw__hit', node), w: 0, blur: -1, x: 0, g: 0, v: 0, goal: 0, trip: false, from: 0 }; });

  /* Injected controls inside the product rows */
  cards.forEach(function (card) {
    var it = byProduct[card.dataset.product];
    var btn = $('[data-rw-add]', card), picker = $('[data-rw-picker]', card), pills = $('.rw__pills', card), thumb = $('.rw__media img', card);
    card._btn = btn; card._picker = picker; picker._card = card; card._item = it;
    ['rw__i-check', 'rw__i-spin'].forEach(function (cls, i) {
      var s = i ? icon(cls, 18, 18, 1.5, 'M12 3a9 9 0 1 1-9 9') : icon(cls, 20, 20, 1.5, 'M4.5 12.5l5 5L19.5 7');
      btn.appendChild(s); created.push(s);
    });
    it.variants.forEach(function (v, i) {
      var label = make('label', 'rw__pill'), input = make('input');
      input.type = 'radio'; input.name = pills.dataset.name; input.value = v.o[0]; input.checked = i === 0; input.setAttribute('data-rw-option', '0');
      label.appendChild(input); label.appendChild(make('span', 'rw__pill-label', v.o[0]));
      pills.appendChild(label); created.push(label);
    });
    card.dataset.selected = it.variants[0].id;
    var head = make('div', 'rw__picker-head'), img = make('img'), copy = make('div', 'rw__picker-copy'), close = make('button', 'rw__pick-close');
    img.src = thumb.getAttribute('src'); img.alt = ''; img.loading = 'lazy'; img.width = 160; img.height = Math.round(Number(thumb.getAttribute('height')) * 0.4);
    copy.appendChild(make('span', 'rw__picker-title', card.dataset.title));
    copy.appendChild(make('span', 'rw__picker-price', $('.rw__price', card).textContent.trim()));
    close.type = 'button'; close.setAttribute('data-rw-pick-close', ''); close.setAttribute('aria-label', 'Close');
    close.appendChild(icon('', 16, 16, 1.5, 'M5 5l14 14M19 5L5 19'));
    head.appendChild(img); head.appendChild(copy); head.appendChild(close);
    picker.insertBefore(head, picker.firstChild); created.push(head);
  });
  $$('[data-rw-all]').forEach(function (b) {
    var s = icon('rw__cta-spin', 16, 16, 1.8, 'M12 3a9 9 0 1 1-9 9'); b.appendChild(s); created.push(s);
  });

  /* Images */
  function decode(img) {
    function done() { img.classList.add('is-decoded'); }
    if (img.decode) img.decode().then(done).catch(function () { if (img.naturalWidth) done(); });
    on(img, 'load', done);
    if (img.complete && img.naturalWidth) done();
  }
  el.classList.add('rw--js');
  $$('[data-model-image]').forEach(decode);

  /* Feet detection */
  heroes.forEach(function (hero, i) {
    var probe = new Image();
    probe.crossOrigin = 'anonymous';
    probe.onload = function () {
      if (signal && signal.aborted) return;
      try {
        var cv = document.createElement('canvas');
        cv.width = 48; cv.height = Math.round(48 * probe.naturalHeight / probe.naturalWidth);
        var ctx = cv.getContext('2d'); ctx.drawImage(probe, 0, 0, cv.width, cv.height);
        var data = ctx.getImageData(0, 0, cv.width, cv.height).data, last = -1;
        for (var y = cv.height - 1; y >= 0 && last < 0; y--) {
          for (var x = 0; x < cv.width; x++) if (data[(y * cv.width + x) * 4 + 3] > 40) { last = y; break; }
        }
        if (last < 0) return;
        var foot = clamp((cv.height - 1 - last) / cv.height, 0, 0.4).toFixed(4);
        hero.style.setProperty('--rw-foot', foot);
        bodies.forEach(function (b, a) { if (a % n === i) b.el.style.setProperty('--rw-foot', foot); });
      } catch (e) { /* tainted canvas: keep offset 0 */ }
    };
    probe.src = hero.dataset.probe;
  });

  /* State */
  var K = 95, C = 2 * Math.sqrt(K), LAG = 0.04;
  var index = 0, target = 0, cur = reduced ? 0 : -1.15, vel = 0;
  var mode = 'ring', W = 0, H = 0, fs = 1.08, unit = 300, hx = 0, hy = 34, vh = 0, vw = 0;
  var raf = 0, lastT = 0, visible = true, revealed = reduced, still = false, dragging = false, zoomed = false;
  var playing = false, engaged = false, panelHover = false, lbAt = '', drag = null, suppressUntil = 0;

  function mod(v, m) { return ((v % m) + m) % m; }
  function lineGoal(a) { return mod(a - target + 0.5, N) - 0.5; }
  function initLine() {
    bodies.forEach(function (b, a) {
      b.goal = lineGoal(a); b.trip = false; b.v = 0;
      b.x = b.g = b.goal + (revealed && Math.abs(cur - target) < 0.001 ? 0 : (reduced ? 0 : 1.15));
    });
  }

  /* Placement */
  function put(b, x, bottom, scale, opacity, blur, z) {
    if (x + b.w * scale / 2 < -4 || x - b.w * scale / 2 > W + 4) opacity = 0;
    var s = b.el.style;
    s.transform = 'translate3d(' + x.toFixed(2) + 'px,' + (-bottom).toFixed(2) + 'px,0) translateX(-50%) scale(' + scale.toFixed(4) + ')';
    s.opacity = opacity.toFixed(3); s.zIndex = z;
    s.visibility = opacity < 0.01 ? 'hidden' : '';
    s.pointerEvents = opacity < 0.5 ? 'none' : '';
    var blurR = Math.round(blur * 10) / 10;
    if (blurR !== b.blur) { b.blur = blurR; s.filter = blurR <= 0.05 ? '' : 'blur(' + blurR + 'px)'; }
  }
  function renderRing() {
    var cx = 0.5 * W, R = 0.62 * W, P = 1.65 * W, floor = H - 34, horizon = 0.36 * H, step = 2 * Math.PI / N;
    bodies.forEach(function (b, a) {
      var phi = mod((a - cur) * step, 2 * Math.PI); if (phi > Math.PI) phi -= 2 * Math.PI;
      var persp = P / (P + R * (1 - Math.cos(phi))), sl = Math.abs(phi) / step;
      var scale = persp * (1 + (fs - 1) * clamp(1 - sl, 0, 1));
      var feet = horizon + (floor - horizon) * persp;
      var blur = sl <= 1 ? 1.8 * sl : Math.min(1.8 + (sl - 1) * 2, 6.5);
      var opacity = clamp((Math.cos(phi) + 0.55) / 0.3, 0, 1);
      if (still && sl < 0.02) opacity = 0;
      put(b, cx + R * Math.sin(phi) * persp, H - feet, scale, opacity, blur, Math.round(scale * 1000));
    });
  }
  function renderLine() {
    var ax = 0.3, ay = 22, sx = 0.32, sy = 22, sr = 0.76, ex = 0.55, d = 4;
    bodies.forEach(function (b) {
      var k = b.x, e = -1;
      if (b.trip && b.goal !== b.from) {
        var u = clamp(Math.abs(b.x - b.from) / Math.abs(b.goal - b.from), 0, 1);
        if (b.goal > b.from) { if (u < 0.5) e = 2 * u * 1.4; else k = b.goal + 2 * (1 - u); }
        else { if (u < 0.5) k = b.from + 2 * u; else e = 2 * (1 - u) * 1.4; }
      } else if (k < 0) e = Math.min(-k, 1.4);
      if (e >= 0) {
        put(b, W * (ax - ex * e), ay - 22 * e, 1 + 0.14 * e, Math.max(0, 1 - 1.05 * e), 4 * Math.min(e, 1), 1100);
        return;
      }
      var opacity = k <= d - 1 ? 1 - 0.13 * k : Math.max(0, 0.61 * (d - k));
      if (still && Math.abs(k) < 0.02) opacity = 0;
      put(b, W * (ax + sx * k), ay + sy * k, Math.pow(sr, k), opacity, Math.min(0.9 * k, 3.2), 1000 - Math.round(10 * k));
    });
  }
  function render() { if (!W) return; if (mode === 'ring') renderRing(); else renderLine(); }
  function setStill(v) { still = v; el.classList.toggle('rw--still', v); }

  function stepSim(dt) {
    var h = dt / 3, s, moving = false;
    if (mode === 'ring') {
      if (reduced) { cur = target; vel = 0; return false; }
      for (s = 0; s < 3; s++) { var acc = -K * (cur - target) - C * vel; vel += acc * h; cur += vel * h; }
      if (Math.abs(cur - target) <= 0.0005 && Math.abs(vel) <= 0.0005) { cur = target; vel = 0; return false; }
      return true;
    }
    bodies.forEach(function (b, a) {
      var goal = lineGoal(a);
      if (Math.abs(goal - b.goal) > N / 2) { b.trip = true; b.from = b.x; }
      b.goal = goal;
      if (reduced) { b.x = b.g = goal; b.trip = false; b.v = 0; return; }
      var tau = dragging ? 0.016 : b.trip ? 0.1 : 0.03 + LAG * clamp(goal, 0, 4);
      b.g += (goal - b.g) * (1 - Math.exp(-dt / tau));
      for (s = 0; s < 3; s++) { var ac = -K * (b.x - b.g) - C * b.v; b.v += ac * h; b.x += b.v * h; }
      if (b.trip && Math.abs(b.x - goal) < 0.02) b.trip = false;
      if (Math.abs(b.x - b.g) <= 0.0006 && Math.abs(b.v) <= 0.0006 && Math.abs(b.g - goal) <= 0.0006) { b.x = b.g = goal; b.v = 0; }
      else moving = true;
    });
    cur = target;
    return moving;
  }
  function frame(now) {
    raf = 0;
    if (!visible || document.hidden) return;
    var dt = lastT ? Math.min(0.034, (now - lastT) / 1000) : 1 / 60;
    lastT = now;
    var moving = revealed ? stepSim(dt) : false;
    if (revealed && !moving && !dragging) { setStill(true); render(); lastT = 0; return; }
    if (still) setStill(false);
    render();
    if (revealed) raf = requestAnimationFrame(frame); else lastT = 0;
  }
  function kick() { if (!raf && visible && !document.hidden) raf = requestAnimationFrame(frame); }

  /* Measure */
  function headerHeight() {
    var h = document.getElementById('pb-layout-header');
    return h && !h.contains(el) ? h.offsetHeight : 0;
  }
  function measure() {
    var phone = mqPhone.matches, next = phone ? 'classic' : 'ring';
    var iw = window.innerWidth, ih = window.innerHeight;
    if (!vh || iw !== vw || Math.abs(ih - vh) >= 160) { vh = ih; vw = iw; }
    var frameH = phone ? vh * clamp(Number(el.dataset.mheightVh) || 109, 50, 120) / 100 : Math.max(380, ih - headerHeight());
    if (inEditor) frameH = Math.min(frameH, 900);
    el.style.setProperty('--rw-frame-h', Math.round(frameH) + 'px');
    if (next !== mode) {
      mode = next;
      if (!phone) cards.forEach(dock);
      cur = target; vel = 0;
      if (mode === 'classic') initLine();
    }
    W = stage.clientWidth; H = stage.clientHeight;
    fs = mode === 'ring' ? 1.08 : 1;
    el.style.setProperty('--rw-fs', fs);
    var modelH = mode === 'ring' ? Math.max(200, Math.round((H - 34 - 18) / 1.08)) : Math.max(200, Math.round(H - (phone ? 24 : 36) - 18));
    stage.style.setProperty('--rw-model-h', modelH + 'px');
    hx = mode === 'ring' ? 0.5 * W : 0.3 * W; hy = mode === 'ring' ? 34 : 22;
    stage.style.setProperty('--rw-hx', hx + 'px');
    stage.style.setProperty('--rw-hy', hy + 'px');
    el.style.setProperty('--rw-ax', (W ? hx / W * 100 : 40) + '%');
    unit = mode === 'ring' ? Math.max(120, 0.3 * W) : Math.max(90, W * 0.32 * 1.6);
    bodies.forEach(function (b) { b.w = b.el.offsetWidth; });
    if (zoomed) sizePopup();
    render(); kick();
  }

  /* Index */
  function setIndex(i, silent) {
    var changed = i !== index && !silent;
    var prevIndex = index;
    index = i; kick();
    var t = Math.round(target), reach = mode === 'ring' ? 2 : 3;
    bodies.forEach(function (b, a) {
      var k = mod(a - t, N); if (mode === 'ring' && k > N / 2) k -= N;
      var open = k !== 0 && Math.abs(k) <= reach;
      b.hit.tabIndex = open ? 0 : -1;
      b.hit.setAttribute('aria-hidden', open ? 'false' : 'true');
      if (open) b.el.removeAttribute('aria-hidden'); else b.el.setAttribute('aria-hidden', 'true');
    });
    if (!changed) return;
    closeLb();
    if (mqPhone.matches) cards.forEach(function (card) { if (card._host) closePicker(card); });
    el.style.setProperty('--rw-progress', ((i + 1) / n).toFixed(3));
    heroes.forEach(function (hero, j) {
      hero.classList.toggle('is-on', j === i);
      hero.classList.toggle('was', j === prevIndex);
      if (j === i) hero.removeAttribute('aria-hidden'); else hero.setAttribute('aria-hidden', 'true');
      $('[data-rw-zoom]', hero).tabIndex = j === i ? 0 : -1;
    });
    if (!reduced) { stage.classList.remove('is-sweep'); void stage.offsetWidth; stage.classList.add('is-sweep'); }
    live.textContent = 'Look ' + (i + 1) + ': ' + heroes[i].dataset.name;
    ticks.forEach(function (tk, j) { tk.setAttribute('aria-current', j === i ? 'true' : 'false'); tk.classList.toggle('is-past', j < i); });
    panels.forEach(function (p, j) { p.classList.remove('is-in'); p.hidden = j !== i; });
    void panels[i].offsetWidth; panels[i].classList.add('is-in');
    piecesLabel.textContent = $('[data-rw-pieces-text]', panels[i]).textContent;
    piecesLabel.classList.remove('is-swap'); void piecesLabel.offsetWidth; piecesLabel.classList.add('is-swap');
    clearHot();
    restartBar();
  }
  function moveTo(T) { target = T; setStill(false); setIndex(mod(Math.round(T), n)); kick(); }
  function next() { moveTo(Math.round(target) + 1); }
  function prev() { moveTo(Math.round(target) - 1); }
  function go(i) { var d = mod(i - index, n); if (d > n / 2) d -= n; moveTo(Math.round(target) + d); }

  /* Autoplay */
  function restartBar() {
    clearTimeout(timers.auto);
    ticks.forEach(function (t) { t.classList.remove('is-run'); });
    if (!playing) return;
    void ticks[index].offsetWidth; ticks[index].classList.add('is-run');
    timers.auto = setTimeout(function () {
      if (playing && visible && !dragging && !document.hidden && !panelHover && !zoomed && !engaged) next();
      else restartBar();
    }, Number(el.dataset.speed) || 5000);
  }
  function play(v) {
    playing = v;
    el.classList.toggle('is-playing', v);
    autoBtn.setAttribute('aria-pressed', v ? 'true' : 'false');
    restartBar();
  }
  function engage() { engaged = true; if (playing) play(false); }

  /* Hot linking */
  function clearHot() { $$('.is-hot').forEach(function (x) { x.classList.remove('is-hot'); }); }
  function reveal(card) {
    var list = card.parentElement, behavior = reduced ? 'auto' : 'smooth';
    var cr = card.getBoundingClientRect(), lr = list.getBoundingClientRect();
    if (list.scrollWidth > list.clientWidth + 1) list.scrollTo({ left: list.scrollLeft + cr.left - lr.left - 20, behavior: behavior });
    else if (list.scrollHeight > list.clientHeight + 1) list.scrollTo({ top: list.scrollTop + cr.top - lr.top - 12, behavior: behavior });
    else if (cr.top < 0 || cr.bottom > window.innerHeight - 140) window.scrollBy({ top: cr.top - 0.3 * window.innerHeight, behavior: behavior });
  }
  function hot(num, scroll) {
    clearHot();
    var pin = $('[data-rw-pin="' + num + '"]', zoomed ? lbStage : heroes[index]);
    var card = $('[data-rw-card="' + num + '"]', panels[index]);
    if (pin) pin.classList.add('is-hot');
    if (card) { card.classList.add('is-hot'); if (scroll) reveal(card); }
  }

  /* Popup */
  function sizePopup() {
    var wrap = lbStage.firstElementChild; if (!wrap) return;
    var h = Math.max(160, Math.min(lbStage.clientHeight, lbStage.clientWidth / 0.5625));
    wrap.style.setProperty('--rw-model-h', h + 'px');
    $$('img', wrap).forEach(function (i) { i.sizes = Math.round(h * 0.5625) + 'px'; });
  }
  function openLb() {
    engage(); clearHot(); clearTimeout(timers.lb);
    var hero = heroes[index], wrap = make('div', 'rw__lb-model');
    var morph = $('.rw__morph', hero);
    wrap.appendChild($('.rw__shadow', morph).cloneNode(true));
    wrap.appendChild($('.rw__figure', morph).cloneNode(true));
    $('[data-rw-zoom]', wrap).remove();
    $$('.rw__pin', wrap).forEach(function (p) { p.tabIndex = 0; p.classList.remove('is-hot'); });
    $$('img', wrap).forEach(function (i) { i.loading = 'eager'; decode(i); });
    wrap.style.setProperty('--rw-foot', hero.style.getPropertyValue('--rw-foot') || '0');
    lbStage.textContent = ''; lbStage.appendChild(wrap);
    $('[data-rw-lb-kicker]').textContent = lb.dataset.word + ' 0' + (index + 1);
    $('[data-rw-lb-name]').textContent = hero.dataset.name;
    zoomed = true;
    var from = $('.rw__figure', hero).getBoundingClientRect();
    el.classList.add('rw--zoom'); lb.setAttribute('aria-hidden', 'false');
    sizePopup();
    if (!reduced) {
      var to = $('.rw__figure', wrap).getBoundingClientRect(), box = wrap.getBoundingClientRect();
      wrap.style.transformOrigin = '0 100%';
      lbAt = 'translate3d(' + (from.left - box.left) + 'px,' + (from.bottom - to.bottom) + 'px,0) scale(' + (from.height / to.height) + ')';
      wrap.style.transition = 'none'; wrap.style.transform = lbAt; void wrap.offsetWidth;
      wrap.style.transition = ''; wrap.style.transform = '';
    }
    $('[data-rw-zoom-close]').focus({ preventScroll: true });
  }
  function closeLb() {
    if (!zoomed) return;
    zoomed = false;
    var wrap = lbStage.firstElementChild;
    var hadFocus = lb.contains(document.activeElement);
    if (wrap && !reduced) wrap.style.transform = lbAt;
    el.classList.remove('rw--zoom'); lb.setAttribute('aria-hidden', 'true');
    clearHot();
    timers.lb = setTimeout(function () { lbStage.textContent = ''; }, 950);
    if (hadFocus) stage.focus({ preventScroll: true });
  }

  /* Picker and phone sheet */
  function dock(card) {
    var host = card._host; if (!host) return;
    card.appendChild(card._picker); host.remove(); card._host = null;
    if (!cards.some(function (x) { return x._host; })) el.classList.remove('rw--picking');
  }
  function closePicker(card) {
    dock(card);
    card._picker.hidden = true; card.classList.remove('is-picking');
    if (!card.classList.contains('is-added')) card._btn.setAttribute('aria-expanded', 'false');
  }
  function sheet(card) {
    cards.forEach(function (x) { if (x._host) closePicker(x); });
    var host = make('div', 'rw-sheet-host'), scrim = make('button', 'rw__pick-scrim');
    scrim.type = 'button'; scrim.setAttribute('data-rw-pick-close', ''); scrim.tabIndex = -1; scrim.setAttribute('aria-hidden', 'true');
    var cs = getComputedStyle(el);
    ['panel', 'text', 'muted', 'line', 'accent', 'on-accent', 'btn-bg', 'btn-fg', 'btn-radius', 'pill-radius', 'bar-r', 'thumb-radius', 'pt-size', 'price', 'opt', 'ease', 'ease-sheet', 'ease-spring']
      .forEach(function (k) { host.style.setProperty('--rw-' + k, cs.getPropertyValue('--rw-' + k)); });
    host.style.fontFamily = cs.fontFamily; host.style.color = cs.color;
    host.appendChild(scrim); host.appendChild(card._picker); document.body.appendChild(host);
    card._host = host; host._card = card;
    on(host, 'click', function (e) { route(e, card); });
    on(host, 'change', function (e) { onOption(e, card); engage(); });
    on(host, 'keydown', function (e) { if (e.key === 'Escape') { closePicker(card); card._btn.focus({ preventScroll: true }); } });
    el.classList.add('rw--picking');
    requestAnimationFrame(function () { host.classList.add('is-open'); });
  }
  function openPicker(card, quiet) {
    if (mqPhone.matches) sheet(card);
    card._picker.hidden = false; card.classList.add('is-picking');
    card._btn.setAttribute('aria-expanded', 'true');
    if (!quiet) {
      var radio = $('input:checked', card._picker); if (radio) radio.focus({ preventScroll: true });
      if (!mqPhone.matches) reveal(card);
    }
  }
  function onOption(e, card) {
    if (!e.target.matches('[data-rw-option]')) return;
    var it = card._item, value = e.target.value;
    var variant = it.variants.filter(function (v) { return v.o[0] === value; })[0];
    $$('.rw__pill', card._picker).forEach(function (pill) {
      var val = $('input', pill).value;
      pill.classList.toggle('is-unavailable', !it.variants.some(function (v) { return v.a && v.o[0] === val; }));
    });
    var ok = !!(variant && variant.a), confirm = $('[data-rw-confirm]', card._picker), label = $('[data-rw-confirm-label]', card._picker);
    confirm.disabled = !ok; label.textContent = ok ? label.dataset.add : el.dataset.msgSoldout;
    if (variant) card.dataset.selected = variant.id;
    card.dataset.touched = '1';
  }

  /* Bag */
  var KEY = 'runway-styling-bag-v3';
  var dialog = root.querySelector('#bag-dialog'), toast = root.querySelector('#bag-status');
  var bagItems = root.querySelector('#bag-items'), bagTotal = root.querySelector('#bag-total'), exportBtn = root.querySelector('#export-bag');
  var money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
  var bag = [];
  try {
    bag = (JSON.parse(localStorage.getItem(KEY)) || []).filter(function (x) {
      return x && Number.isSafeInteger(x.id) && Number.isSafeInteger(x.quantity) && x.quantity >= 1 && x.quantity <= 20 && byVariant[x.id];
    }).slice(0, 50);
  } catch (e) { bag = []; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(bag)); } catch (e) { /* storage blocked */ } }
  function renderBag() {
    var count = 0, total = 0;
    bagItems.textContent = '';
    bag.forEach(function (entry) {
      var hit = byVariant[entry.id], it = hit.item;
      count += entry.quantity; total += it.price * entry.quantity;
      var row = make('div', 'bag-row'), img = make('img'), info = make('div'), link = make('a', '', 'View original piece ↗'), remove = make('button', '', '×');
      img.src = it.image; img.alt = it.name;
      link.href = it.url; link.target = '_blank'; link.rel = 'noopener noreferrer';
      info.appendChild(make('h3', '', it.name));
      info.appendChild(make('p', '', 'Size ' + hit.variant.o[0] + ' · Quantity ' + entry.quantity + ' · ' + money.format(it.price)));
      info.appendChild(link);
      remove.type = 'button'; remove.setAttribute('aria-label', 'Remove ' + it.name);
      on(remove, 'click', function (e) { e.stopPropagation(); bag.splice(bag.indexOf(entry), 1); save(); renderBag(); });
      row.appendChild(img); row.appendChild(info); row.appendChild(remove); bagItems.appendChild(row);
    });
    if (!bag.length) bagItems.appendChild(make('p', 'bag-note', 'Your styling bag is empty. Choose a size beside a piece to save it.'));
    bagTotal.textContent = bag.length ? 'Reference subtotal ' + money.format(total) : '';
    exportBtn.disabled = !bag.length;
    document.querySelectorAll('[data-cart-count]').forEach(function (x) { x.textContent = count; });
  }
  function addToBag(list) {
    list.forEach(function (x) { var hit = byVariant[x.id]; if (!hit || !hit.variant.a) throw new Error('Please choose an available size.'); });
    list.forEach(function (x) {
      var found = bag.filter(function (b) { return b.id === x.id; })[0];
      if (found) found.quantity = Math.min(20, found.quantity + 1); else bag.push({ id: x.id, quantity: 1 });
    });
    save(); renderBag();
    toast.textContent = list.length > 1 ? 'Look saved to your styling bag' : 'Piece saved to your styling bag';
    toast.classList.add('is-on');
    clearTimeout(timers.toast);
    timers.toast = setTimeout(function () { toast.classList.remove('is-on'); }, 2500);
  }
  function markAdded(card) {
    closePicker(card);
    card.classList.remove('is-loading'); card.classList.add('is-added');
    card._btn.setAttribute('aria-label', card._btn.dataset.addedLabel);
    card._btn.removeAttribute('aria-expanded');
    var p = card.closest('[data-rw-panel]'), all = $$('.rw__item', p);
    if (all.length >= 2 && all.every(function (x) { return x.classList.contains('is-added'); })) {
      p.classList.add('is-complete'); $('[data-rw-msg]', p).textContent = '';
    }
    if (!reduced && navigator.vibrate && mqPhone.matches) navigator.vibrate(12);
  }
  function addCards(list, p) {
    list.forEach(function (x) { x.classList.add('is-loading'); });
    try {
      addToBag(list.map(function (x) { return { id: Number(x.dataset.selected), quantity: 1 }; }));
      list.forEach(markAdded);
    } catch (e) {
      list.forEach(function (x) { x.classList.remove('is-loading'); });
      $('[data-rw-msg]', p).textContent = el.dataset.msgError;
    }
  }
  function addLook(cta) {
    var p = cta.closest('[data-rw-panel]');
    if (p.classList.contains('is-complete') || cta.classList.contains('is-loading')) return;
    var msg = $('[data-rw-msg]', p); msg.textContent = '';
    var open = $$('.rw__item', p).filter(function (x) { return !x.classList.contains('is-added'); });
    var ready = open.filter(function (x) { return x.dataset.touched === '1' && x.dataset.selected; });
    var pending = open.filter(function (x) { return ready.indexOf(x) < 0; });
    if (ready.length) { cta.classList.add('is-loading'); addCards(ready, p); cta.classList.remove('is-loading'); }
    if (pending.length) {
      (mqPhone.matches ? pending.slice(0, 1) : pending).forEach(function (x) { openPicker(x, true); });
      reveal(pending[0]);
      msg.textContent = el.dataset.msgChoose.replace('[items]', pending.map(function (x) { return x.dataset.title; }).join(', '));
    }
  }

  /* Clicks */
  function route(e, sheetCard) {
    var t = e.target, hit;
    function is(s) { hit = t.closest(s); return hit; }
    var card = sheetCard || t.closest('.rw__item');
    if ((t.closest('.rw__panel') || sheetCard) && t.closest('button,a,input,select,label')) engage();
    if (is('[data-rw-pick-close]')) { closePicker(card); card._btn.focus({ preventScroll: true }); }
    else if (is('[data-rw-zoom-close]')) closeLb();
    else if (t === lb || t === lbStage) closeLb();
    else if (is('[data-rw-zoom]')) openLb();
    else if (is('[data-rw-next]')) next();
    else if (is('[data-rw-prev]')) prev();
    else if (is('[data-rw-tick]')) go(Number(hit.dataset.rwTick));
    else if (is('[data-rw-auto]')) { if (!playing) engaged = false; play(!playing); }
    else if (is('[data-rw-pin]')) { engage(); hot(hit.dataset.rwPin, true); }
    else if (is('[data-rw-go]')) {
      var a = bodies.map(function (b) { return b.hit; }).indexOf(hit);
      var k = mod(a - Math.round(target), N); if (k > N / 2) k -= N;
      if (k === 0) openLb(); else if (Math.abs(k) < 6) moveTo(Math.round(target) + k);
    }
    else if (is('[data-rw-confirm]')) {
      card.dataset.touched = '1';
      if (!card.classList.contains('is-added') && !card.classList.contains('is-loading')) {
        var p = card.closest('[data-rw-panel]') || panels[index];
        dock(card); addCards([card], p);
      }
    }
    else if (is('[data-rw-add]')) {
      if (card.classList.contains('is-added')) return;
      if (card.classList.contains('is-picking')) closePicker(card); else openPicker(card);
    }
    else if (is('[data-rw-all]')) addLook(hit);
  }
  on(el, 'click', function (e) { if (Date.now() < suppressUntil) { e.stopPropagation(); e.preventDefault(); } }, { capture: true });
  on(el, 'click', function (e) { route(e); });
  on(el, 'change', function (e) { var card = e.target.closest('.rw__item'); if (card) { onOption(e, card); engage(); } });
  on(el, 'keydown', function (e) {
    if (e.key !== 'Escape') return;
    var open = cards.filter(function (x) { return x._host; })[0];
    if (open) { closePicker(open); open._btn.focus({ preventScroll: true }); } else closeLb();
  });
  on(stage, 'keydown', function (e) {
    if (e.key === 'ArrowRight') { e.preventDefault(); next(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); prev(); }
  });

  /* Drag and swipe */
  function endDrag() {
    var d = drag; drag = null;
    if (!d || !d.on) return;
    dragging = false; el.classList.remove('is-dragging');
    suppressUntil = Date.now() + 60;
    var first = d.samples[0], lastS = d.samples[d.samples.length - 1];
    var vx = (lastS.x - first.x) / Math.max(1, lastS.time - first.time);
    var dx = lastS.x - d.x, sign = -1, from = Math.round(d.t), i;
    if (mqPhone.matches) i = (Math.abs(dx) > 30 || Math.abs(vx) > 0.3) ? from + sign * (dx > 0 ? 1 : -1) : from;
    else {
      i = Math.round(target + sign * vx * 160 / unit);
      if (i === from && Math.abs(vx) > 0.3) i = from + sign * Math.sign(vx);
      i = clamp(i, from - 2, from + 2);
    }
    moveTo(i);
  }
  on(stage, 'pointerdown', function (e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    drag = { x: e.clientX, y: e.clientY, t: target, id: e.pointerId, on: false, samples: [{ x: e.clientX, time: e.timeStamp }] };
  });
  on(stage, 'pointermove', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    if (e.pointerType === 'mouse' && e.buttons === 0) { endDrag(); return; }
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.on) {
      if (Math.abs(dx) > 8 && Math.abs(dx) > 1.2 * Math.abs(dy)) {
        drag.on = true; dragging = true; el.classList.add('is-dragging');
        try { stage.setPointerCapture(e.pointerId); } catch (err) { /* pointer already gone */ }
      } else { if (Math.abs(dy) > 10) drag = null; return; }
    }
    drag.samples.push({ x: e.clientX, time: e.timeStamp });
    if (drag.samples.length > 6) drag.samples.shift();
    target = drag.t - dx / unit;
    setStill(false); kick();
  });
  on(stage, 'pointerup', endDrag);
  on(stage, 'pointercancel', endDrag);

  var wheelAcc = 0, wheelLock = 0;
  on(stage, 'wheel', function (e) {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault();
    if (Date.now() < wheelLock) return;
    wheelAcc += e.deltaX;
    if (Math.abs(wheelAcc) > 45) { if (wheelAcc > 0) next(); else prev(); wheelAcc = 0; wheelLock = Date.now() + 520; }
  }, { passive: false });

  /* Cursor */
  var cursor = $('[data-rw-cursor]'), cursorRaf = 0, cx = 0, cy = 0, tx = 0, ty = 0, cursorParent = cursor.parentNode, cursorNext = cursor.nextSibling;
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    el.classList.add('rw--cursor');
    var glide = function () {
      cursorRaf = 0;
      var f = reduced ? 1 : 0.18;
      cx += (tx - cx) * f; cy += (ty - cy) * f;
      cursor.style.transform = 'translate3d(' + cx + 'px,' + cy + 'px,0)';
      if (Math.abs(tx - cx) > 0.2 || Math.abs(ty - cy) > 0.2) cursorRaf = requestAnimationFrame(glide);
    };
    on(stage, 'pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      var r = stage.getBoundingClientRect(); tx = e.clientX - r.left; ty = e.clientY - r.top;
      if (!cursor.classList.contains('is-on')) { cx = tx; cy = ty; cursor.classList.add('is-on'); }
      cursor.classList.toggle('is-view', !dragging && !!e.target.closest('.rw__zoom'));
      cursor.classList.toggle('is-link', !dragging && !!e.target.closest('.rw__pin,.rw__hit'));
      if (!cursorRaf) cursorRaf = requestAnimationFrame(glide);
    });
    on(stage, 'pointerleave', function () { cursor.classList.remove('is-on', 'is-link', 'is-view'); });
  } else cursor.remove();

  /* Panel hover */
  on(panel, 'pointerenter', function (e) { if (e.pointerType === 'mouse') panelHover = true; });
  on(panel, 'pointerleave', function () { if (panelHover) { panelHover = false; restartBar(); } });
  on(panel, 'pointerover', function (e) {
    if (e.pointerType !== 'mouse') return;
    var card = e.target.closest('.rw__item');
    if (card && !card.classList.contains('is-hot')) hot(card.dataset.rwCard, false);
  });
  on(panel, 'pointerout', function (e) {
    var card = e.target.closest('.rw__item');
    if (card && !card.contains(e.relatedTarget)) clearHot();
  });

  /* Header and bag dialog */
  document.querySelectorAll('#pb-layout-header .nav-links a').forEach(function (a) {
    if (/^https:/.test(a.getAttribute('href'))) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
    if (a.dataset.navId === 'link-4') a.setAttribute('aria-current', 'page');
  });
  on(document, 'click', function (e) {
    if (!e.target.closest || !e.target.closest('[data-open-bag]')) return;
    renderBag(); if (!dialog.open) dialog.showModal();
  });
  on(root.querySelector('#close-bag'), 'click', function () { dialog.close(); });
  on(dialog, 'click', function (e) {
    if (e.target !== dialog) return;
    var r = dialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
  });
  var blobUrl = '';
  on(exportBtn, 'click', function () {
    var parts = ['RUNWAY — STYLING SHORTLIST', 'Reference prices; no order or payment has been placed.', ''].concat(bag.map(function (x) {
      var hit = byVariant[x.id];
      return hit.item.name + ' · Size ' + hit.variant.o[0] + ' · Quantity ' + x.quantity + '\n' + hit.item.url;
    }));
    blobUrl = URL.createObjectURL(new Blob([parts.join('\n\n')], { type: 'text/plain;charset=utf-8' }));
    var a = make('a'); a.href = blobUrl; a.download = 'runway-outfit-shortlist.txt'; a.click();
    var url = blobUrl; timers.blob = setTimeout(function () { URL.revokeObjectURL(url); blobUrl = ''; }, 1000);
  });

  /* Lifecycle */
  var seen = new IntersectionObserver(function (entries) {
    visible = entries[entries.length - 1].isIntersecting;
    if (visible) kick(); else { cancelAnimationFrame(raf); raf = 0; lastT = 0; }
  }, { threshold: 0 });
  seen.observe(el); observers.push(seen);
  if (reduced) el.classList.add('is-revealed');
  else {
    var intro = new IntersectionObserver(function (entries) {
      if (!entries.some(function (x) { return x.isIntersecting; })) return;
      intro.disconnect();
      requestAnimationFrame(function () { requestAnimationFrame(function () {
        if (signal && signal.aborted) return;
        el.classList.add('is-revealed'); revealed = true; kick();
      }); });
    }, { threshold: 0, rootMargin: '0px 0px -22% 0px' });
    intro.observe(el); observers.push(intro);
  }
  var resize = new ResizeObserver(function () { if (stage.clientWidth !== W || stage.clientHeight !== H) measure(); });
  observers.push(resize);
  on(window, 'resize', function () { clearTimeout(timers.resize); timers.resize = setTimeout(measure, 120); });
  on(document, 'visibilitychange', function () { if (!document.hidden) { lastT = 0; kick(); restartBar(); } });

  measure();
  resize.observe(stage);
  setIndex(0, true);
  renderBag();
  if (el.dataset.autoplay === 'true' && !reduced) play(true);

  return function cleanup() {
    cancelAnimationFrame(raf); cancelAnimationFrame(cursorRaf);
    Object.keys(timers).forEach(function (k) { clearTimeout(timers[k]); });
    observers.forEach(function (o) { o.disconnect(); });
    if (blobUrl) URL.revokeObjectURL(blobUrl);
    cards.forEach(dock);
    if (dialog.open) dialog.close();
    created.forEach(function (x) { x.remove(); });
    if (!cursor.parentNode) cursorParent.insertBefore(cursor, cursorNext);
    lbStage.textContent = '';
    el.classList.remove('rw--js', 'rw--still', 'rw--zoom', 'rw--cursor', 'rw--picking', 'is-playing', 'is-revealed', 'is-dragging');
  };
})
/* @end runway */
