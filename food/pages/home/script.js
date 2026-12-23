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
  var STEPS = [
    [0.3, 0.665, 0.34, '#B9A588'], [0.95, 0.665, 0.42, '#9A7AE1'], [1.45, 0.665, 0.5, '#E8B921'], [2.0, 0.665, 0.36, '#F18B3C'],
    [3.4, 0.565, 0.56, '#C99B5B'], [4.3, 0.69, 0.45, '#6EA66A'], [4.85, 0.69, 0.5, '#5D92D6'], [5.9, 0.7, 0.62, '#E0731F'],
    [6.6, 0.665, 0.4, '#9A6242'], [7.3, 0.7, 0.52, '#E16C7D'], [8.3, 0.64, 0.45, '#C9742B']
  ].map(function (a, i) { return { t: a[0], x: a[1], y: a[2], dot: a[3], side: i === 10 ? 'left' : 'right' }; });
  var q = function (s) { return root.querySelector(s); };
  var box = q('[data-box]'), video = q('[data-video]'), tag = q('[data-tag]'), scaleEl = q('[data-scale]'), row = q('[data-row]'), line = q('[data-line]'), dot = q('[data-dot]');
  var cards = Array.prototype.slice.call(root.querySelectorAll('[data-card]'));
  var reducedMq = window.matchMedia('(prefers-reduced-motion: reduce)');
  var VIDEO = video.getAttribute('src');
  var time = 0, current = -1, mobile = false, raf = 0, url = '', alive = true, anims = [], addTimer = 0;

  var layout = function () {
    var w = document.documentElement.clientWidth, h = window.innerHeight;
    mobile = !(w >= 768 && w >= h * 0.9);
    root.setAttribute('data-mode', mobile ? 'm' : 'd');
    var bw = box.clientWidth, bh = box.clientHeight;
    var pan = mobile ? (time >= 8.2 ? 84 : 50) : 50;
    video.style.objectPosition = pan + '% 50%';
    var rw = bw, rh = bw / (16 / 9);
    if (rh < bh) { rh = bh; rw = bh * (16 / 9); }
    var st = STEPS[Math.max(0, current)], left = st.side === 'left';
    row.className = 'flex ' + (left ? 'flex-row-reverse items-start' : 'items-center');
    dot.style.marginTop = line.style.marginTop = left ? '40px' : '';
    line.style.width = left ? '22px' : '38px';
    line.style.backgroundImage = 'linear-gradient(' + (left ? '270deg' : '90deg') + ',rgba(255,255,255,0.9),rgba(255,255,255,0.4))';
    if (mobile) { scaleEl.style.transform = 'none'; return; }
    tag.style.left = ((bw - rw) * pan / 100 + st.x * rw) + 'px';
    tag.style.top = ((bh - rh) * 0.5 + st.y * rh) + 'px';
    var s = rw / 1600;
    scaleEl.style.transformOrigin = left ? 'right top' : 'left center';
    scaleEl.style.transform = left ? 'translate(-100%, -48px) scale(' + s + ')' : 'translateY(-50%) scale(' + s + ')';
  };
  var render = function () {
    var i = 0;
    STEPS.forEach(function (s, k) { if (time >= s.t) i = k; });
    if (i === current) return;
    current = i;
    cards.forEach(function (c) { c.classList.toggle('hidden', +c.getAttribute('data-card') !== i); });
    q('[data-dot-core]').style.background = STEPS[i].dot;
    q('[data-counter]').textContent = 'Step ' + String(i + 1).padStart(2, '0') + ' / ' + STEPS.length;
    layout();
    if (!reducedMq.matches) q('[data-pop]').animate([{ opacity: 0, transform: 'translateY(8px) scale(0.97)' }, { opacity: 1, transform: 'none' }], { duration: 650, easing: 'cubic-bezier(0.16,1,0.3,1)' });
  };

  var shown = 0, lastT = -1, lastP = -1, prev = performance.now();
  var tick = function (now) {
    var dt = Math.min(0.1, (now - prev) / 1000);
    prev = now;
    var r = root.getBoundingClientRect();
    var total = Math.max(1, r.height - window.innerHeight);
    var p = Math.min(1, Math.max(0, -r.top / total));
    var dur = video.duration && isFinite(video.duration) ? video.duration : 10;
    var target = p * (dur - 0.05);
    var k = reducedMq.matches ? 1 : 1 - Math.exp(-dt / 0.45);
    shown += (target - shown) * k;
    if (Math.abs(target - shown) < 0.0015) shown = target;
    if (video.readyState >= 1 && !video.seeking && Math.abs(video.currentTime - shown) > 1 / 90) video.currentTime = shown;
    if (Math.abs(shown - lastT) > 0.008) {
      var wasPan = time >= 8.2;
      lastT = time = shown;
      render();
      if (mobile && wasPan !== (time >= 8.2)) layout();
    }
    var sp = shown / Math.max(0.01, dur - 0.05);
    if (Math.abs(sp - lastP) > 0.001) {
      lastP = sp;
      q('[data-bar]').style.width = (sp * 100) + '%';
      q('[data-hint]').classList.toggle('hidden', sp >= 0.98);
      q('[data-fresh]').classList.toggle('hidden', sp < 0.98);
    }
    raf = requestAnimationFrame(tick);
  };
  video.muted = true;
  video.addEventListener('loadedmetadata', function () { video.pause(); }, { signal: signal });
  window.addEventListener('resize', layout, { signal: signal });
  render();
  raf = requestAnimationFrame(tick);

  /* whole video in memory so seeking is instant; the streamed src keeps working if this is blocked */
  if (/^https?:/.test(VIDEO)) fetch(VIDEO).then(function (r) { return r.ok ? r.blob() : Promise.reject(); }).then(function (b) {
    if (!alive) return;
    var t = video.currentTime;
    url = URL.createObjectURL(b);
    video.src = url;
    video.addEventListener('loadedmetadata', function () { video.currentTime = t; }, { once: true, signal: signal });
  }).catch(function () {});

  if (!reducedMq.matches) {
    anims.push(q('[data-ping]').animate([{ transform: 'scale(1)', opacity: 0.7 }, { transform: 'scale(2.2)', opacity: 0 }], { duration: 1800, iterations: Infinity, easing: 'cubic-bezier(0,0,0.2,1)' }));
    anims.push(q('[data-mouse]').animate([{ transform: 'translate(-50%,0)', opacity: 1 }, { transform: 'translate(-50%,5px)', opacity: 0 }], { duration: 1400, iterations: Infinity, easing: 'cubic-bezier(0.16,1,0.3,1)' }));
  }

  /* quantity + add to cart */
  var qty = 1, addBtn = q('[data-add]');
  root.querySelectorAll('[data-qty]').forEach(function (b) {
    b.addEventListener('click', function () {
      qty = Math.min(9, Math.max(1, qty + +b.getAttribute('data-qty')));
      q('[data-qty-out]').textContent = qty;
      q('[data-total]').textContent = '$' + 18 * qty;
    }, { signal: signal });
  });
  var setAdded = function (on) {
    q('[data-add-label]').textContent = on ? '✓ Added to cart' : 'Add to cart';
    addBtn.querySelector('[data-sweep]').classList.toggle('hidden', on);
    addBtn.classList.toggle('bg-[#3A2217]', !on);
    addBtn.classList.toggle('bg-[#6F8B3D]', on);
  };
  addBtn.addEventListener('click', function () {
    window.dispatchEvent(new CustomEvent('daisy:add', { detail: { qty: qty } }));
    setAdded(true);
    clearTimeout(addTimer);
    addTimer = setTimeout(function () { setAdded(false); }, 1600);
  }, { signal: signal });

  /* the header cart is shared by every section */
  var cart = 0;
  window.addEventListener('daisy:add', function (e) {
    var n = Number(e.detail && e.detail.qty != null ? e.detail.qty : 1);
    cart = Math.max(0, cart + n);
    document.querySelectorAll('#pb-layout-header [data-cart-count]').forEach(function (el) {
      el.textContent = cart;
      el.parentElement.setAttribute('aria-label', 'Cart, ' + cart + ' items');
      if (n > 0 && !reducedMq.matches) el.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.5)' }, { transform: 'scale(1)' }], { duration: 450, easing: 'cubic-bezier(0.16,1,0.3,1)' });
    });
  }, { signal: signal });

  /* phone menu: announce open state, close after picking a link */
  var menu = document.getElementById('mobile-menu');
  var burger = document.querySelector('#pb-layout-header [data-action="toggle-mobile-menu"]');
  var sync = function () { if (menu && burger) burger.setAttribute('aria-expanded', String(!menu.classList.contains('hidden'))); };
  var observer = menu ? new MutationObserver(sync) : null;
  if (observer) observer.observe(menu, { attributes: true, attributeFilter: ['class'] });
  sync();
  if (menu) menu.addEventListener('click', function (e) { if (e.target.closest('a')) menu.classList.add('hidden'); }, { signal: signal });

  return function cleanup() {
    alive = false;
    cancelAnimationFrame(raf);
    clearTimeout(addTimer);
    anims.forEach(function (a) { a.cancel(); });
    if (observer) observer.disconnect();
    if (url) { video.src = VIDEO; URL.revokeObjectURL(url); }
  };
});
/* @end hero */

