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

/* @section nav */
(function (root, { signal } = {}) {
  const bar = root.querySelector('.nv-bar');
  const menu = root.querySelector('.nv-menu');
  const burger = root.querySelector('.nv-burger');
  const brand = root.querySelector('.nv-brand');
  const clamp = (v) => Math.max(0, Math.min(1, v));
  let open = false;
  let raf = 0;

  function update() {
    raf = 0;
    const H = window.innerHeight;
    const p = clamp(window.scrollY / (1.2 * H));
    brand.style.opacity = String(clamp((p - 0.14) / 0.10));
    const story = document.getElementById('story');
    const light = !!story && story.getBoundingClientRect().top <= 40;
    bar.classList.toggle('is-light', light);
  }
  function schedule() { if (!raf) raf = requestAnimationFrame(update); }

  function setOpen(next) {
    open = next;
    bar.classList.toggle('is-open', open);
    menu.classList.toggle('is-open', open);
    menu.setAttribute('aria-hidden', open ? 'false' : 'true');
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    const lenis = window.__pbLenis;
    if (lenis) { open ? lenis.stop() : lenis.start(); }
  }

  burger.addEventListener('click', () => setOpen(!open), { signal });
  menu.addEventListener('click', (e) => { if (e.target.closest('[data-go]')) setOpen(false); }, { signal });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && open) setOpen(false); }, { signal });
  window.addEventListener('scroll', schedule, { passive: true, signal });
  window.addEventListener('resize', schedule, { signal });
  update();

  return function cleanup() {
    if (raf) cancelAnimationFrame(raf);
    if (open && window.__pbLenis) window.__pbLenis.start();
  };
});
/* @end nav */

