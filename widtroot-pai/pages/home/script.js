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
  var VIDEO = 'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261218_120245_5b94aaa4-af86-4b1f-a152-a309b563b1b3.mp4';
  var POSTER = 'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261218_120109_18f5a787-4b33-4912-82c6-a4c0150fa056.png&w=1600&q=85';
  var FPS = 25, NF = 178;
  var VMAP = [[20,0],[27,.125],[52,.6],[62,1.5],[74,1.75],[99,3.0],[100,3.1],[127,4.1],[141,4.55],[145,4.75],[151,5.15],[152,5.9],[162,5.9],[173,6.25],[181,6.5],[198,6.8],[224,7.08]];
  var P = [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,5,10,15,25,35,50,65,85,105,125,150,175,205,235,265,300,335,370,400,430,460,490,515,540,565,585,605,620,635,650,665,675,685,695,705,715,730,745,765,790,815];
  var S2 = [[44,920],[45,897],[46,872],[47,852],[48,837],[49,822],[50,806],[51,790],[52,778],[53,766],[54,758],[55,746],[56,734],[57,722],[58,706],[59,682],[60,662],[61,634],[62,606],[63,578],[64,550],[65,526],[66,502],[67,482],[68,462],[69,447],[70,432],[71,422],[72,416],[73,413],[74,412],[75,412],[76,404],[77,392],[78,376],[79,352],[80,328],[81,300],[82,272],[83,244],[84,224],[85,200],[86,184],[87,168],[88,156],[89,144],[90,136],[91,128],[92,120],[93,116],[94,112],[95,104],[96,100],[97,100],[98,96],[128,96],[129,91],[130,86],[131,81],[132,71],[133,61],[134,51],[135,41],[136,26],[137,11],[138,1],[139,-9],[140,-19],[141,-24],[142,-29],[143,-34],[144,-39],[145,-44],[146,-700]];
  var EDGE = [[0,900],[160,900],[161,896],[162,888],[163,872],[164,852],[165,824],[166,796],[167,760],[168,712],[169,660],[170,604],[171,540],[172,472],[173,412],[174,352],[175,304],[176,260],[177,224],[178,200],[179,180],[180,168],[181,160],[182,156],[183,148],[192,88],[193,84],[194,76],[195,72],[196,68],[214,0],[240,0]];
  var SEAMS = [24,49,73,99,124];
  var SEAMTAB = [[0,0],[36.5,35.5],[61,59],[86,83],[111.5,107.5],[177,172]];
  var REAL = [];
  for (var i = 0; i < NF; i++) if (SEAMS.indexOf(i) < 0) REAL.push(i);
  var REEL_STOPS = [20, 110, 150, 224];

  var html = document.documentElement;
  var $ = function (s) { return root.querySelector(s); };
  var stage = $('.st-stage'), plum = $('.st-plum'), canvas = $('.st-gl'), posterImg = $('.st-poster');
  var frameEl = $('.st-frame'), lHero = $('.st-hero'), lS2 = $('.st-s2'), lS4 = $('.st-s4'), ui = $('.st-ui');
  var rail = $('.st-rail'), dots = root.querySelectorAll('.st-rail i');
  var chevL = $('.st-chev-l'), chevR = $('.st-chev-r'), help = $('.st-help');
  var nav = document.querySelector('.wr-nav');
  var menuBtn = document.querySelector('.wr-menubtn');
  var mmenu = document.getElementById('mobile-menu');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var dead = false, raf = 0, timers = [];

  /* ---------- helpers ---------- */
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function interp(tab, x) {
    if (x <= tab[0][0]) return tab[0][1];
    var n = tab.length;
    if (x >= tab[n - 1][0]) return tab[n - 1][1];
    var lo = 0, hi = n - 1;
    while (hi - lo > 1) { var mid = (lo + hi) >> 1; if (tab[mid][0] <= x) lo = mid; else hi = mid; }
    var a = tab[lo], b = tab[hi];
    return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]);
  }

  /* ---------- scroll warp ---------- */
  var WARP = [[0, 20]], UNITS = 0;
  for (var k = 1; k < VMAP.length; k++) {
    var rf = VMAP[k][0] - VMAP[k - 1][0];
    var vf = (VMAP[k][1] - VMAP[k - 1][1]) * FPS;
    var len;
    if (VMAP[k][0] <= 52) len = vf / 2.5;
    else if (vf < rf) len = vf === 0 ? rf * .1 : Math.max(vf, rf * .25);
    else len = Math.max(rf, vf / 1.25);
    UNITS += len;
    WARP.push([UNITS, VMAP[k][0]]);
  }
  var WARP_INV = WARP.map(function (p) { return [p[1], p[0]]; });
  function unitsToF(u) { return clamp(interp(WARP, u), 20, 224); }

  /* ---------- monotone cubic: reel frame -> video seconds ---------- */
  var cx = VMAP.map(function (p) { return p[0]; }), cy = VMAP.map(function (p) { return p[1]; });
  var cn = cx.length, cd = [], cm = [];
  for (var a = 0; a < cn - 1; a++) cd.push((cy[a + 1] - cy[a]) / (cx[a + 1] - cx[a]));
  cm[0] = cd[0]; cm[cn - 1] = cd[cn - 2];
  for (a = 1; a < cn - 1; a++) cm[a] = cd[a - 1] * cd[a] <= 0 ? 0 : (cd[a - 1] + cd[a]) / 2;
  for (a = 0; a < cn - 1; a++) {
    if (cd[a] === 0) { cm[a] = 0; cm[a + 1] = 0; continue; }
    var al = cm[a] / cd[a], be = cm[a + 1] / cd[a], ss = al * al + be * be;
    if (ss > 9) { var tt = 3 / Math.sqrt(ss); cm[a] = tt * al * cd[a]; cm[a + 1] = tt * be * cd[a]; }
  }
  function fToSec(f) {
    if (f <= cx[0]) return cy[0];
    if (f >= cx[cn - 1]) return cy[cn - 1];
    var j = 0;
    while (j < cn - 2 && f >= cx[j + 1]) j++;
    var h = cx[j + 1] - cx[j], t = (f - cx[j]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * cy[j] + (t3 - 2 * t2 + t) * h * cm[j] + (-2 * t3 + 3 * t2) * cy[j + 1] + (t3 - t2) * h * cm[j + 1];
  }
  function secToIdx(sec) {
    var x = clamp(sec * FPS - .5, 0, NF - 1);
    var pos = interp(SEAMTAB, x);
    return REAL[clamp(Math.round(pos), 0, REAL.length - 1)];
  }
  function heroY(f) {
    if (f <= 61) { var i0 = Math.floor(Math.max(f, 0)), i1 = Math.min(i0 + 1, 61); return -(P[i0] + (P[i1] - P[i0]) * (f - i0)); }
    return -815 - (f - 61) * 20;
  }

  /* ---------- layout ---------- */
  var W = 0, H = 0, desktop = true, u = 1, nu = 1, k_ = 1, frameTop = 0, vrect = [0, 0, 1, 1], dpr = 1, railC = 0, topAbs = 0;
  function layout() {
    H = window.innerHeight;
    root.style.height = (H + UNITS * 20 * (H / 900)) + 'px';
    W = html.clientWidth;
    desktop = W >= 820 && W / H >= 1;
    u = Math.min(W / 1440, H / 900);
    root.classList.toggle('m', !desktop);
    html.classList.toggle('wr-m', !desktop);
    var compact = desktop && W < 1100;
    html.classList.toggle('wr-compact', compact);
    if (desktop) {
      nu = compact ? u * 1.2 : u; k_ = u; frameTop = (H - 900 * u) / 2;
      root.style.setProperty('--u', u + 'px');
    } else {
      var s = Math.min(W / 390, H / 844, 1.6);
      nu = s; k_ = H / 900; frameTop = 0;
      root.style.setProperty('--s', s + 'px');
      root.style.setProperty('--vh', H + 'px');
      html.style.setProperty('--pb-s', s + 'px');
      root.style.setProperty('--u', u + 'px');
    }
    root.style.setProperty('--nu', nu + 'px');
    html.style.setProperty('--pb-nu', nu + 'px');
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    if (desktop) {
      var vw = Math.max(W, H * 16 / 9), vh = vw * 9 / 16;
      var y = vh + 20 * u >= H ? 20 * u : (H - vh) / 2;
      vrect = [(W - vw) / 2, y, vw, vh];
    } else {
      var mw = Math.min(W * 1.7, H * .8), mh = mw * .5625;
      vrect = [(W - mw) / 2, H - mh - .03 * H, mw, mh];
    }
    var rr = rail.getBoundingClientRect(), sr = stage.getBoundingClientRect();
    railC = rr.top - sr.top + rr.height / 2;
    topAbs = root.getBoundingClientRect().top + window.scrollY;
    need = true;
  }

  /* ---------- WebGL ---------- */
  var gl = null, tex = null, texW = 0, texH = 0, uR = null, hasFrame = false;
  try {
    gl = canvas.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false });
  } catch (e) { gl = null; }
  if (gl) {
    var vs = 'attribute vec2 p;uniform vec4 r;varying vec2 v;void main(){v=p;vec2 q=r.xy+p*r.zw;gl_Position=vec4(q.x*2.0-1.0,1.0-q.y*2.0,0.0,1.0);}';
    var fs = 'precision mediump float;varying vec2 v;uniform sampler2D t;void main(){vec4 c=texture2D(t,v);float m=max(c.r,c.g);float d=c.b-m;float a=1.0-smoothstep(0.12,0.34,d);vec3 col=vec3(c.r,c.g,min(c.b,m*0.97+0.02));gl_FragColor=vec4(col*a,a);}';
    var mk = function (type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    var prog = gl.createProgram();
    gl.attachShader(prog, mk(gl.VERTEX_SHADER, vs)); gl.attachShader(prog, mk(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(prog); gl.useProgram(prog);
    var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0,0,1,0,0,1,1,1]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    uR = gl.getUniformLocation(prog, 'r');
    tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }
  function upload(src, w, h) {
    if (!gl) return;
    try {
      gl.bindTexture(gl.TEXTURE_2D, tex);
      if (w !== texW || h !== texH) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); texW = w; texH = h; }
      else gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, src);
      hasFrame = true; glDirty = true;
    } catch (e) { /* tainted or lost: keep what is on screen */ }
  }
  var glDirty = true;
  function drawGL() {
    if (!gl || !hasFrame) return;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform4f(uR, vrect[0] / W, vrect[1] / H, vrect[2] / W, vrect[3] / H);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    stage.classList.add('gl-on');
  }
  var poster = new Image(); poster.crossOrigin = 'anonymous';
  poster.onload = function () { if (!dead && !realShown) { upload(poster, poster.naturalWidth, poster.naturalHeight); need = true; } };
  poster.src = POSTER;

  /* ---------- frame cache ---------- */
  var blobs = new Map(), bitmaps = new Map(), decoding = new Set();
  var wanted = 0, shown = -1, realShown = false, dirSign = 1, need = true;
  var cv = document.createElement('canvas'); cv.width = 1280; cv.height = 720;
  var cctx = cv.getContext('2d');
  var vid = document.createElement('video');
  vid.crossOrigin = 'anonymous'; vid.muted = true; vid.playsInline = true; vid.preload = 'auto'; vid.setAttribute('aria-hidden', 'true');
  vid.style.cssText = 'position:absolute;width:1px;height:1px;opacity:0;pointer-events:none';
  vid.src = VIDEO; stage.appendChild(vid);
  var BMOPT = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' };

  function store(idx, source) {
    if (idx < 0 || idx >= NF) return;
    cctx.drawImage(source, 0, 0, 1280, 720);
    if (!blobs.has(idx)) {
      cv.toBlob(function (b) { if (b && !dead) { blobs.set(idx, b); if (Math.abs(idx - wanted) <= 22) { win(); need = true; } } }, 'image/jpeg', .9);
    }
    if (Math.abs(idx - wanted) <= 4 && !bitmaps.has(idx)) {
      createImageBitmap(cv, BMOPT).then(function (bm) { if (dead || bitmaps.has(idx)) { bm.close(); return; } bitmaps.set(idx, bm); need = true; }, function () {});
    }
  }
  function win() {
    if (dead) return;
    var list = [];
    for (var d = 0; d <= 22; d++) list.push(wanted + d * dirSign);
    for (d = 1; d <= 6; d++) list.push(wanted - d * dirSign);
    for (var q = 0; q < list.length; q++) {
      var idx = list[q];
      if (idx < 0 || idx >= NF || bitmaps.has(idx) || decoding.has(idx) || !blobs.has(idx)) continue;
      if (decoding.size >= 6) break;
      decoding.add(idx);
      (function (idx) {
        createImageBitmap(blobs.get(idx), BMOPT).then(function (bm) {
          decoding.delete(idx);
          if (dead) { bm.close(); return; }
          bitmaps.set(idx, bm); evict(); need = true; win();
        }, function () { decoding.delete(idx); });
      })(idx);
    }
  }
  function evict() {
    while (bitmaps.size > 56) {
      var far = -1, fd = -1;
      bitmaps.forEach(function (bm, i) { var dd = Math.abs(i - wanted); if (dd > 24 && dd > fd) { fd = dd; far = i; } });
      if (far < 0) break;
      bitmaps.get(far).close(); bitmaps.delete(far);
    }
  }
  var tried = new Set();
  function pass2() {
    if (dead) return;
    vid.pause();
    var todo = [];
    for (var i = 0; i < NF; i++) if (!blobs.has(i) && !tried.has(i)) todo.push(i);
    if (!todo.length) return;
    todo.sort(function (p, q) { return Math.abs(p - wanted) - Math.abs(q - wanted); });
    var idx = todo[0], done = false;
    var next = function () { if (done) return; done = true; tried.add(idx); vid.removeEventListener('seeked', onSeeked); timers.push(setTimeout(pass2, 0)); };
    var onSeeked = function () {
      if (dead) return;
      try { store(idx, vid); } catch (e) {}
      tried.add(idx);
      timers.push(setTimeout(next, 30));
    };
    vid.addEventListener('seeked', onSeeked);
    timers.push(setTimeout(function () { if (!done) { next(); } }, 4000));
    vid.currentTime = (idx + .5) / FPS;
  }
  function pass1() {
    if (document.hidden || typeof vid.requestVideoFrameCallback !== 'function' || typeof window.VideoFrame === 'undefined') { vid.addEventListener('loadeddata', pass2, { once: true, signal: signal }); return; }
    var cb = function (now, meta) {
      if (dead) return;
      try {
        var vf2 = new window.VideoFrame(vid);
        var idx = Math.round(vf2.timestamp / 1e6 * FPS);
        try { store(idx, vf2); } finally { vf2.close(); }
      } catch (e) {}
      if (!vid.ended) vid.requestVideoFrameCallback(cb);
    };
    vid.addEventListener('ended', pass2, { once: true, signal: signal });
    vid.addEventListener('error', function () { need = true; }, { once: true, signal: signal });
    vid.requestVideoFrameCallback(cb);
    var pr = vid.play(); if (pr && pr.catch) pr.catch(function () { pass2(); });
  }
  // second hidden video: direct seek fallback
  var sv = null, svBusy = false, svWant = -1;
  function seekDirect(idx) {
    if (!sv) {
      sv = document.createElement('video'); sv.crossOrigin = 'anonymous'; sv.muted = true; sv.playsInline = true; sv.preload = 'auto';
      sv.src = VIDEO;
      sv.addEventListener('seeked', function () {
        svBusy = false;
        if (dead) return;
        if (svWant === wanted) { upload(sv, sv.videoWidth, sv.videoHeight); shown = svWant; realShown = true; need = true; }
        else if (svWant >= 0) seekDirect(wanted);
      }, { signal: signal });
    }
    svWant = idx;
    if (svBusy || sv.readyState < 1) return;
    svBusy = true; sv.currentTime = (idx + .5) / FPS;
  }
  function present() {
    var t = wanted;
    if (bitmaps.has(t)) {
      if (shown !== t || !realShown) { upload(bitmaps.get(t), 1280, 720); shown = t; realShown = true; }
      return;
    }
    if (realShown && Math.abs(shown - t) <= 6) return;
    for (var d = 1; d <= 2; d++) {
      var n = bitmaps.has(t - d) ? t - d : bitmaps.has(t + d) ? t + d : -1;
      if (n >= 0) { if (shown !== n) { upload(bitmaps.get(n), 1280, 720); shown = n; realShown = true; } return; }
    }
    if (!blobs.has(t)) seekDirect(t);
  }
  signal && signal.addEventListener('abort', function () {});
  pass1();

  /* ---------- timeline ---------- */
  var cur = 0, vel = 0, target = 0, lastT = 0, lastDot = -1, lastHelpUp = null;
  var flags = { nav: null, rail: null, chev: null, help: null, gone: null };
  function setCls(el, cls, on, key) { if (flags[key] !== on) { flags[key] = on; el.classList.toggle(cls, on); } }

  function update() {
    var f = unitsToF(cur);
    var sec = fToSec(f);
    wanted = secToIdx(sec);
    win();
    // layers
    lHero.style.transform = 'translateY(' + (heroY(f) * k_) + 'px)';
    var s2v = f >= 44 && f < 146;
    lS2.style.visibility = s2v ? 'visible' : 'hidden';
    lS2.style.transform = 'translateY(' + ((interp(S2, f) - 96) * k_) + 'px)';
    var e = interp(EDGE, f);
    lS4.style.visibility = e >= 899.5 ? 'hidden' : 'visible';
    lS4.style.transform = 'translateY(' + (e * k_) + 'px)';
    var ey = e >= 899.5 ? H : frameTop + e * k_;
    plum.style.transform = 'translateY(' + ey + 'px)';
    var pu = f < 201 ? 0 : Math.min(1, (f - 201) / 21);
    ui.style.transform = 'translateY(' + (110 * (1 - (1 - Math.pow(1 - pu, 3))) * k_) + 'px)';
    // ui
    var di = f < 56 ? 0 : f < 128 ? 2 : f < 167 ? 3 : 4;
    if (di !== lastDot) { lastDot = di; for (var i = 0; i < dots.length; i++) dots[i].classList.toggle('on', i === di); }
    var oven = desktop && sec >= 4.45 && sec <= 6.3;
    if (nav) setCls(nav, 'on-plum', oven || ey < 42, 'nav');
    setCls(rail, 'cream', oven || ey < railC, 'rail');
    var cc = oven || ey < H / 2;
    if (flags.chev !== cc) { flags.chev = cc; chevL.classList.toggle('cream', cc); chevR.classList.toggle('cream', cc); }
    setCls(help, 'inv', oven || ey < H - 40, 'help');
    setCls(chevL, 'gone', f >= 180, 'gone');
    var up = f >= 221;
    if (up !== lastHelpUp) {
      lastHelpUp = up; help.classList.toggle('up', up);
      help.setAttribute('aria-label', up ? 'Back to top' : 'Help');
    }
    present();
    glDirty = true;
  }

  function density() {
    var a = fToSec(unitsToF(Math.max(0, cur - .05))) * FPS, b = fToSec(unitsToF(cur + .05)) * FPS;
    return Math.abs(b - a) / .1;
  }
  function tick(ts) {
    if (dead) return;
    raf = requestAnimationFrame(tick);
    var dt = Math.min(.1, lastT ? (ts - lastT) / 1000 : .016); lastT = ts;
    target = clamp((window.scrollY - topAbs) / (20 * H / 900), 0, UNITS);
    if (reduce) {
      var qd = Math.min(3, Math.floor(target / UNITS * 4));
      target = interp(WARP_INV, REEL_STOPS[qd]);
    }
    var d = target - cur, moving = false;
    if (reduce) { if (cur !== target) { cur = target; moving = true; } vel = 0; }
    else {
      var OM = 7, cap = 48;
      if (cur <= 6.5) cap = Math.min(48, 50 / Math.max(density(), .01));
      vel = clamp(vel + (OM * OM * d - 2 * OM * vel) * dt, -cap, cap);
      cur += vel * dt;
      if (Math.abs(d) < .02 && Math.abs(vel) < .5) { cur = target; vel = 0; }
      moving = Math.abs(vel) > .001 || Math.abs(d) > .0005;
    }
    if (d > .0005) dirSign = 1; else if (d < -.0005) dirSign = -1;
    if (moving || need) { need = false; update(); }
    if (glDirty) { glDirty = false; drawGL(); }
  }

  /* ---------- events ---------- */
  function scrollToF(ft) {
    var un = interp(WARP_INV, ft);
    window.scrollTo({ top: topAbs + un * 20 * H / 900, behavior: reduce ? 'auto' : 'smooth' });
  }
  chevR.addEventListener('click', function () {
    var f = unitsToF(cur), n = REEL_STOPS.filter(function (x) { return x > f + 1; })[0];
    scrollToF(n || 224);
  }, { signal: signal });
  chevL.addEventListener('click', function () {
    var f = unitsToF(cur), p = REEL_STOPS.filter(function (x) { return x < f - 1; }), n = p.length ? p[p.length - 1] : 20;
    scrollToF(n);
  }, { signal: signal });
  help.addEventListener('click', function () {
    if (lastHelpUp) window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  }, { signal: signal });
  if (menuBtn && mmenu) menuBtn.addEventListener('click', function () {
    timers.push(setTimeout(function () { menuBtn.setAttribute('aria-expanded', String(!mmenu.classList.contains('hidden'))); }, 0));
  }, { signal: signal });
  window.addEventListener('resize', function () { layout(); }, { signal: signal });
  var ro = null, lastCW = html.clientWidth;
  if (typeof ResizeObserver === 'function') {
    ro = new ResizeObserver(function () { if (html.clientWidth !== lastCW) { lastCW = html.clientWidth; layout(); } });
    ro.observe(html);
  }

  /* ---------- load reveal ---------- */
  html.classList.add('wr-js');
  var revealed = false;
  function reveal() { if (!revealed && !dead) { revealed = true; html.classList.add('wr-ready'); } }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(reveal);
  timers.push(setTimeout(reveal, 1500));

  layout();
  update();
  raf = requestAnimationFrame(tick);

  return function cleanup() {
    dead = true;
    cancelAnimationFrame(raf);
    timers.forEach(clearTimeout);
    if (ro) ro.disconnect();
    bitmaps.forEach(function (bm) { try { bm.close(); } catch (e) {} });
    bitmaps.clear(); blobs.clear();
    [vid, sv].forEach(function (v) { if (v) { try { v.pause(); v.removeAttribute('src'); v.load(); } catch (e) {} } });
    if (vid.parentNode) vid.parentNode.removeChild(vid);
    html.classList.remove('wr-js', 'wr-ready', 'wr-m', 'wr-compact');
    html.style.removeProperty('--pb-nu'); html.style.removeProperty('--pb-s');
    if (nav) nav.classList.remove('on-plum');
    if (gl) { var ext = gl.getExtension('WEBGL_lose_context'); if (ext) ext.loseContext(); }
  };
})
/* @end story */
