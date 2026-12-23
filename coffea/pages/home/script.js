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

/* @section story */
(function (root, { signal } = {}) {
  var win = window;
  var $ = function (s) { return root.querySelector(s); };
  var FILM = 'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261214_021608_416de1ca-618e-4b4f-9c7c-067d1033ba79.mp4';
  var FA = 50, FB = 104, FP = 178, LAST_DEFAULT = 249;
  var reduce = win.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var stage = $('#stage'), film = $('#film'), cf = $('#cf'), fdf = $('#fdf');
  var s1stage = $('#s1stage'), still1 = $('#still1'), loop1 = $('#loop1'), fd1 = $('#fd1'), word = $('#word');
  var still2 = $('#still2'), sipwrap = $('#sipwrap'), still3 = $('#still3'), loop3 = $('#loop3'), fd3 = $('#fd3');
  var shop = $('#shop'), shopimg = $('#shopimg'), fd4 = $('#fd4');
  var f1 = $('#f1'), f2 = $('#f2'), f3 = $('#f3'), f3n = f3;
  var ctx = cf.getContext('2d');

  var cl = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var cl01 = function (v) { return cl(v, 0, 1); };
  var seg = function (v, a, b) { return cl01((v - a) / (b - a)); };
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var eio = function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  var eoc = function (t) { return 1 - Math.pow(1 - t, 3); };

  var dead = false, raf = 0, timers = [];
  var W = 0, H = 0, MOB = false, dpr = 1, R = {};
  var WALL = { s1: '#ECE1D5', s3: '#E2D2BF', s4: '#F1E7DD' };

  /* ---------- placement ---------- */
  function rect(key) {
    var x, y, w, h;
    if (!MOB) {
      var s = Math.max(W / 1920, H / 1080);
      if (key === 's4') s *= 1.12;
      w = 1920 * s; h = 1080 * s; x = (W - w) / 2; y = (H - h) / 2;
    } else {
      h = Math.max(H * .58, W * 1.2 * 9 / 16); w = h * 16 / 9;
      var f = { s1: .5, s2: .64, s3: .5, s4: .5 }[key] || .5;
      x = cl(W * .5 - f * w, W - w, 0); y = H - h;
    }
    x -= w * .014; y -= h * .014; w *= 1.028; h *= 1.028;
    return { x: x, y: y, w: w, h: h };
  }
  function place(el, r) {
    el.style.left = r.x + 'px'; el.style.top = r.y + 'px';
    el.style.width = r.w + 'px'; el.style.height = r.h + 'px';
  }
  function wallFade(el, r, color) {
    if (!MOB) { el.style.background = ''; return; }
    el.style.top = (r.y - 2) + 'px'; el.style.height = (r.h * .3) + 'px';
    el.style.background = 'linear-gradient(' + color + ',' + color.replace('rgb(', 'rgba(').replace(')', ',0)') + ')';
  }
  function hexToRgb(h) { var n = parseInt(h.slice(1), 16); return 'rgb(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ')'; }

  var dirty = true;
  function layout() {
    W = win.innerWidth; H = win.innerHeight;
    MOB = W <= 820 || W / H < 1;
    dpr = Math.min(win.devicePixelRatio || 1, 1.5);
    R.s1 = rect('s1'); R.s2 = rect('s2'); R.s3 = rect('s3'); R.s4 = rect('s4'); R.f = R.s1;
    cf.width = Math.round(W * dpr); cf.height = Math.round(H * dpr);
    place(still1, R.s1); place(loop1, R.s1); place(word, R.s1);
    word.style.setProperty('--ww', R.s1.w + 'px'); word.style.setProperty('--wh', R.s1.h + 'px');
    place(still2, R.s2); place(still3, R.s3); place(loop3, R.s3); place(shopimg, R.s4);
    wallFade(fd1, R.s1, hexToRgb(WALL.s1));
    wallFade(fd3, R.s3, hexToRgb(WALL.s3));
    wallFade(fd4, R.s4, hexToRgb(WALL.s4));
    stage.style.background = MOB ? WALL.s1 : '';
    shop.style.background = MOB ? WALL.s4 : '';
    dirty = true; lastKey = '';
  }

  /* ---------- film frame cache (WebCodecs in a worker) ---------- */
  var frames = [], nDec = 0, nF = 0, doneDec = false, bmps = new Map(), making = {};
  var worker = null, workerUrl = '';
  var supported = typeof win.VideoDecoder !== 'undefined' && typeof win.Worker !== 'undefined' &&
    typeof win.OffscreenCanvas !== 'undefined' && typeof win.createImageBitmap === 'function';
  var noFilm = reduce || !supported;

  function filmWorker() {
    self.onmessage = function (e) { run(e.data.url).catch(function (err) { self.postMessage({ error: String(err && err.message || err) }); }); };
    async function run(url) {
      importScripts('https://unpkg.com/mp4box@0.5.2/dist/mp4box.all.min.js');
      var res = await fetch(url, { mode: 'cors' });
      if (!res.ok) throw new Error('film ' + res.status);
      var buf = await res.arrayBuffer(); buf.fileStart = 0;
      var file = MP4Box.createFile(), track = null, samples = [], description = null;
      file.onError = function (er) { throw new Error('mp4 ' + er); };
      file.onReady = function (info) {
        track = info.videoTracks[0];
        var entry = file.getTrackById(track.id).mdia.minf.stbl.stsd.entries[0];
        var box = entry.avcC || entry.hvcC;
        var ds = new DataStream(undefined, 0, DataStream.BIG_ENDIAN);
        box.write(ds);
        description = new Uint8Array(ds.buffer, 8);
        file.setExtractionOptions(track.id, null, { nbSamples: 100000 });
        file.start();
      };
      file.onSamples = function (id, user, s) { samples = samples.concat(s); };
      file.appendBuffer(buf); file.flush();
      if (!track) throw new Error('no track');
      var canvas = new OffscreenCanvas(1600, 900), c = canvas.getContext('2d'), jobs = [];
      var decoder = new VideoDecoder({
        output: function (frame) {
          var i = Math.round(frame.timestamp / 1e6 * 25);
          c.drawImage(frame, 0, 0, 1600, 900); frame.close();
          jobs.push(canvas.convertToBlob({ type: 'image/jpeg', quality: .88 }).then(function (b) { self.postMessage({ i: i, blob: b }); }));
        },
        error: function (er) { self.postMessage({ error: String(er && er.message || er) }); }
      });
      decoder.configure({ codec: track.codec, codedWidth: track.video.width, codedHeight: track.video.height, description: description });
      for (var k = 0; k < samples.length; k++) {
        var s = samples[k];
        decoder.decode(new EncodedVideoChunk({ type: s.is_sync ? 'key' : 'delta', timestamp: 1e6 * s.cts / s.timescale, duration: 1e6 * s.duration / s.timescale, data: s.data }));
      }
      await decoder.flush();
      await Promise.all(jobs);
      self.postMessage({ done: true });
    }
  }

  function startFilm() {
    if (noFilm) return;
    try {
      workerUrl = URL.createObjectURL(new Blob(['(' + filmWorker.toString() + ')()'], { type: 'text/javascript' }));
      worker = new Worker(workerUrl);
      worker.onmessage = function (e) {
        var d = e.data;
        if (dead) return;
        if (d.error) { if (nDec <= FB + 10) noFilm = true; return; }
        if (d.done) { doneDec = true; return; }
        if (!frames[d.i]) nDec++;
        frames[d.i] = d.blob; if (d.i + 1 > nF) nF = d.i + 1;
        dirty = true;
      };
      worker.onerror = function () { if (nDec <= FB + 10) noFilm = true; };
      worker.postMessage({ url: FILM });
    } catch (err) { noFilm = true; }
  }

  function want(i) {
    if (i < 0 || !frames[i] || bmps.has(i) || making[i]) return;
    making[i] = 1;
    createImageBitmap(frames[i]).then(function (b) {
      delete making[i];
      if (dead) { b.close(); return; }
      bmps.set(i, b);
      while (bmps.size > 40) { var k = bmps.keys().next().value; bmps.get(k).close(); bmps.delete(k); }
      dirty = true;
    }, function () { delete making[i]; });
  }
  function getFrame(i, dir) {
    for (var n = 1; n <= 6; n++) want(i + dir * n);
    want(i);
    for (var k = 0; k <= 30; k++) {
      var j = i - k; if (j < 0) break;
      var b = bmps.get(j);
      if (b) { bmps.delete(j); bmps.set(j, b); return b; }
      want(j);
    }
    return null;
  }
  function sampleWall() {
    var cw = cf.width, ch = cf.height;
    var y = cl(Math.round((R.f.y + R.f.h * .07) * dpr), 0, ch - 1);
    var seg10 = Math.max(1, Math.round(R.f.w * .1 * dpr)), r = 0, g = 0, b = 0, n = 0;
    [R.f.x * dpr, (R.f.x + R.f.w * .9) * dpr].forEach(function (x0) {
      x0 = cl(Math.round(x0), 0, cw - 1);
      var w = Math.max(1, Math.min(seg10, cw - x0));
      var d = ctx.getImageData(x0, y, w, 1).data;
      for (var p = 0; p < d.length; p += 8) { r += d[p]; g += d[p + 1]; b += d[p + 2]; n++; }
    });
    if (!n) return;
    r = Math.round(r / n); g = Math.round(g / n); b = Math.round(b / n);
    film.style.background = 'rgb(' + r + ',' + g + ',' + b + ')';
    fdf.style.top = (R.f.y - 2) + 'px'; fdf.style.height = (R.f.h * .3) + 'px';
    fdf.style.background = 'linear-gradient(rgb(' + r + ',' + g + ',' + b + '),rgba(' + r + ',' + g + ',' + b + ',0))';
  }
  var drawnIdx = -1;
  function draw(idx, dir) {
    var b = getFrame(idx, dir);
    if (!b) return;
    ctx.clearRect(0, 0, cf.width, cf.height);
    ctx.drawImage(b, R.f.x * dpr, R.f.y * dpr, R.f.w * dpr, R.f.h * dpr);
    if (MOB) { try { sampleWall(); } catch (e) { } }
    drawnIdx = idx; dirty = false;
  }

  /* ---------- state ---------- */
  var tPour = 0, lastT = 0, lastIdx = 0, shopIn = false, dF = 0, sy = 0, sipOn = false, lastKey = '';
  var wasDz = -1, t0 = performance.now(), rvDone = false;
  var heroKids = [].slice.call(f1.children), pourKids = [].slice.call(f2.children), sipKids = [].slice.call(f3n.children);
  var navKids = heroKids.concat(pourKids, sipKids);
  var vis = function (el, o) { var s = String(o); if (el.style.opacity !== s) el.style.opacity = s; };
  var play = function (v) { var p = v.play(); if (p && p.catch) p.catch(function () { }); };

  function tick(now) {
    if (dead) return;
    raf = win.requestAnimationFrame(tick);
    var dt = Math.min(.1, (now - lastT) / 1000 || 0); lastT = now;
    if (lenis) lenis.raf(now);
    var rr = root.getBoundingClientRect();
    sy = -rr.top;
    var E = H * .45, S = H * .55;
    var p1 = cl01(sy / E);
    var arrive = cl01(1 - (H + E - sy) / H);
    var s3Top = 2 * H + E - sy;
    var q = cl01(1 - s3Top / H), p3 = cl01(-s3Top / S);

    if (arrive > .985) tPour = Math.min(1, tPour + dt / 2.4); else tPour = Math.max(0, tPour - dt / .9);
    var fPour = (arrive < .985 && tPour === 0) ? lerp(FA, FB, eio(arrive)) : FB + tPour * (FP - FB);
    var last = doneDec && nF ? nF - 1 : LAST_DEFAULT;
    var fFrame = arrive <= 0 ? p1 * FA : q > 0 ? lerp(fPour, last, eio(q)) : fPour;
    dF = fFrame;

    var live = !noFilm && nDec > FB + 10;
    var idle = noFilm ? true : (p1 < .004 || !live);
    var docked3 = noFilm ? q > .995 : (live && q > .995 && nF > 245);
    var onScreen = rr.bottom > 0 && rr.top < H;

    /* hero layer, pinned until the explode is done, then scrolls away with the stage */
    var heroOp = noFilm ? 1 - seg(arrive, .3, .8) : (idle ? 1 : 0);
    if (docked3) heroOp = 0;
    vis(still1, heroOp); vis(fd1, heroOp);
    if (!reduce) { vis(loop1, heroOp); if (heroOp > 0 && onScreen) { if (loop1.paused) play(loop1); } else if (!loop1.paused) loop1.pause(); }
    else loop1.style.display = 'none';
    s1stage.style.transform = sy > E ? 'translateY(' + (-(sy - E)) + 'px)' : '';
    vis(still2, noFilm ? (docked3 ? 0 : seg(arrive, .4, .9)) : 0);

    /* the word */
    var ew = eoc(seg(p1, .30, 1));
    word.style.transform = 'translateY(' + ((1 - ew) * H * .55) + 'px)';
    vis(word, seg(p1, .30, .62));

    /* the film */
    var filmOn = !noFilm && !idle && !docked3;
    vis(cf, filmOn ? 1 : 0);
    film.style.visibility = filmOn ? 'visible' : 'hidden';
    if (filmOn) {
      var idx = cl(Math.round(fFrame), 0, last);
      var dir = idx >= lastIdx ? 1 : -1;
      if (idx !== drawnIdx || dirty) draw(idx, dir);
      lastIdx = idx;
    }

    /* sip scene, shown only once the film has docked on its last frame */
    var sipVis = docked3 ? 1 : 0;
    vis(still3, sipVis);
    if (!reduce) {
      vis(loop3, sipVis); vis(fd3, sipVis);
      if (docked3 && onScreen && p3 < .98) { if (!sipOn) { loop3.currentTime = 0; play(loop3); sipOn = true; } }
      else if (sipOn) { loop3.pause(); sipOn = false; }
    } else { loop3.style.display = 'none'; vis(fd3, sipVis); }
    var sbg = MOB && docked3 ? WALL.s3 : '';
    if (sipwrap.style.background !== sbg) sipwrap.style.background = sbg;
    var sTop = Math.max(0, s3Top);
    f3n.style.transform = sTop ? 'translateY(' + sTop + 'px)' : '';
    f3n.style.marginTop = (-seg(p3, 0, .6) * H * .3) + 'px';

    /* dissolve into the shop */
    var dz = eio(seg(p3, .12, .78));
    if (dz !== wasDz) {
      wasDz = dz;
      sipwrap.style.opacity = String(1 - dz * .999);
      sipwrap.style.filter = dz > 0 ? 'blur(' + (dz * 9) + 'px)' : '';
      shop.style.opacity = String(dz);
      shopimg.style.filter = dz < .999 ? 'blur(' + ((1 - dz) * 10) + 'px)' : '';
      shopimg.style.transform = dz < .999 ? 'scale(' + (1 + (1 - dz) * .04) + ')' : '';
    }
    if (!shopIn && p3 > .55) { shopIn = true; shop.classList.add('in', 'live'); }
    else if (shopIn && p3 < .35) { shopIn = false; shop.classList.remove('in', 'live'); }

    /* text entrance is over: drop the entrance classes, then blur headlines out under the nav */
    if (!rvDone && now - 0 > 0 && performance.now() - t0 > 2300) {
      rvDone = true;
      [].slice.call(root.querySelectorAll('.rv')).forEach(function (el) { el.classList.remove('rv'); el.style.transitionDelay = ''; });
    }
    if (rvDone) {
      var a, b;
      if (MOB) { a = 22; b = 74; }
      else { a = H * 80 / 900 * .9 - Math.max(70, H * .13) * .35; b = H * 80 / 900 * .9 + Math.max(70, H * .13); }
      for (var i = 0; i < navKids.length; i++) {
        var el = navKids[i], top = el.getBoundingClientRect().top, o = seg(top, a, b);
        if (o >= 1) { if (el.style.opacity !== '' || el.style.filter !== '') { el.style.opacity = ''; el.style.filter = ''; } }
        else { el.style.opacity = String(o); el.style.filter = 'blur(' + ((1 - o) * 9) + 'px)'; }
      }
    }
  }

  /* ---------- scrolling ---------- */
  var lenis = null;
  if (!reduce && typeof win.Lenis === 'function') {
    try {
      lenis = new win.Lenis({ duration: 1.25, easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); }, smoothWheel: true, autoRaf: false });
    } catch (e) { lenis = null; }
  }
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href^="#s"]') : null;
    if (!a) return;
    var target = document.querySelector(a.getAttribute('href'));
    if (!target) return;
    e.preventDefault();
    if (lenis) lenis.scrollTo(target, { duration: 1.6 });
    else target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  }, { signal: signal });

  /* ---------- entrance ---------- */
  root.classList.add('js');
  function go() {
    if (dead || root.classList.contains('go')) return;
    [].slice.call(f1.querySelectorAll('.rv')).forEach(function (el, i) { el.style.transitionDelay = (.15 + i * .08) + 's'; });
    root.classList.add('go');
  }
  function kick() { win.requestAnimationFrame(function () { win.requestAnimationFrame(go); }); }
  if (document.readyState === 'complete') kick(); else win.addEventListener('load', kick, { once: true, signal: signal });
  timers.push(win.setTimeout(go, 2500));

  win.addEventListener('resize', layout, { signal: signal });
  layout();
  startFilm();
  win.__s = function () { return { sy: sy, nFrames: nF, tPour: tPour, shopIn: shopIn, dF: dF }; };
  win.__lenis = lenis;
  raf = win.requestAnimationFrame(tick);

  return function cleanup() {
    dead = true;
    win.cancelAnimationFrame(raf);
    timers.forEach(win.clearTimeout);
    if (worker) { worker.terminate(); worker = null; }
    if (workerUrl) URL.revokeObjectURL(workerUrl);
    bmps.forEach(function (b) { b.close(); }); bmps.clear();
    if (lenis) lenis.destroy();
    try { loop1.pause(); loop3.pause(); } catch (e) { }
    root.classList.remove('js', 'go');
    delete win.__s; delete win.__lenis;
  };
})
/* @end story */