/* @section cookies */
(function (root, { signal } = {}) {
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var reveals = Array.prototype.slice.call(root.querySelectorAll('[data-reveal]'));
  var set = function (el, on) { el.style.opacity = on ? '' : '0'; el.style.transform = on ? '' : 'translateY(64px) scale(0.96)'; el.style.filter = on ? '' : 'blur(12px)'; };
  var io = null;
  if (!reduced && 'IntersectionObserver' in window) {
    io = new IntersectionObserver(function (es) { es.forEach(function (e) { set(e.target, e.isIntersecting); }); }, { threshold: 0.15 });
    reveals.forEach(function (el) {
      var d = el.getAttribute('data-reveal') || 0;
      set(el, false);
      el.style.transition = ['opacity', 'transform', 'filter'].map(function (p) { return p + ' 1100ms cubic-bezier(0.16,1,0.3,1) ' + d + 'ms'; }).join(',');
      io.observe(el);
    });
  }
  var tabs = Array.prototype.slice.call(root.querySelectorAll('[data-filter]'));
  var cards = Array.prototype.slice.call(root.querySelectorAll('[data-cat]'));
  tabs.forEach(function (t) {
    t.addEventListener('click', function () {
      var f = t.getAttribute('data-filter');
      tabs.forEach(function (o) { o.setAttribute('aria-selected', String(o === t)); });
      cards.forEach(function (c) {
        var off = f !== 'All' && c.getAttribute('data-cat') !== f;
        c.classList.toggle('max-md:hidden', off);
        var a = c.querySelector('article');
        ['md:scale-[0.97]', 'md:opacity-35', 'md:grayscale-[40%]'].forEach(function (k) { a.classList.toggle(k, off); });
      });
    }, { signal: signal });
  });
  var timers = new Map();
  var flash = function (btn) {
    var show = function (on) {
      btn.querySelector('[data-idle]').classList.toggle('hidden', on);
      btn.querySelector('[data-done]').classList.toggle('hidden', !on);
      btn.querySelector('[data-sweep]').classList.toggle('hidden', on);
      btn.classList.toggle('bg-[#3A2217]', !on);
      btn.classList.toggle('bg-[#6F8B3C]', on);
    };
    show(true);
    clearTimeout(timers.get(btn));
    timers.set(btn, setTimeout(function () { show(false); }, 1500));
  };
  root.querySelectorAll('[data-cart]').forEach(function (b) {
    b.addEventListener('click', function () {
      window.dispatchEvent(new CustomEvent('daisy:add', { detail: { qty: 1, item: b.getAttribute('data-cart') } }));
      flash(b);
    }, { signal: signal });
  });
  return function cleanup() {
    if (io) io.disconnect();
    timers.forEach(function (t) { clearTimeout(t); });
    reveals.forEach(function (el) { el.style.opacity = el.style.transform = el.style.filter = el.style.transition = ''; });
  };
});
/* @end cookies */

