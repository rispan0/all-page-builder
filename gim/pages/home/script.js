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

/* @section flythrough */
(function (root, { signal } = {}) {
  var $ = function (s) { return root.querySelector(s); };
  var stage = $('.stage'), plate = $('.plate'), film = $('.film'), scene = $('.scene');
  var signA = $('.sign-a'), signB = $('.sign-b'), wall = $('.wall'), zone = $('.zone'), plans = $('.plans');
  var cards = root.querySelectorAll('.plan'), elite = $('.plan.elite');
  var s1 = $('.s1'), s2 = $('.s2'), s1Link = $('.s1 .pill'), s2Link = $('.s2 .pill');
  var arrows = root.querySelectorAll('.arrow'), dots = $('.dots');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var KEYS = [[0, 0], [4.3, 3.62], [6.0, 3.95], [7.0, 4.3], [7.6, 4.45], [8.6, 5.96], [9.8, 6.12]];

  function clamp(v, a, b) { a = a === undefined ? 0 : a; b = b === undefined ? 1 : b; return Math.min(b, Math.max(a, v)); }
  function lin(t, a, b) { return clamp((t - a) / (b - a)); }
  function mix(a, b, t) { return a + (b - a) * t; }
  function easeOut(x) { return 1 - Math.pow(1 - x, 3); }
  function easeIn(x) { return x * x * x; }
  function easeIO(x) { return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function show(el, op, transform, blur) {
    el.style.opacity = op.toFixed(3);
    el.style.visibility = op < .01 ? 'hidden' : 'visible';
    el.style.filter = blur > .05 ? 'blur(' + blur.toFixed(2) + 'px)' : '';
    el.style.transform = transform;
  }

  var S = 1, VW = 1600, VX0 = 0;
  function resize() {
    var w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    S = Math.max(w / 1600, h / 900); VW = w / S; VX0 = 800 - VW / 2;
    root.style.setProperty('--s', S + 'px');
    scene.style.transform = 'translate(' + (-800 * S) + 'px,' + (-450 * S) + 'px) scale(' + S + ')';
  }
  function fx(x, w, pad) { pad = pad === undefined ? 24 : pad; return Math.min(Math.max(x, VX0 + pad), VX0 + VW - w - pad); }

  function placeSign(el, q, off, fadeIn, turn) {
    var s = 1 / Math.max(.06, 1 - q);
    var x = 800 + turn * 900 + off.x * s, y = 455 + off.y * s;
    var blur = Math.max(0, s - 2.6) * 1.6;
    show(el, clamp(fadeIn) * (1 - lin(s, 5.5, 9)),
      'translate(' + x + 'px,' + y + 'px) translate(-50%,-50%) scale(' + s + ')', blur / s);
  }

  var slideManual = null, slideMix = 0, T = 0;
  function render() {
    var turn = easeIO(lin(T, 2.8, 4.3));
    placeSign(signA, easeIn(lin(T, 0, 1.65)) * .93, { x: 0, y: -70 }, 1, turn);
    placeSign(signB, mix(-1.4, .93, easeIn(lin(T, 1.5, 3.4))), { x: 0, y: -60 }, lin(T, 1.5, 1.9), turn);

    var narrow = VW < 760, tight = VW < 560;

    var wIn = easeOut(lin(T, 3.3, 4.2)), wOut = easeIn(lin(T, 6.0, 6.6));
    show(wall, wIn * (1 - wOut) * .92,
      'translate(' + (fx(1040, wall.offsetWidth) - wOut * 420 + (1 - wIn) * 260) + 'px,175px) perspective(900px) rotateY(-10deg)',
      (1 - wIn) * 6 + wOut * 8);

    var zIn = easeOut(lin(T, 3.95, 4.3)), zOut = lin(T, 5.95, 6.3), zOp = zIn * (1 - zOut);
    show(zone, zOp,
      'translate(' + (fx(170, 330) - zOut * 160) + 'px,' + (narrow ? 390 : 330) + 'px) perspective(1000px) rotateY(16deg) scale(' + (.94 + .06 * zIn) + ')',
      (1 - zIn) * 10 + zOut * 12);
    zone.style.pointerEvents = zOp > .5 ? 'auto' : 'none';

    var pOut = easeIn(lin(T, 7.35, 7.95));
    plans.classList.toggle('tight', tight);
    var pw = tight ? 440 : 692, pfit = Math.min(1, (VW - 100) / pw);
    var inPlans = T > 6.4 && T < 7.4, anyCard = 0;
    for (var i = 0; i < cards.length; i++) {
      var t0 = [6.15, 6.35, 6.75][i], k = easeOut(lin(T, t0, t0 + .3)), sc = [.78, .89, 1][i];
      var op = k * (1 - lin(T, 7.6, 7.95));
      anyCard = Math.max(anyCard, op);
      show(cards[i], op, 'perspective(1200px) rotateY(-16deg) translateY(' + (1 - k) * 30 + 'px) scale(' + sc + ')', (1 - k) * 12);
      cards[i].style.pointerEvents = inPlans ? 'auto' : 'none';
    }
    plans.style.opacity = 1;
    plans.style.visibility = anyCard < .01 ? 'hidden' : 'visible';
    plans.style.transform = 'translate(' + (fx(250, pw * pfit, 20) - pOut * 40) + 'px,' + (250 + pOut * 60 + (1 - pfit) * 120) + 'px) scale(' + pfit * (1 - pOut * .45) + ')';
    if (!inPlans) elite.classList.remove('lift');

    var oIn = easeOut(lin(T, 7.7, 8.1)), autoSlide = lin(T, 8.85, 9.3);
    if (T < 8.8) slideManual = null;
    var goal = slideManual === null ? autoSlide : slideManual;
    slideMix += (goal - slideMix) * (slideManual === null || reduce.matches ? 1 : .12);
    var sm = slideMix;
    show(s1, oIn * (1 - sm), 'translateY(-50%) scale(' + (1.25 - .25 * oIn) + ')', (1 - oIn) * 14 + sm * 10);
    show(s2, oIn * sm, 'translateY(-50%)', (1 - sm) * 10);
    s1Link.style.pointerEvents = oIn * (1 - sm) > .5 ? 'auto' : 'none';
    s2Link.style.pointerEvents = oIn * sm > .5 ? 'auto' : 'none';
    var aOp = lin(T, 8.75, 9.0);
    for (var a = 0; a < arrows.length; a++) {
      arrows[a].style.opacity = aOp;
      arrows[a].style.visibility = aOp < .01 ? 'hidden' : 'visible';
    }
    dots.style.opacity = oIn;
    dots.style.visibility = oIn < .01 ? 'hidden' : 'visible';
    dots.children[0].classList.toggle('on', sm < .5);
    dots.children[1].classList.toggle('on', sm >= .5);
  }

  /* film: every frame decoded once in a worker, kept as JPEG blobs, drawn from a small bitmap cache */
  var ctx = film.getContext('2d');
  var frames = [], cache = new Map(), loading = new Set(), fps = 25, count = 0, cur = 0, lastX = 0, dir = 1, drawn = '';
  var worker = null, workerUrl = null, dead = false;
  function want(i) {
    if (i < 0 || i >= count || !frames[i] || cache.has(i) || loading.has(i)) return;
    loading.add(i);
    createImageBitmap(frames[i]).then(function (bm) {
      loading.delete(i);
      if (dead) { bm.close(); return; }
      cache.set(i, bm);
      while (cache.size > 36) {
        var far = null;
        cache.forEach(function (_, k) { if (far === null || Math.abs(k - cur) > Math.abs(far - cur)) far = k; });
        cache.get(far).close();
        cache.delete(far);
      }
    }, function () { loading.delete(i); });
  }
  function reveal() {
    if (film.classList.contains('ready')) return;
    film.classList.add('ready');
    if (reduce.matches) plate.style.visibility = 'hidden';
  }
  film.addEventListener('transitionend', function () { plate.style.visibility = 'hidden'; }, { signal: signal });
  function draw(filmTime) {
    if (!count) return;
    var x = clamp(filmTime * fps, 0, count - 1), i0 = Math.floor(x), alpha = x - i0;
    if (x !== lastX) dir = x > lastX ? 1 : -1;
    lastX = x; cur = i0;
    for (var k = -2; k <= 6; k++) want(i0 + k * dir);
    want(i0 + 1);
    var b0 = cache.get(i0), b1 = cache.get(i0 + 1);
    if (!b0) return;
    var key = i0 + ':' + (b1 ? alpha.toFixed(3) : 'x');
    if (key === drawn) return;
    drawn = key;
    ctx.globalAlpha = 1;
    ctx.drawImage(b0, 0, 0, 1280, 720);
    if (b1 && alpha > 0) { ctx.globalAlpha = alpha; ctx.drawImage(b1, 0, 0, 1280, 720); ctx.globalAlpha = 1; }
    reveal();
  }

  var WORKER = [
    "importScripts('https://cdn.jsdelivr.net/npm/mp4box@0.5.2/dist/mp4box.all.min.js');",
    "var wait = function () { return new Promise(function (r) { setTimeout(r, 4); }); };",
    "function fail(e) { postMessage({ error: String(e) }); }",
    "onmessage = async function (ev) {",
    "  try {",
    "    var res = await fetch(ev.data); if (!res.ok) throw new Error('HTTP ' + res.status);",
    "    var buf = await res.arrayBuffer(); buf.fileStart = 0;",
    "    var file = MP4Box.createFile(), track;",
    "    file.onError = fail;",
    "    file.onReady = function (info) { track = info.videoTracks[0]; file.setExtractionOptions(track.id, null, { nbSamples: 1e6 }); file.start(); };",
    "    file.onSamples = function (id, user, samples) { decode(file, track, samples).catch(fail); };",
    "    file.appendBuffer(buf); file.flush();",
    "  } catch (e) { fail(e); }",
    "};",
    "async function decode(file, track, samples) {",
    "  var entry = file.getTrackById(track.id).mdia.minf.stbl.stsd.entries[0];",
    "  var ds = new DataStream(undefined, 0, DataStream.BIG_ENDIAN); entry.avcC.write(ds);",
    "  postMessage({ meta: true, n: samples.length, fps: samples.length / (track.duration / track.timescale) || 25 });",
    "  var index = 0, pending = 0, jobs = [];",
    "  var decoder = new VideoDecoder({ error: fail, output: function (frame) {",
    "    var i = index++, c = new OffscreenCanvas(1280, 720);",
    "    c.getContext('2d').drawImage(frame, 0, 0, 1280, 720); frame.close(); pending++;",
    "    jobs.push(c.convertToBlob({ type: 'image/jpeg', quality: .86 }).then(function (blob) { pending--; postMessage({ i: i, blob: blob }); }));",
    "  } });",
    "  decoder.configure({ codec: track.codec, codedWidth: track.video.width, codedHeight: track.video.height, description: new Uint8Array(ds.buffer, 8) });",
    "  for (var s of samples) {",
    "    while (decoder.decodeQueueSize > 8 || pending > 8) await wait();",
    "    decoder.decode(new EncodedVideoChunk({ type: s.is_sync ? 'key' : 'delta', timestamp: 1e6 * s.cts / s.timescale, duration: 1e6 * s.duration / s.timescale, data: s.data }));",
    "  }",
    "  await decoder.flush(); await Promise.all(jobs); decoder.close(); postMessage({ done: true });",
    "}"
  ].join('\n');

  function startFilm() {
    if (!('VideoDecoder' in window) || !('OffscreenCanvas' in window)) return;
    try {
      workerUrl = URL.createObjectURL(new Blob([WORKER], { type: 'text/javascript' }));
      worker = new Worker(workerUrl);
    } catch (e) { return; }
    var stop = function () { if (worker) { worker.terminate(); worker = null; } };
    worker.onmessage = function (e) {
      var d = e.data;
      if (d.meta) { count = d.n; fps = d.fps; }
      else if (d.blob) frames[d.i] = d.blob;
      else if (d.done || d.error) stop();
    };
    worker.onerror = function (e) { e.preventDefault(); stop(); };
    worker.postMessage(film.getAttribute('data-film'));
  }

  function span() { return Math.max(1, root.offsetHeight - window.innerHeight); }
  function target() { return clamp(-root.getBoundingClientRect().top / span()); }
  function goTo(p) {
    window.scrollTo({ top: root.getBoundingClientRect().top + window.scrollY + p * span(), behavior: reduce.matches ? 'auto' : 'smooth' });
  }

  var p = target(), last = 0, raf = 0;
  function tick(now) {
    var dt = Math.min(.05, last ? (now - last) / 1000 : .016);
    last = now;
    var goal = target();
    p = reduce.matches ? goal : p + (goal - p) * (1 - Math.exp(-dt * 7));
    T = p * 9.8;
    render();
    var ft = KEYS[KEYS.length - 1][1];
    for (var i = 1; i < KEYS.length; i++) {
      if (T <= KEYS[i][0]) { ft = mix(KEYS[i - 1][1], KEYS[i][1], lin(T, KEYS[i - 1][0], KEYS[i][0])); break; }
    }
    draw(ft);
    raf = requestAnimationFrame(tick);
  }

  var opt = { signal: signal };
  function hover(el, on, off) {
    el.addEventListener('pointerenter', on, opt);
    el.addEventListener('pointerleave', off, opt);
    el.addEventListener('focusin', on, opt);
    el.addEventListener('focusout', function (e) { if (!el.contains(e.relatedTarget)) off(); }, opt);
  }
  hover(zone, function () { zone.classList.add('open'); }, function () { zone.classList.remove('open'); });
  hover(elite, function () { if (T > 6.4 && T < 7.4) elite.classList.add('lift'); }, function () { elite.classList.remove('lift'); });
  $('.explore').addEventListener('click', function () { goTo(6.9 / 9.8); }, opt);
  $('.dot').addEventListener('click', function () { goTo(0); }, opt);
  $('.prev').addEventListener('click', function () { slideManual = 0; }, opt);
  $('.next').addEventListener('click', function () { slideManual = 1; }, opt);

  var ro = new ResizeObserver(resize); ro.observe(stage); resize();
  var io = new IntersectionObserver(function (entries) {
    var on = entries[entries.length - 1].isIntersecting;
    if (on && !raf) { last = 0; raf = requestAnimationFrame(tick); }
    else if (!on && raf) { cancelAnimationFrame(raf); raf = 0; }
  });
  io.observe(root);
  render();
  startFilm();

  return function cleanup() {
    dead = true;
    cancelAnimationFrame(raf); raf = 0;
    ro.disconnect(); io.disconnect();
    if (worker) worker.terminate();
    if (workerUrl) URL.revokeObjectURL(workerUrl);
    cache.forEach(function (bm) { bm.close(); });
    cache.clear(); frames.length = 0;
  };
})
/* @end flythrough */