/* @section hero */
(function (root, { signal } = {}) {
  const FILM = 'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261216_084447_3bbaa061-ffaa-47af-b573-8e48391b3571.mp4';
  const track = root.querySelector('.hw-track');
  const stage = root.querySelector('.hw-stage');
  const poster = root.querySelector('.hw-poster');
  const canvas = root.querySelector('.hw-canvas');
  const ctx = canvas.getContext('2d');
  const filmVideo = root.querySelector('.hw-film');
  const idleVids = Array.from(root.querySelectorAll('.hw-idle video'));
  const cue = root.querySelector('.hw-cue');
  const clamp = (v) => Math.max(0, Math.min(1, v));

  let dead = false;
  try { history.scrollRestoration = 'manual'; } catch (e) {}
  if (!window.__pbHarlowStarted) { window.__pbHarlowStarted = true; window.scrollTo(0, 0); }
  const prevBehavior = document.documentElement.style.scrollBehavior;
  document.documentElement.style.scrollBehavior = 'auto';

  /* Lenis, driven by our own rAF loop */
  let lenis = null;
  if (window.Lenis) {
    try { lenis = new window.Lenis({ lerp: 0.1, wheelMultiplier: 1 }); window.__pbLenis = lenis; } catch (e) { lenis = null; }
  }

  /* Seamless two-player loop */
  function seamless(vids, loopAt, xf) {
    const timers = [];
    let cur = 0, switching = false, running = false;
    vids.forEach((v) => { v.muted = true; });
    function park() {
      timers.splice(0).forEach(clearTimeout);
      vids.forEach((v) => { v.pause(); try { v.currentTime = 0; } catch (e) {} v.style.transition = 'none'; });
      vids[0].style.opacity = '1'; vids[0].style.zIndex = '1';
      vids[1].style.opacity = '0'; vids[1].style.zIndex = '2';
      cur = 0; switching = false;
    }
    return {
      start() { if (running) return; running = true; park(); const p = vids[0].play(); if (p && p.catch) p.catch(() => {}); },
      stop() { running = false; park(); },
      tick() {
        if (!running || switching) return;
        const a = vids[cur], b = vids[1 - cur];
        if (a.currentTime >= loopAt) {
          switching = true;
          b.style.transition = 'none'; b.style.opacity = '0'; b.style.zIndex = '2'; a.style.zIndex = '1';
          const pr = b.play(); if (pr && pr.catch) pr.catch(() => {});
          timers.push(setTimeout(() => { b.style.transition = 'opacity ' + xf + 's linear'; b.style.opacity = '1'; }, 16));
          timers.push(setTimeout(() => {
            a.pause(); try { a.currentTime = 0; } catch (e) {}
            a.style.transition = 'none'; a.style.opacity = '0'; a.style.zIndex = '2'; b.style.zIndex = '1';
            cur = 1 - cur; switching = false;
          }, xf * 1000 + 60));
        }
      },
      destroy() { running = false; timers.splice(0).forEach(clearTimeout); vids.forEach((v) => v.pause()); },
    };
  }
  const idleLoop = seamless(idleVids, 4.0, 0.2);

  /* Layout */
  let W = 0, H = 0, WALK = 0, HOLD = 0, trackTop = 0, mobile = false, lastW = -1, lastH = -1;
  let cw = 0, ch = 0, lastKey = '';
  function layout() {
    W = window.innerWidth; H = window.innerHeight; lastW = W; lastH = H;
    WALK = 1.2 * H; HOLD = 0.35 * H; mobile = W <= 767;
    track.style.height = (WALK + HOLD + 2 * H) + 'px';
    stage.style.height = H + 'px';
    trackTop = track.getBoundingClientRect().top + window.scrollY;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cw = Math.min(Math.round(W * dpr), 1920); ch = Math.max(1, Math.round(cw * H / W));
    canvas.width = cw; canvas.height = ch; lastKey = '';
  }
  layout();
  window.addEventListener('resize', () => {
    if (window.innerWidth !== lastW || Math.abs(window.innerHeight - lastH) > 120) layout();
  }, { signal });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (!dead) layout(); });

  /* Frames */
  let blobs = [], seq = [], ready = false, fallback = false;
  const bitmaps = new Map(), loading = new Set();
  let curIdx = 0;
  function evict() {
    while (bitmaps.size > 36) {
      let far = -1, fd = -1;
      bitmaps.forEach((_, k) => { const d = Math.abs(k - curIdx); if (d > fd) { fd = d; far = k; } });
      const bm = bitmaps.get(far); if (bm) bm.close(); bitmaps.delete(far);
    }
  }
  function want(i) {
    for (let j = Math.max(0, i - 3); j <= Math.min(seq.length - 1, i + 8); j++) {
      if (bitmaps.has(j) || loading.has(j)) continue;
      loading.add(j);
      createImageBitmap(blobs[seq[j]]).then((bm) => {
        loading.delete(j);
        if (dead) { bm.close(); return; }
        bitmaps.set(j, bm); lastKey = ''; evict();
      }).catch(() => loading.delete(j));
    }
  }
  function nearest(i) {
    for (let d = 0; d < 14; d++) {
      if (bitmaps.has(i - d)) return bitmaps.get(i - d);
      if (bitmaps.has(i + d)) return bitmaps.get(i + d);
    }
    return null;
  }
  function cover(bm, ax, alpha) {
    const s = Math.max(cw / bm.width, ch / bm.height);
    const dw = bm.width * s, dh = bm.height * s;
    ctx.globalAlpha = alpha;
    ctx.drawImage(bm, (cw - dw) * ax, (ch - dh) * 0.5, dw, dh);
  }
  function draw(p) {
    const n = seq.length; if (!n) return;
    const f = p * (n - 1);
    const i = Math.min(n - 1, Math.floor(f));
    const fr = i >= n - 1 ? 0 : f - i;
    curIdx = i; want(i);
    const ax = mobile ? 0.5 - 0.12 * p : 0.5;
    const key = i + ':' + fr.toFixed(3) + ':' + ax.toFixed(3) + ':' + bitmaps.size + ':' + cw + 'x' + ch;
    if (key === lastKey) return;
    const a = bitmaps.get(i) || nearest(i);
    if (!a) return;
    lastKey = key;
    cover(a, ax, 1);
    const b = fr > 0.001 ? bitmaps.get(i + 1) : null;
    if (b) cover(b, ax, fr);
    ctx.globalAlpha = 1;
  }

  async function decodeFilm() {
    if (!window.VideoDecoder || !window.EncodedVideoChunk || !window.MP4Box || !window.OffscreenCanvas) throw new Error('no webcodecs');
    const res = await fetch(FILM);
    if (!res.ok) throw new Error('fetch ' + res.status);
    const buf = await res.arrayBuffer();
    if (dead) return;
    buf.fileStart = 0;
    const wide = window.innerWidth > 1023;
    const OW = wide ? 1920 : 1280, OH = wide ? 1080 : 720;
    const oc = new OffscreenCanvas(OW, OH); const octx = oc.getContext('2d');
    const tc = new OffscreenCanvas(32, 18); const tctx = tc.getContext('2d', { willReadFrequently: true });
    const thumbs = [], blobP = [];
    const file = window.MP4Box.createFile();
    let decoder = null, total = 0, nb = 0;
    await new Promise((resolve, reject) => {
      decoder = new VideoDecoder({
        output: (frame) => {
          octx.drawImage(frame, 0, 0, OW, OH);
          tctx.drawImage(frame, 0, 0, 32, 18);
          thumbs.push(tctx.getImageData(0, 0, 32, 18).data);
          blobP.push(oc.convertToBlob({ type: 'image/jpeg', quality: 0.9 }));
          frame.close();
        },
        error: reject,
      });
      file.onError = reject;
      file.onReady = async (info) => {
        try {
          const t = info.videoTracks[0]; nb = t.nb_samples;
          const DS = window.DataStream || window.MP4Box.DataStream;
          let desc;
          const trak = file.getTrackById(t.id);
          for (const entry of trak.mdia.minf.stbl.stsd.entries) {
            const box = entry.avcC || entry.hvcC || entry.vpcC || entry.av1C;
            if (box) { const ds = new DS(undefined, 0, DS.BIG_ENDIAN); box.write(ds); desc = new Uint8Array(ds.buffer, 8); break; }
          }
          const cfg = { codec: t.codec, codedWidth: t.video.width, codedHeight: t.video.height, description: desc };
          const sup = await VideoDecoder.isConfigSupported(cfg);
          if (!sup.supported) throw new Error('codec unsupported');
          decoder.configure(cfg);
          file.setExtractionOptions(t.id, null, { nbSamples: 1000 });
          file.start();
        } catch (e) { reject(e); }
      };
      file.onSamples = (id, user, samples) => {
        try {
          for (const s of samples) {
            decoder.decode(new EncodedVideoChunk({
              type: s.is_sync ? 'key' : 'delta',
              timestamp: Math.round(1e6 * s.cts / s.timescale),
              duration: Math.round(1e6 * s.duration / s.timescale),
              data: s.data,
            }));
          }
          total += samples.length;
          if (total >= nb) decoder.flush().then(resolve, reject);
        } catch (e) { reject(e); }
      };
      file.appendBuffer(buf); file.flush();
    });
    try { decoder.close(); } catch (e) {}
    const out = await Promise.all(blobP);
    if (dead || !out.length) return;
    /* drop near-duplicate frames */
    const n = out.length, d = new Array(n).fill(0);
    for (let i = 1; i < n; i++) {
      let s = 0; const a = thumbs[i], b = thumbs[i - 1];
      for (let k = 0; k < a.length; k += 4) s += Math.abs(a[k] - b[k]) + Math.abs(a[k + 1] - b[k + 1]) + Math.abs(a[k + 2] - b[k + 2]);
      d[i] = s / (a.length / 4 * 3);
    }
    const keep = [];
    for (let i = 0; i < n; i++) {
      if (i < 2 || i >= n - 1) { keep.push(i); continue; }
      if (d[i] < 0.25 * Math.min(d[i - 1], d[i + 1])) continue;
      keep.push(i);
    }
    blobs = out; seq = keep; ready = true; lastKey = '';
  }

  function startFallback() {
    if (dead || ready) return;
    fallback = true;
    filmVideo.style.display = 'block'; filmVideo.muted = true; filmVideo.preload = 'auto'; filmVideo.load();
  }
  decodeFilm().catch((e) => { console.warn('[hero] frame decode unavailable, scrubbing the video instead:', e && e.message); startFallback(); });

  /* Chair state */
  let chairOn = false;
  function setChair(on) {
    if (on === chairOn) return;
    chairOn = on;
    stage.classList.toggle('is-chair', on);
    if (on) idleLoop.start(); else idleLoop.stop();
  }

  /* Frame loop */
  let p = 0, raf = 0;
  function tick(t) {
    if (dead) return;
    if (lenis) lenis.raf(t);
    const y = window.scrollY - trackTop;
    p = clamp(y / WALK);
    setChair(p >= 0.995 && y < WALK + HOLD + H);
    idleLoop.tick();
    const cv = 1 - clamp(p / 0.06);
    cue.style.opacity = String(cv); cue.style.visibility = cv <= 0 ? 'hidden' : 'visible';
    const ax = mobile ? 0.5 - 0.12 * p : 0.5;
    if (!ready) poster.style.objectPosition = (ax * 100).toFixed(1) + '% 50%';
    if (ready) draw(p);
    else if (fallback && filmVideo.duration && !filmVideo.seeking) {
      filmVideo.style.objectPosition = (ax * 100).toFixed(1) + '% 50%';
      const tgt = p * filmVideo.duration;
      if (Math.abs(filmVideo.currentTime - tgt) > 0.03) filmVideo.currentTime = tgt;
    }
    raf = requestAnimationFrame(tick);
  }
  raf = requestAnimationFrame(tick);

  /* Links */
  function targetY(name) {
    const abs = (el) => el ? el.getBoundingClientRect().top + window.scrollY : 0;
    if (name === 'story') return abs(document.getElementById('story'));
    if (name === 'services') return abs(document.getElementById('services'));
    if (name === 'book' || name === 'prices') return abs(document.getElementById('prices')) + (window.innerWidth <= 767 ? 0 : 0.75 * window.innerHeight);
    return 0;
  }
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('[data-go]');
    if (!a) return;
    e.preventDefault();
    const y = targetY(a.getAttribute('data-go'));
    if (lenis) lenis.scrollTo(y, { duration: 2.2, easing: (t) => 1 - Math.pow(1 - t, 4), force: true });
    else window.scrollTo({ top: y, behavior: 'smooth' });
  }, { signal });

  return function cleanup() {
    dead = true;
    cancelAnimationFrame(raf);
    idleLoop.destroy();
    bitmaps.forEach((bm) => bm.close()); bitmaps.clear();
    if (lenis) { lenis.destroy(); if (window.__pbLenis === lenis) window.__pbLenis = null; }
    document.documentElement.style.scrollBehavior = prevBehavior;
  };
});
/* @end hero */