/* @section gift-boxes */
(function (root, { signal } = {}) {
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var reveals = Array.prototype.slice.call(root.querySelectorAll('[data-reveal]'));
  var set = function (el, on) { el.style.opacity = on ? '' : '0'; el.style.transform = on ? '' : 'translateY(64px) scale(0.96)'; el.style.filter = on ? '' : 'blur(12px)'; };
  var io = null;
  if (!reduced && 'IntersectionObserver' in window) {
    io = new IntersectionObserver(function (es) { es.forEach(function (e) { set(e.target, e.isIntersecting); }); }, { threshold: 0.15 });
    reveals.forEach(function (el) {
      var d = el.getAttribute('data-reveal') || 0;
      set(el, false);
      el.style.transition = ['opacity', 'transform', 'filter'].map(function (p) { return p + ' 1100ms cubic-bezier(0.16,1,0.3,1) ' + d + 'ms'; }).join(',');
      io.observe(el);
    });
  }
  var SIZES = [{ n: 6, name: 'Petite', price: 14 }, { n: 12, name: 'Classic', price: 26 }, { n: 24, name: 'Party', price: 48 }];
  var RIBBONS = [['Caramel', '#C8742B'], ['Rose', '#E16C7D'], ['Sage', '#6FA76B'], ['Sky', '#5C92D6']];
  var size = 1, ribbon = 0, timer = 0;
  var q = function (s) { return root.querySelector(s); };
  var all = function (s) { return Array.prototype.slice.call(root.querySelectorAll(s)); };
  var render = function () {
    var s = SIZES[size], r = RIBBONS[ribbon];
    all('[data-photo]').forEach(function (img, i) {
      img.style.opacity = i === size ? 1 : 0;
      img.style.transform = i === size ? 'scale(1)' : 'scale(1.06)';
      img.setAttribute('aria-hidden', String(i !== size));
    });
    all('[data-size]').forEach(function (b, i) { b.setAttribute('aria-pressed', String(i === size)); });
    all('[data-ribbon]').forEach(function (b, i) { b.setAttribute('aria-pressed', String(i === ribbon)); });
    q('[data-chip]').textContent = s.n + ' cookies · ' + s.name;
    q('[data-sash]').style.background = r[1];
    q('[data-ring]').style.borderColor = r[1];
    q('[data-summary]').textContent = s.name + ' box · ' + r[0] + ' ribbon';
    all('[data-price]').forEach(function (el) { el.textContent = '$' + s.price; });
  };
  all('[data-size]').forEach(function (b, i) { b.addEventListener('click', function () { size = i; render(); }, { signal: signal }); });
  all('[data-ribbon]').forEach(function (b, i) { b.addEventListener('click', function () { ribbon = i; render(); }, { signal: signal }); });
  var note = q('#gift-note');
  note.addEventListener('input', function () {
    q('[data-note-out]').textContent = note.value.trim() || 'Your note goes here';
    q('[data-count]').textContent = note.value.length + '/120';
  }, { signal: signal });
  var gift = q('[data-gift]');
  var show = function (on) {
    gift.querySelector('[data-idle]').classList.toggle('hidden', on);
    gift.querySelector('[data-done]').classList.toggle('hidden', !on);
    gift.querySelector('[data-sweep]').classList.toggle('hidden', on);
    gift.classList.toggle('bg-[#3A2217]', !on);
    gift.classList.toggle('bg-[#6F8B3C]', on);
  };
  gift.addEventListener('click', function () {
    window.dispatchEvent(new CustomEvent('daisy:add', { detail: { qty: 1, item: SIZES[size].name + ' gift box' } }));
    show(true);
    clearTimeout(timer);
    timer = setTimeout(function () { show(false); }, 1500);
  }, { signal: signal });
  return function cleanup() {
    if (io) io.disconnect();
    clearTimeout(timer);
    reveals.forEach(function (el) { el.style.opacity = el.style.transform = el.style.filter = el.style.transition = ''; });
  };
});
/* @end gift-boxes */

