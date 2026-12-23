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
  var q = function (s) { return root.querySelector(s); };
  var clamp = function (v, a, b) { return Math.min(b === undefined ? 1 : b, Math.max(a || 0, v)); };
  var reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var mqSmall = matchMedia('(max-width: 820px), (orientation: portrait)');
  var plate = q('#heroPlate'), cv = q('#heroCv'), video = q('#heroVid'), cells = q('#cells'), scrimL = q('.scrimL');
  var copyA = q('.copyA'), copyB = q('.copyB');
  var ctx = cv.getContext('2d'), cctx = cells.getContext('2d');
  var disposed = false, raf = 0, timeouts = [];
  var later = function (fn, ms) { var id = setTimeout(fn, ms); timeouts.push(id); return id; };

  var htmlEl = document.documentElement;
  var oldBehavior = htmlEl.style.scrollBehavior;
  htmlEl.style.scrollBehavior = 'auto';
  if (!window.__saltInit) {
    window.__saltInit = true;
    try { history.scrollRestoration = 'manual'; } catch (e) {}
    window.scrollTo(0, 0);
  }
  window.addEventListener('beforeunload', function () { window.scrollTo(0, 0); }, { signal: signal });

  var lenis = null;
  var startLenis = function () {
    if (lenis || reduced || disposed || !window.Lenis) return;
    lenis = new window.Lenis({ lerp: .09, wheelMultiplier: 1 });
    window.__saltLenis = lenis;
  };
  startLenis();
  window.addEventListener('load', startLenis, { signal: signal });

  /* character blur text */
  var originals = [];
  var split = function (block) {
    var lines = Array.prototype.slice.call(block.querySelectorAll('.hl'));
    var heading = block.querySelector('.split');
    heading.setAttribute('aria-label', lines.map(function (l) { return l.textContent; }).join(' '));
    return lines.map(function (line) {
      var text = line.textContent;
      originals.push([line, text]);
      line.textContent = '';
      line.setAttribute('aria-hidden', 'true');
      var chars = [];
      var add = function (parent, c) {
        var s = document.createElement('span');
        s.className = 'ch';
        s.textContent = c;
        parent.appendChild(s);
        chars.push(s);
      };
      text.split(/( )/).forEach(function (part) {
        if (!part) return;
        if (part === ' ') return add(line, ' ');
        var w = document.createElement('span');
        w.className = 'wd';
        line.appendChild(w);
        Array.from(part).forEach(function (c) { add(w, c); });
      });
      return chars;
    });
  };
  var makeBlock = function (el) {
    return { el: el, lines: split(el), fades: Array.prototype.slice.call(el.querySelectorAll('.fadeup')), timers: [], on: false };
  };
  var A = makeBlock(copyA), B = makeBlock(copyB);
  var charsIn = function (b, on) {
    if (b.on === on) return;
    b.on = on;
    b.timers.forEach(clearTimeout);
    b.timers = [];
    b.lines.forEach(function (chars, li) {
      chars.forEach(function (c, i) {
        if (!on) return c.classList.remove('in');
        b.timers.push(setTimeout(function () { c.classList.add('in'); }, li * 30 + i * 8));
      });
    });
    b.fades.forEach(function (f, k) {
      if (!on) return f.classList.remove('in');
      b.timers.push(setTimeout(function () { f.classList.add('in'); }, 120 + k * 120));
    });
  };
  root.classList.add('js');

  /* load reveal: staggered vertical bars */
  var introDone = false;
  if (reduced) {
    cells.style.display = 'none';
    introDone = true;
  } else {
    var W = window.innerWidth, H = window.innerHeight;
    cells.width = W; cells.height = H;
    var GC = mqSmall.matches ? 5 : 10, STAG = mqSmall.matches ? 90 : 52, BAR = 280, DUR = (GC - 1) * STAG + BAR;
    var drawCells = function (ms) {
      cctx.clearRect(0, 0, W, H);
      cctx.fillStyle = '#F4EDE4';
      for (var c = 0; c < GC; c++) {
        var p = .5 - .5 * Math.cos(Math.PI * clamp((ms - c * STAG) / BAR));
        if (p >= 1) continue;
        var x0 = Math.round(c * W / GC), x1 = Math.round((c + 1) * W / GC), y0 = Math.round(p * H);
        cctx.fillRect(x0, y0, x1 - x0, H - y0);
      }
    };
    drawCells(0);
    var started = false;
    var begin = function () {
      if (started || disposed) return;
      started = true;
      later(function () {
        var t0 = performance.now();
        var step = function (now) {
          if (disposed) return;
          var ms = now - t0;
          drawCells(ms);
          if (ms < DUR) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      }, 150);
      later(function () { introDone = true; }, 150 + DUR - 250);
      later(function () { cells.style.display = 'none'; }, 150 + DUR + 100);
    };
    if (plate.complete && plate.naturalWidth) begin();
    else plate.addEventListener('load', begin, { signal: signal });
    later(begin, 2500);
  }

  /* build clip: decode in workers, cache bitmaps */
  var SMALL = mqSmall.matches;
  var build = { slots: [], avail: 0, done: false };
  var cache = new Map(), inflight = new Set(), CAP = SMALL ? 48 : 96, onScreen = [-1, -1];
  var worker = null, workerUrl = '', fallback = false;

  var encoderMain = function () {
    var canvas = null, chain = Promise.resolve();
    onmessage = function (e) {
      var d = e.data;
      chain = chain.then(function () {
        if (!canvas) canvas = new OffscreenCanvas(d.W, d.H);
        canvas.getContext('2d').drawImage(d.bmp, 0, 0, d.W, d.H);
        d.bmp.close();
        return canvas.convertToBlob({ type: 'image/jpeg', quality: .88 }).then(function (blob) { postMessage({ i: d.i, blob: blob }); });
      }).catch(function (err) { postMessage({ err: String(err) }); });
    };
  };
  var decoderMain = function () {
    onmessage = async function (e) {
      var cfg = e.data, encs = [], pending = 0, n = 0, failed = null;
      var sleep = function () { return new Promise(function (r) { setTimeout(r, 4); }); };
      try {
        importScripts('https://unpkg.com/mp4box@0.5.2/dist/mp4box.all.min.js');
        var url = URL.createObjectURL(new Blob([cfg.encoder], { type: 'text/javascript' }));
        for (var k = 0; k < 4; k++) {
          var w = new Worker(url);
          w.onmessage = function (m) {
            if (m.data.err) { failed = m.data.err; return; }
            pending--;
            postMessage(m.data);
          };
          w.onerror = function () { failed = 'encoder'; };
          encs.push(w);
        }
        var res = await fetch(cfg.url, { mode: 'cors' });
        if (!res.ok) throw new Error('fetch ' + res.status);
        var buf = await res.arrayBuffer();
        buf.fileStart = 0;
        var file = MP4Box.createFile(), track = null, samples = [];
        file.onReady = function (info) {
          track = info.videoTracks[0];
          file.setExtractionOptions(track.id, null, { nbSamples: 1000 });
          file.start();
        };
        file.onSamples = function (id, user, list) { samples.push.apply(samples, list); };
        file.onError = function (err) { failed = String(err); };
        file.appendBuffer(buf);
        file.flush();
        if (!track || !samples.length) throw new Error('demux');
        var entry = file.getTrackById(track.id).mdia.minf.stbl.stsd.entries[0];
        var box = entry.avcC || entry.hvcC || entry.vpcC || entry.av1C;
        var ds = new DataStream(undefined, 0, DataStream.BIG_ENDIAN);
        box.write(ds);
        var dec = new VideoDecoder({
          output: function (frame) {
            var i = n++;
            pending++;
            createImageBitmap(frame).then(function (bmp) {
              frame.close();
              encs[i % 4].postMessage({ i: i, bmp: bmp, W: cfg.W, H: cfg.H }, [bmp]);
            }).catch(function (err) { frame.close(); failed = String(err); });
          },
          error: function (err) { failed = String(err); }
        });
        dec.configure({ codec: track.codec, codedWidth: track.video.width, codedHeight: track.video.height, description: new Uint8Array(ds.buffer, 8) });
        for (var s = 0; s < samples.length; s++) {
          while (!failed && (pending > 16 || dec.decodeQueueSize > 6)) await sleep();
          if (failed) throw new Error(failed);
          var x = samples[s];
          dec.decode(new EncodedVideoChunk({ type: x.is_sync ? 'key' : 'delta', timestamp: Math.round(x.cts * 1e6 / x.timescale), duration: Math.round(x.duration * 1e6 / x.timescale), data: x.data }));
        }
        await dec.flush();
        while (!failed && pending > 0) await sleep();
        postMessage({ done: true });
      } catch (err) {
        postMessage({ err: String(err) });
      }
    };
  };

  var useFallback = function () {
    if (fallback || disposed) return;
    fallback = true;
    video.preload = 'auto';
    video.load();
  };
  var startWorker = function () {
    if (!window.VideoDecoder || !window.Worker || !window.OffscreenCanvas) return useFallback();
    try {
      workerUrl = URL.createObjectURL(new Blob(['(' + decoderMain.toString() + ')()'], { type: 'text/javascript' }));
      worker = new Worker(workerUrl);
    } catch (e) { return useFallback(); }
    worker.onmessage = function (e) {
      var d = e.data;
      if (d.blob) {
        build.slots[d.i] = d.blob;
        while (build.slots[build.avail]) build.avail++;
      } else {
        build.done = true;
        if (d.err && build.avail < 5) useFallback();
        worker.terminate();
      }
    };
    worker.onerror = function () { build.done = true; if (build.avail < 5) useFallback(); };
    worker.postMessage({ url: video.getAttribute('src'), W: SMALL ? 1280 : 1600, H: SMALL ? 720 : 900, encoder: '(' + encoderMain.toString() + ')()' });
  };
  startWorker();

  var pump = function (shown, target) {
    var want = [], seen = new Set();
    var add = function (i) {
      if (i >= 0 && i < 250 && !seen.has(i) && want.length < CAP - 4) { seen.add(i); want.push(i); }
    };
    var dir = target >= shown ? 1 : -1, i;
    add(shown); add(shown + 1);
    for (i = shown; i !== target; i += dir) add(i);
    add(target);
    var ahead = SMALL ? 16 : 30;
    for (i = 1; i <= ahead; i++) add(target + dir * i);
    for (i = 1; i <= 3; i++) add(shown - dir * i);
    if (build.avail >= 60 && shown < 2) for (i = 0; i < 60; i++) add(i);
    for (i = want.length - 1; i >= 0; i--) {
      var hit = cache.get(want[i]);
      if (hit) { cache.delete(want[i]); cache.set(want[i], hit); }
    }
    want.some(function (idx) {
      if (inflight.size >= 6) return true;
      if (cache.has(idx) || inflight.has(idx) || !build.slots[idx]) return false;
      inflight.add(idx);
      createImageBitmap(build.slots[idx]).then(function (bmp) {
        inflight.delete(idx);
        if (disposed) return bmp.close();
        cache.set(idx, bmp);
        var keys = Array.from(cache.keys());
        for (var k = 0; k < keys.length && cache.size > CAP; k++) {
          if (onScreen.indexOf(keys[k]) >= 0) continue;
          cache.get(keys[k]).close();
          cache.delete(keys[k]);
        }
      }, function () { inflight.delete(idx); });
      return false;
    });
  };

  var tShow = 0, last = 0, drawKey = '', drawn = false;
  var frame = function (now) {
    var dt = clamp((now - last) / 1000, 0, .05);
    last = now;
    var rect = root.getBoundingClientRect();
    if (rect.bottom < -50) return;
    var heroP = clamp(clamp(-rect.top / Math.max(1, rect.height - window.innerHeight)) / .82);
    var tTarget = heroP < .42 ? 6 * heroP / .42 : 6 + 2.6 * (heroP - .42) / .58;
    var tAvail = fallback || build.done ? 99 : (build.avail - 2) / 25;
    var ready = fallback ? video.readyState >= 2 : build.avail > 4;
    var goal = ready ? Math.max(0, Math.min(tTarget, tAvail)) : 0;
    var step = (goal - tShow) * (1 - Math.exp(-9 * dt));
    tShow += clamp(step, -4 * dt, 4 * dt);
    if (Math.abs(goal - tShow) < .002) tShow = goal;

    var travel = clamp((tShow - 6) / (8.6 - 6 - .6));
    travel = travel * travel * (3 - 2 * travel);
    var ax = mqSmall.matches ? .76 - .5 * travel : .72;
    var showClip = false;
    if (fallback) {
      if (ready && !video.seeking && Math.abs(video.currentTime - tShow) > .04) video.currentTime = tShow;
      video.style.objectPosition = (ax * 100).toFixed(1) + '% 50%';
      showClip = ready && tShow > .02;
      video.style.opacity = showClip ? 1 : 0;
    } else if (ready) {
      var f = tShow * 25, max = build.avail - 1;
      var i = Math.min(Math.floor(f), max), mix = i < max ? f - Math.floor(f) : 0;
      pump(i, Math.min(Math.round(tTarget * 25), max));
      var a = cache.get(i), b = cache.get(i + 1);
      var cw = cv.clientWidth, ch = cv.clientHeight;
      if (a) {
        var key = [i, b ? Math.round(mix * 20) : 0, ax.toFixed(3), cw, ch].join('|');
        if (key !== drawKey) {
          drawKey = key;
          if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
          var s = Math.max(cw / a.width, ch / a.height), dw = a.width * s, dh = a.height * s;
          var dx = (cw - dw) * ax, dy = (ch - dh) * .5;
          ctx.globalAlpha = 1;
          ctx.drawImage(a, dx, dy, dw, dh);
          onScreen = [i, i + 1];
          if (b && mix > 0) {
            ctx.globalAlpha = mix;
            ctx.drawImage(b, dx, dy, dw, dh);
            ctx.globalAlpha = 1;
          }
          drawn = true;
        }
      }
      showClip = drawn && tShow > .02;
      cv.style.opacity = showClip ? 1 : 0;
    }
    plate.style.visibility = showClip ? 'hidden' : '';

    var so = 1 - clamp((tShow - 1.2) / 2);
    scrimL.style.opacity = so;
    scrimL.style.visibility = so <= 0 ? 'hidden' : '';
    var aop = 1 - clamp((heroP - .47) / .09);
    copyA.style.opacity = aop;
    copyA.style.filter = aop < 1 ? 'blur(' + ((1 - aop) * 6).toFixed(2) + 'px)' : '';
    copyA.inert = aop === 0;
    if (introDone && heroP < .44) charsIn(A, true);
    else if (heroP > .56) charsIn(A, false);
    var bOn = heroP > .58;
    charsIn(B, bOn);
    copyB.classList.toggle('on', bOn);
    copyB.inert = !bOn;
  };
  var loop = function (now) {
    try { if (lenis) lenis.raf(now); } catch (e) {}
    try { frame(now); } catch (e) {}
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);

  return function cleanup() {
    disposed = true;
    cancelAnimationFrame(raf);
    timeouts.concat(A.timers, B.timers).forEach(clearTimeout);
    if (worker) worker.terminate();
    if (workerUrl) URL.revokeObjectURL(workerUrl);
    cache.forEach(function (b) { b.close(); });
    cache.clear();
    if (lenis) { lenis.destroy(); window.__saltLenis = null; }
    htmlEl.style.scrollBehavior = oldBehavior;
    originals.forEach(function (o) { o[0].textContent = o[1]; o[0].removeAttribute('aria-hidden'); });
    root.classList.remove('js');
    copyB.classList.remove('on');
    [copyA, copyB].forEach(function (c) { c.inert = false; c.removeAttribute('style'); });
    [plate, cv, video, cells, scrimL].forEach(function (n) { n.removeAttribute('style'); });
    root.querySelectorAll('.fadeup').forEach(function (n) { n.classList.remove('in'); });
  };
});
/* @end hero */