/* @section story */
(function (root, { signal } = {}) {
  const loops = Array.from(root.querySelectorAll('.st-loop'));
  const card = root.querySelector('.st-card');
  const timers = [];
  let cur = 0, switching = false, running = false, raf = 0;
  loops.forEach((v) => { v.muted = true; });

  function park() {
    timers.splice(0).forEach(clearTimeout);
    loops.forEach((v) => { v.pause(); try { v.currentTime = 0; } catch (e) {} v.style.transition = 'none'; });
    loops[0].style.opacity = '1'; loops[0].style.zIndex = '1';
    loops[1].style.opacity = '0'; loops[1].style.zIndex = '2';
    cur = 0; switching = false;
  }
  function tick() {
    if (!running) return;
    if (!switching) {
      const a = loops[cur], b = loops[1 - cur];
      if (a.currentTime >= 4.0) {
        switching = true;
        b.style.transition = 'none'; b.style.opacity = '0'; b.style.zIndex = '2'; a.style.zIndex = '1';
        const pr = b.play(); if (pr && pr.catch) pr.catch(() => {});
        timers.push(setTimeout(() => { b.style.transition = 'opacity .2s linear'; b.style.opacity = '1'; }, 16));
        timers.push(setTimeout(() => {
          a.pause(); try { a.currentTime = 0; } catch (e) {}
          a.style.transition = 'none'; a.style.opacity = '0'; a.style.zIndex = '2'; b.style.zIndex = '1';
          cur = 1 - cur; switching = false;
        }, 260));
      }
    }
    raf = requestAnimationFrame(tick);
  }
  function start() {
    if (running) return; running = true; park();
    const pr = loops[0].play(); if (pr && pr.catch) pr.catch(() => {});
    raf = requestAnimationFrame(tick);
  }
  function stop() { running = false; cancelAnimationFrame(raf); park(); }

  /* Text reveals (content stays visible without JS) */
  root.classList.add('hs-reveal-on');
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
  }, { threshold: 0.2 });
  root.querySelectorAll('[data-reveal]').forEach((el) => io.observe(el));

  const vis = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) start(); else stop(); });
  }, { threshold: 0.05 });
  vis.observe(card);

  return function cleanup() {
    io.disconnect(); vis.disconnect();
    running = false; cancelAnimationFrame(raf);
    timers.splice(0).forEach(clearTimeout);
    loops.forEach((v) => v.pause());
    root.classList.remove('hs-reveal-on');
  };
});
/* @end story */