/* @section reviews */
(function (root, { signal } = {}) {
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var reveals = Array.prototype.slice.call(root.querySelectorAll('[data-reveal]'));
  var set = function (el, on) { el.style.opacity = on ? '' : '0'; el.style.transform = on ? '' : 'translateY(64px) scale(0.96)'; el.style.filter = on ? '' : 'blur(12px)'; };
  var io = null;
  if (!reduced && 'IntersectionObserver' in window) {
    io = new IntersectionObserver(function (es) { es.forEach(function (e) { set(e.target, e.isIntersecting); }); }, { threshold: 0.15 });
    reveals.forEach(function (el) {
      var d = el.getAttribute('data-reveal') || 0;
      set(el, false);
      el.style.transition = ['opacity', 'transform', 'filter'].map(function (p) { return p + ' 1100ms cubic-bezier(0.16,1,0.3,1) ' + d + 'ms'; }).join(',');
      io.observe(el);
    });
  }
  var mq = window.matchMedia('(min-width: 768px)');
  var tracks = Array.prototype.slice.call(root.querySelectorAll('[data-track]'));
  var running = new Map(), clones = [];
  tracks.forEach(function (tr) {
    if (reduced) { tr.parentElement.style.overflowX = 'auto'; return; }
    var group = tr.querySelector('[data-group]');
    for (var k = 0; k < 2; k++) {
      var c = group.cloneNode(true);
      c.setAttribute('aria-hidden', 'true');
      tr.appendChild(c);
      clones.push(c);
    }
    tr.addEventListener('mouseenter', function () { if (running.has(tr)) running.get(tr).pause(); }, { signal: signal });
    tr.addEventListener('mouseleave', function () { if (running.has(tr)) running.get(tr).play(); }, { signal: signal });
  });
  var start = function () {
    running.forEach(function (a) { a.cancel(); });
    if (reduced) return;
    tracks.forEach(function (tr) {
      var frames = [{ transform: 'translateX(0)' }, { transform: 'translateX(-' + (100 / 3) + '%)' }];
      if (tr.getAttribute('data-reverse') === 'true') frames.reverse();
      running.set(tr, tr.animate(frames, { duration: (tr.scrollWidth / 3 / (mq.matches ? 60 : 40)) * 1000, iterations: Infinity }));
    });
  };
  start();
  mq.addEventListener('change', start, { signal: signal });
  return function cleanup() {
    if (io) io.disconnect();
    running.forEach(function (a) { a.cancel(); });
    clones.forEach(function (c) { c.remove(); });
    reveals.forEach(function (el) { el.style.opacity = el.style.transform = el.style.filter = el.style.transition = ''; });
  };
});
/* @end reviews */