/* @section proof */
(function (root) {
  root.classList.add('js');
  var targets = root.querySelectorAll('.rv, .fadeup');
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      io.unobserve(e.target);
    });
  }, { threshold: .25 });
  targets.forEach(function (t) { io.observe(t); });
  return function cleanup() {
    io.disconnect();
    root.classList.remove('js');
    targets.forEach(function (t) { t.classList.remove('in'); });
  };
});
/* @end proof */

/* @section gallery */
(function (root, { signal } = {}) {
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var mqSmall = matchMedia('(max-width: 820px), (orientation: portrait)');
  var stick = root.querySelector('.stick');
  var slides = Array.prototype.slice.call(root.querySelectorAll('.slide'));
  var bar = root.querySelector('.prog i');
  var items = slides.map(function (s) {
    var lines = Array.prototype.slice.call(s.querySelectorAll('h3 span'));
    var val = s.querySelector('.val');
    return { slide: s, txt: s.querySelector('.txt'), card: s.querySelector('.card'), img: s.querySelector('.card img'), h3: s.querySelector('h3'), lines: lines, titles: lines.map(function (l) { return l.textContent; }), val: val, value: val.textContent };
  });
  var raf = 0, active = -1, anim = null;
  var GLYPHS = '!<>-_\\/[]{}=+*^?#ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  var esc = function (c) { return c === '<' ? '&lt;' : c === '>' ? '&gt;' : c === '&' ? '&amp;' : c; };

  var crop = function () {
    items.forEach(function (it) {
      var w = it.card.offsetWidth, h = it.card.offsetHeight;
      var S = Math.max(w, h) / .494, col = +it.card.dataset.col, row = +it.card.dataset.row;
      it.img.style.width = it.img.style.height = S + 'px';
      it.img.style.left = (-(col * .506 * S) - (S * .494 - w) / 2) + 'px';
      it.img.style.top = (-(row * .506 * S) - (S * .494 - h) / 2) + 'px';
    });
  };
  crop();
  window.addEventListener('resize', crop, { signal: signal });

  var settle = function (it) {
    it.lines.forEach(function (l, i) { l.textContent = it.titles[i]; });
    it.h3.style.textShadow = '';
    it.val.textContent = it.value;
  };
  var animate = function (now) {
    var it = anim.it, k = clamp((now - anim.t0) / 340, 0, 1), v = clamp((now - anim.t0) / 1000, 0, 1);
    if (k < 1) {
      var total = it.titles.join('').length, n = 0;
      it.lines.forEach(function (l, li) {
        l.innerHTML = Array.from(it.titles[li]).map(function (c) {
          var done = n++ / total < k * 1.15 - .1;
          return done ? esc(c) : '<span class="gl">' + esc(GLYPHS[Math.random() * GLYPHS.length | 0]) + '</span>';
        }).join('');
      });
      it.h3.style.textShadow = ((1 - k) * 3).toFixed(2) + 'px 0 rgba(242,238,232,.35)';
    } else {
      it.lines.forEach(function (l, i) { if (l.textContent !== it.titles[i] || l.firstElementChild) l.textContent = it.titles[i]; });
      it.h3.style.textShadow = '';
    }
    var d = 0;
    it.val.textContent = it.value.replace(/\d/g, function (c) { return d++ / 12 < v ? c : String(Math.random() * 10 | 0); });
    if (v >= 1) { settle(it); anim = null; }
  };

  var geometry = function () {
    var small = mqSmall.matches;
    var pitch = window.innerWidth * (small ? 1 : .8), travel = pitch * 3;
    return { small: small, pitch: pitch, travel: travel, height: (window.innerHeight + travel) * (small ? 1.1 : 1) };
  };
  var frame = function (now) {
    var g = geometry(), W = window.innerWidth, H = window.innerHeight;
    var hpx = Math.round(g.height) + 'px';
    if (root.style.height !== hpx) { root.style.height = hpx; crop(); }
    if (anim) animate(now);
    var rect = root.getBoundingClientRect();
    if (rect.bottom < 0 || rect.top > H) return;
    var p = clamp(-rect.top / Math.max(1, rect.height - H), 0, 1), x = -p * g.travel;
    var rest = g.small ? W / 2 : W * .63;
    items.forEach(function (it, i) {
      var sx = i * g.pitch + x;
      it.slide.style.transform = 'translate3d(' + sx + 'px,0,0)';
      var cl = sx + it.card.offsetLeft + it.card.offsetWidth / 2;
      var d = (cl - rest) / W;
      var rot = clamp(d < 0 ? d * 120 : d * 70, -62, 32);
      it.card.style.transformOrigin = d < 0 ? '100% 50%' : '0% 50%';
      it.card.style.transform = 'perspective(' + W * .9 + 'px) rotateY(' + rot + 'deg)';
      it.txt.style.opacity = clamp(1 - Math.abs(sx / g.pitch) * 1.1, .12, 1);
    });
    bar.style.width = p * 100 + '%';
    if (rect.top < H / 2 && rect.bottom > H / 2) {
      var next = Math.round(p * 3);
      if (next !== active) {
        active = next;
        if (anim) settle(anim.it);
        anim = matchMedia('(prefers-reduced-motion: reduce)').matches ? null : { it: items[next], t0: now };
      }
    }
  };
  var loop = function (now) {
    try { frame(now); } catch (e) {}
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);

  var go = function (dir) {
    var k = clamp((active < 0 ? 0 : active) + dir, 0, 3);
    var top = root.getBoundingClientRect().top + window.scrollY;
    var target = top + (k / 3) * (root.offsetHeight - window.innerHeight);
    if (window.__saltLenis) window.__saltLenis.scrollTo(target, { duration: 1.1 });
    else window.scrollTo({ top: target, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };
  root.querySelector('.prev').addEventListener('click', function () { go(-1); }, { signal: signal });
  root.querySelector('.next').addEventListener('click', function () { go(1); }, { signal: signal });

  return function cleanup() {
    cancelAnimationFrame(raf);
    items.forEach(function (it) {
      settle(it);
      [it.slide, it.txt, it.card, it.img].forEach(function (n) { n.removeAttribute('style'); });
    });
    root.style.height = '';
    bar.style.width = '';
    stick.removeAttribute('style');
  };
});
/* @end gallery */

/* @section process */
(function (root, { signal } = {}) {
  var mqSmall = matchMedia('(max-width: 820px), (orientation: portrait)');
  var stages = Array.prototype.slice.call(root.querySelectorAll('.stage'));
  var card = root.querySelector('.pcard');
  var base = card.querySelector('.lay');
  var capline = card.querySelector('.capline');
  var startCap = capline.textContent;
  var raf = 0, raf2 = 0, raf3 = 0, active = -1, timer = 0;

  var crop = function () {
    var w = card.offsetWidth, h = card.offsetHeight, S = Math.max(w, h) / .494;
    card.querySelectorAll('.lay').forEach(function (lay) {
      var img = lay.querySelector('img');
      img.style.width = img.style.height = S + 'px';
      img.style.left = (-(+lay.dataset.col * .506 * S) - (S * .494 - w) / 2) + 'px';
      img.style.top = (-(+lay.dataset.row * .506 * S) - (S * .494 - h) / 2) + 'px';
    });
  };
  crop();
  window.addEventListener('resize', crop, { signal: signal });

  root.classList.add('js');
  var targets = root.querySelectorAll('.rv, .fadeup');
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      io.unobserve(e.target);
    });
  }, { threshold: .25 });
  targets.forEach(function (t) { io.observe(t); });

  var wipe = function (stage) {
    var lay = base.cloneNode(true);
    lay.className = 'lay wipe';
    lay.removeAttribute('style');
    lay.dataset.col = stage.dataset.col;
    lay.dataset.row = stage.dataset.row;
    card.insertBefore(lay, card.querySelector('.cap'));
    capline.textContent = stage.dataset.cap;
    crop();
    raf2 = requestAnimationFrame(function () {
      raf3 = requestAnimationFrame(function () { lay.classList.add('go'); });
    });
    clearTimeout(timer);
    timer = setTimeout(function () {
      card.querySelectorAll('.lay').forEach(function (l) {
        if (l !== lay && (l.compareDocumentPosition(lay) & Node.DOCUMENT_POSITION_FOLLOWING)) {
          if (l === base) l.style.display = 'none';
          else l.remove();
        }
      });
    }, 420);
  };
  var frame = function () {
    var H = window.innerHeight, rect = root.getBoundingClientRect();
    if (rect.bottom < 0 || rect.top > H) return;
    var best = 0, dist = Infinity;
    stages.forEach(function (s, i) {
      var r = s.getBoundingClientRect();
      var ref = mqSmall.matches ? r.top + .7 * H : r.top + r.height / 2;
      var d = Math.abs(ref - H / 2);
      if (d < dist) { dist = d; best = i; }
    });
    if (best !== active) { active = best; wipe(stages[best]); }
  };
  var loop = function () {
    try { frame(); } catch (e) {}
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);

  return function cleanup() {
    cancelAnimationFrame(raf);
    cancelAnimationFrame(raf2);
    cancelAnimationFrame(raf3);
    clearTimeout(timer);
    io.disconnect();
    card.querySelectorAll('.lay').forEach(function (l) { if (l !== base) l.remove(); });
    base.style.display = '';
    base.querySelector('img').removeAttribute('style');
    capline.textContent = startCap;
    root.classList.remove('js');
    targets.forEach(function (t) { t.classList.remove('in'); });
  };
});
/* @end process */

/* @section band */
(function (root) {
  var clamp = function (v) { return Math.min(1, Math.max(0, v)); };
  var frameEl = root.querySelector('.frame'), img = root.querySelector('.img'), wash = root.querySelector('.wash');
  var reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var raf = 0;
  root.classList.add('js');
  var targets = root.querySelectorAll('.rv, .fadeup');
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      io.unobserve(e.target);
    });
  }, { threshold: .25 });
  targets.forEach(function (t) { io.observe(t); });
  var loop = function () {
    var rect = frameEl.getBoundingClientRect(), H = window.innerHeight;
    if (rect.bottom > 0 && rect.top < H) {
      img.style.transform = reduced ? '' : 'translate3d(0,' + (rect.top * .05) + 'px,0)';
      wash.style.opacity = .55 * (1 - clamp((H - rect.top) / (H * .75)));
    }
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
  return function cleanup() {
    cancelAnimationFrame(raf);
    io.disconnect();
    img.style.transform = '';
    wash.style.opacity = '';
    root.classList.remove('js');
    targets.forEach(function (t) { t.classList.remove('in'); });
  };
});
/* @end band */