/* @section services */
(function (root, { signal } = {}) {
  const cards = Array.from(root.querySelectorAll('.sv-card'));
  const clamp = (v) => Math.max(0, Math.min(1, v));
  const ease = (t) => 1 - Math.pow(1 - t, 3);
  let raf = 0;
  function unit(W) { return W <= 767 ? W / 420 : W <= 1023 ? W / 1000 : W / 1440; }
  function update() {
    raf = 0;
    const H = window.innerHeight, W = window.innerWidth, u = unit(W), mob = W <= 767;
    cards.forEach((card, i) => {
      const r = card.getBoundingClientRect();
      const stagger = mob ? (i % 2) * 0.08 : i * 0.07;
      const q = ease(clamp((H - r.top) / (0.6 * H) - stagger));
      card.firstElementChild.style.transform = 'translate3d(0,' + ((1 - q) * 160 * u).toFixed(2) + 'px,0)';
      const k = clamp((H - r.top) / (H + r.height));
      const img = card.querySelector('.sv-img');
      img.style.transform = 'translate3d(0,' + ((0.5 - k) * 0.1 * r.height).toFixed(2) + 'px,0) scale(1.08)';
    });
  }
  function schedule() { if (!raf) raf = requestAnimationFrame(update); }
  window.addEventListener('scroll', schedule, { passive: true, signal });
  window.addEventListener('resize', schedule, { signal });
  update();
  return function cleanup() { if (raf) cancelAnimationFrame(raf); };
});
/* @end services */