/* @section contact */
(function (root, { signal } = {}) {
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var reveals = Array.prototype.slice.call(root.querySelectorAll('[data-reveal]'));
  var set = function (el, on) { el.style.opacity = on ? '' : '0'; el.style.transform = on ? '' : 'translateY(64px) scale(0.96)'; el.style.filter = on ? '' : 'blur(12px)'; };
  var io = null;
  if (!reduced && 'IntersectionObserver' in window) {
    io = new IntersectionObserver(function (es) { es.forEach(function (e) { set(e.target, e.isIntersecting); }); }, { threshold: 0.15 });
    reveals.forEach(function (el) {
      var d = el.getAttribute('data-reveal') || 0;
      set(el, false);
      el.style.transition = ['opacity', 'transform', 'filter'].map(function (p) { return p + ' 1100ms cubic-bezier(0.16,1,0.3,1) ' + d + 'ms'; }).join(',');
      io.observe(el);
    });
  }
  var form = root.querySelector('[data-signup]'), input = root.querySelector('#news-email'), fine = root.querySelector('[data-fine]');
  var setError = function (on) {
    input.setAttribute('aria-invalid', String(on));
    fine.textContent = on ? 'Please enter a valid email address, like name@example.com.' : 'One email a week. Unsubscribe any time.';
    fine.style.color = on ? '#B5412A' : '';
  };
  input.addEventListener('input', function () { if (input.getAttribute('aria-invalid') === 'true') setError(false); }, { signal: signal });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var v = input.value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return setError(true);
    root.querySelector('[data-thanks-text]').textContent = 'You’re in. Your 10% code is on its way to ' + v + '.';
    form.classList.add('hidden');
    var thanks = root.querySelector('[data-thanks]');
    thanks.classList.remove('hidden');
    thanks.classList.add('flex');
  }, { signal: signal });
  return function cleanup() {
    if (io) io.disconnect();
    reveals.forEach(function (el) { el.style.opacity = el.style.transform = el.style.filter = el.style.transition = ''; });
  };
});
/* @end contact */