/* @section prices */
(function (root, { signal } = {}) {
  const track = root.querySelector('.pr-track');
  const cols = Array.from(root.querySelectorAll('.pr-col')).map((col) => ({
    col,
    lcd: col.querySelector('.pr-lcd'),
    receipt: col.querySelector('.pr-receipt'),
    lines: Array.from(col.querySelectorAll('.pr-line')),
  }));
  const OFFS = [0, 0.04, 0.12];
  const clamp = (v) => Math.max(0, Math.min(1, v));
  let raf = 0;

  function layout() {
    const H = window.innerHeight;
    track.style.height = window.innerWidth <= 767 ? 'auto' : (H + 0.75 * H) + 'px';
    update();
  }
  function update() {
    raf = 0;
    const H = window.innerHeight, mob = window.innerWidth <= 767;
    const PR = 0.75 * H;
    const top = track.getBoundingClientRect().top + window.scrollY;
    cols.forEach((c, i) => {
      let pr;
      if (mob) pr = clamp((0.92 * H - c.col.getBoundingClientRect().top) / (0.55 * H));
      else pr = clamp(((window.scrollY - top) / PR - OFFS[i]) / 0.88);
      c.receipt.style.clipPath = 'inset(0 0 ' + ((1 - pr) * 100).toFixed(2) + '% 0)';
      c.receipt.style.transform = 'translateY(' + ((pr - 1) * 8).toFixed(2) + 'px)';
      const shown = c.receipt.offsetHeight * pr;
      let sum = 0, total = null;
      c.lines.forEach((l) => {
        const done = l.offsetTop + l.offsetHeight <= shown + 0.5;
        if (!done) return;
        if (l.hasAttribute('data-total')) total = Number(l.getAttribute('data-total'));
        else sum += Number(l.getAttribute('data-price'));
      });
      c.lcd.textContent = '$' + (total !== null ? total : sum).toFixed(2);
    });
  }
  function schedule() { if (!raf) raf = requestAnimationFrame(update); }

  root.classList.add('hs-reveal-on');
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
  }, { threshold: 0.2 });
  root.querySelectorAll('[data-reveal]').forEach((el) => io.observe(el));

  window.addEventListener('scroll', schedule, { passive: true, signal });
  window.addEventListener('resize', layout, { signal });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(schedule);
  layout();

  return function cleanup() {
    if (raf) cancelAnimationFrame(raf);
    io.disconnect();
    root.classList.remove('hs-reveal-on');
  };
});
/* @end prices */
