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
  var $ = function (s) { return root.querySelector(s); };
  var word = $('.hv-word'), wordSvg = $('.hv-word svg'), dots = $('.hv-dots'), canvas = $('.hv-bikes'),
    drag = $('.hv-drag'), nav = $('.hv-nav'), prevBtn = $('.hv-prev'), nextBtn = $('.hv-next'),
    panel = $('.hv-panel'), status = $('.hv-status');
  if (!canvas || !panel || !drag) return function () {};

  var SHEET = 'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261122_131809_0c1477f1-f13a-4b07-84e4-6ad1f33c15c5.png';
  var WEBP = 'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261122_131809_0c1477f1-f13a-4b07-84e4-6ad1f33c15c5.png&w=3840&q=85';
  // box: left, top, right, bottom. marks: x0, y0, x1, y1, half-width. All in 3840 x 2160 sheet pixels.
  var BIKES = [
    { name: 'Magenta satin', rgb: [120, 41, 86], box: [92, 122, 1749, 992], marks: [[1041, 265.5, 1120, 294.5, 7.5], [1053, 255, 1109, 275.5, 3.6]] },
    { name: 'Deep sapphire', rgb: [3, 56, 120], box: [1972, 121, 3636, 996], marks: [[2921, 266, 3002, 294.5, 7.5], [2940, 257.5, 2984, 275, 3.6]] },
    { name: 'Cocoa copper', rgb: [89, 52, 41], box: [91, 1113, 1748, 1992], marks: [[1035, 1258.5, 1118, 1288.5, 7.5], [1058, 1249.5, 1114, 1271.5, 3.6]] },
    { name: 'Violet pearl', rgb: [91, 68, 167], box: [1970, 1111, 3636, 1991], marks: [[2921, 1260.5, 3002, 1289, 7.5], [2939, 1252, 2995, 1272.5, 3.6]] }
  ];
  var SIDE = 0.596774, DURATION = 1400, HOLD = 2000;
  var STOPS = [[0, -0.34], [70, -0.26], [120, -0.20], [200, -0.08], [248, 0], [300, 0.08], [380, 0.21], [450, 0.36], [530, 0.53], [610, 0.66], [700, 0.755], [810, 0.82]];

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  var alive = true, W = 0, H = 0, geo = null, renderer = null, textures = null;
  var pos = 0, move = null, raf = 0, queued = 0, pointer = null;
  var timer = 0, armed = false, keyFocus = false, revealed = false;
  var timeouts = [], animations = [];

  var mod = function (i) { return ((i % 4) + 4) % 4; };
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var later = function (fn, ms) { var id = setTimeout(fn, ms); timeouts.push(id); return id; };

  /* ---------- layout ---------- */
  function layout() {
    if (!alive) return;
    W = root.clientWidth; H = root.clientHeight;
    if (!W || !H) return;
    var tier = W / H < 1.2 ? 'tall' : (H <= 500 || W < 900 ? 'short' : 'wide');
    var tablet = tier === 'tall' && W >= 580 && H >= 900;
    var cl = root.classList;
    cl.toggle('hv-wide', tier === 'wide');
    cl.toggle('hv-short', tier === 'short');
    cl.toggle('hv-tall', tier === 'tall');
    cl.toggle('hv-cols3', (tier === 'tall' && W >= 560) || (tier === 'short' && W < 840));
    cl.toggle('hv-narrow', tier === 'tall' && W < 360);
    cl.toggle('hv-roomy', tier === 'tall' && W < 560 && H >= 720);
    cl.toggle('hv-tablet', tablet);
    var u = Math.min(W / 1440, H / 810);
    root.style.setProperty('--u', tier === 'wide' ? u + 'px' : '1px');
    var panelTop = panel.offsetTop, g;

    if (tier !== 'tall') {
      var oy;
      if (tier === 'wide') {
        oy = (H - 810 * u) * 0.5;
        var room = panelTop - 8 - (oy + 628 * u);
        if (room < 0) oy += room;
      } else {
        var sband = panelTop - 46;
        u = Math.max(0.05, Math.min(W / 1440, (sband - 10) / 478));
        oy = 46 + (sband - 478 * u) / 2 - 150 * u;
      }
      var ox = W / 2 - 720 * u;
      g = {
        wx: ox + 22.5 * u, wy: oy + 159 * u, ww: 1357 * u, wh: 198.5 * u,
        bikeW: 762 * u, cx: ox + 710 * u, cy: oy + 427 * u, ground: oy + 628 * u, step: 776 * u,
        ax: ox + 229 * u, bx: ox + 1197.5 * u, ay: oy + 433 * u, d: Math.max(28, 36 * u)
      };
    } else {
      var navBottom = tablet ? 84 : 58, band = panelTop - navBottom;
      var wordK = (W - 14) / 1357, bikeW = 0.92 * W, overlap = 0.34 * 198.5 * wordK, bikeH = 0.527 * bikeW;
      var d = tablet ? 54 : (H >= 720 ? 44 : 38), gap = 12 + d;
      var k = Math.max(0.05, Math.min(1, (band - 16 - gap) / (overlap + bikeH)));
      var top = navBottom + (band - (overlap + bikeH) * k - gap) / 2;
      var ground = top + (overlap + bikeH) * k;
      g = {
        wx: (W - 1357 * wordK * k) / 2, wy: top, ww: 1357 * wordK * k, wh: 198.5 * wordK * k,
        bikeW: bikeW * k, cx: W / 2, cy: top + overlap * k + bikeH * k / 2, ground: ground,
        step: W / 2 - 0.022 * W + (bikeW * k * SIDE) / 2,
        ax: W / 2 - 0.85 * d, bx: W / 2 + 0.85 * d, ay: ground + 12 + d / 2, d: d
      };
    }
    geo = g;

    word.style.left = g.wx + 'px'; word.style.top = g.wy + 'px';
    word.style.width = g.ww + 'px'; word.style.height = g.wh + 'px';
    [[prevBtn, g.ax], [nextBtn, g.bx]].forEach(function (a) {
      a[0].style.left = a[1] + 'px'; a[0].style.top = g.ay + 'px';
      a[0].style.width = a[0].style.height = g.d + 'px';
    });

    var s = g.bikeW / 762, tw = Math.max(22, 45.4 * s), th = Math.max(20, 41 * s);
    dots.style.height = (g.wy + 0.75 * g.wh) + 'px';
    dots.style.backgroundSize = tw + 'px ' + th + 'px';
    dots.style.backgroundPosition = ((((W / 2 - tw / 2) % tw) + tw) % tw) + 'px ' + (31 * s - th / 2) + 'px';

    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var cw = Math.round(W * dpr), ch = Math.round(H * dpr);
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
    render();
  }

  /* ---------- drawing ---------- */
  function screenY(row) {
    var a = [[0, 0], [159, geo.wy], [628, geo.ground], [810, H]];
    for (var i = 1; i < a.length; i++) {
      if (row <= a[i][0]) return clamp(a[i - 1][1] + (a[i][1] - a[i - 1][1]) * (row - a[i - 1][0]) / (a[i][0] - a[i - 1][0]), 0, H);
    }
    return H;
  }

  function render() {
    if (!geo || !alive) return;
    var i0 = Math.floor(pos), f = pos - i0, a = BIKES[mod(i0)].rgb, b = BIKES[mod(i0 + 1)].rgb;
    var colour = [0, 1, 2].map(function (c) { return a[c] + (b[c] - a[c]) * f; });
    root.style.backgroundImage = 'linear-gradient(to bottom,' + STOPS.map(function (stop) {
      var t = stop[1];
      var rgb = colour.map(function (v) { return Math.round(t < 0 ? v * (1 + t) : v + (255 - v) * t); });
      return 'rgb(' + rgb.join(',') + ') ' + screenY(stop[0]).toFixed(1) + 'px';
    }).join(',') + ')';

    if (!renderer) return;
    var near = Math.round(pos), reach = Math.ceil((W / 2 + 0.4 * geo.bikeW) / geo.step) + 1, list = [];
    for (var i = near - reach; i <= near + reach; i++) {
      var o = i - pos, t = Math.min(1, Math.abs(o)), scale = 1 + (SIDE - 1) * t;
      var q = geo.bikeW * scale / 1780, x = geo.cx + o * geo.step - 1024 * q, w = 2048 * q;
      if (x + w < -20 || x > W + 20) continue;
      list.push({ x: x, y: geo.cy - 490.5 * q, w: w, h: 1024 * q, sigma: 4.5 * (geo.bikeW / 762) * t, tex: mod(i), far: Math.abs(o) });
    }
    list.sort(function (m, n) { return n.far - m.far; });
    renderer.draw(list);
  }

  /* ---------- textures ---------- */
  function buildTexture(img, bike) {
    var s = img.naturalWidth / 3840, box = bike.box;
    var w = Math.round((box[2] - box[0]) * s), h = Math.round((box[3] - box[1]) * s);
    var cut = document.createElement('canvas'); cut.width = w; cut.height = h;
    var cx = cut.getContext('2d', { willReadFrequently: true });
    cx.drawImage(img, box[0] * s, box[1] * s, w, h, 0, 0, w, h);
    var image = cx.getImageData(0, 0, w, h), px = image.data;
    for (var p = 3; p < px.length; p += 4) px[p] = px[p] < 8 ? 0 : Math.min(255, (px[p] - 6) * 255 / 236);

    bike.marks.forEach(function (m) {
      var src = new Uint8ClampedArray(px);
      var x0 = (m[0] - box[0]) * s, y0 = (m[1] - box[1]) * s, x1 = (m[2] - box[0]) * s, y1 = (m[3] - box[1]) * s, half = m[4] * s;
      var len = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / len, uy = (y1 - y0) / len, nx = -uy, ny = ux, reach = 18 * s;
      var sample = function (x, y, c) {
        x = clamp(x - 0.5, 0, w - 1.001); y = clamp(y - 0.5, 0, h - 1.001);
        var xi = x | 0, yi = y | 0, fx = x - xi, fy = y - yi, k = (yi * w + xi) * 4 + c;
        return (src[k] * (1 - fx) + src[k + 4] * fx) * (1 - fy) + (src[k + w * 4] * (1 - fx) + src[k + w * 4 + 4] * fx) * fy;
      };
      var side = function (x, y, c) {
        return (sample(x - ux * 3 * s, y - uy * 3 * s, c) + sample(x, y, c) + sample(x + ux * 3 * s, y + uy * 3 * s, c)) / 3;
      };
      for (var y = Math.max(0, Math.floor(Math.min(y0, y1) - reach)); y <= Math.min(h - 1, Math.ceil(Math.max(y0, y1) + reach)); y++) {
        for (var x = Math.max(0, Math.floor(Math.min(x0, x1) - reach)); x <= Math.min(w - 1, Math.ceil(Math.max(x0, x1) + reach)); x++) {
          var dx = x + 0.5 - x0, dy = y + 0.5 - y0, along = dx * ux + dy * uy, n = dx * nx + dy * ny;
          var out = Math.max(-3 * s - along, along - len - 3 * s, 0);
          var weight = clamp((half + 1.5 * s - Math.abs(n)) / (2.5 * s), 0, 1) * Math.max(0, 1 - out / (4 * s));
          if (weight <= 0) continue;
          var mx = x0 + ux * along, my = y0 + uy * along, off = half + 2 * s, t = clamp((n + half) / (2 * half), 0, 1), at = (y * w + x) * 4;
          for (var c = 0; c < 3; c++) {
            var up = side(mx - nx * off, my - ny * off, c), down = side(mx + nx * off, my + ny * off, c);
            px[at + c] = src[at + c] + (up + (down - up) * t - src[at + c]) * weight;
          }
        }
      }
    });
    cx.putImageData(image, 0, 0);

    var out = document.createElement('canvas'); out.width = 2048; out.height = 1024;
    var g = out.getContext('2d');
    [[1024, 954, 1010, 58, 0.30], [1024, 956, 720, 34, 0.26], [134 + 0.158 * 1780, 957, 300, 26, 0.85], [134 + 0.843 * 1780, 957, 300, 26, 0.85]].forEach(function (e) {
      g.save(); g.translate(e[0], e[1]); g.scale(1, e[3] / e[2]);
      var grad = g.createRadialGradient(0, 0, 0, 0, 0, e[2]);
      grad.addColorStop(0, 'rgba(10,7,10,' + e[4] + ')');
      grad.addColorStop(0.45, 'rgba(10,7,10,' + 0.55 * e[4] + ')');
      grad.addColorStop(1, 'rgba(10,7,10,0)');
      g.fillStyle = grad; g.fillRect(-e[2], -e[2], 2 * e[2], 2 * e[2]); g.restore();
    });
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    var bh = 1780 * h / w;
    g.drawImage(cut, 134, 960 - bh, 1780, bh);
    return out;
  }

  /* ---------- renderers ---------- */
  function glRenderer(gl) {
    var vs = 'attribute vec2 a;uniform vec4 rect;uniform vec2 res;uniform float pad;varying vec2 uv;' +
      'void main(){vec2 p=rect.xy-pad+a*(rect.zw+2.0*pad);uv=(p-rect.xy)/rect.zw;gl_Position=vec4(p.x/res.x*2.0-1.0,1.0-p.y/res.y*2.0,0.0,1.0);}';
    var fs = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n' +
      'uniform sampler2D tex;uniform float blur;uniform float bias;uniform vec2 rad;varying vec2 uv;' +
      'void main(){if(blur<0.5){gl_FragColor=texture2D(tex,uv,-0.35);return;}vec4 sum=vec4(0.0);float total=0.0;' +
      'for(int i=0;i<28;i++){float f=float(i)+0.5;float r=sqrt(f/28.0);float an=f*2.399963;float w=exp(-2.0*r*r);' +
      'sum+=texture2D(tex,uv+vec2(cos(an),sin(an))*r*rad,bias)*w;total+=w;}gl_FragColor=sum/total;}';
    var program = gl.createProgram();
    [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(function (d) {
      var sh = gl.createShader(d[0]); gl.shaderSource(sh, d[1]); gl.compileShader(sh); gl.attachShader(program, sh);
    });
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
    gl.useProgram(program);
    var buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    var a = gl.getAttribLocation(program, 'a');
    gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    var loc = {};
    ['rect', 'res', 'pad', 'blur', 'bias', 'rad'].forEach(function (n) { loc[n] = gl.getUniformLocation(program, n); });
    var aniso = gl.getExtension('EXT_texture_filter_anisotropic');
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    var tex = textures.map(function (source) {
      var t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.generateMipmap(gl.TEXTURE_2D);
      if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(4, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
      return t;
    });
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    return {
      draw: function (list) {
        var dpr = Math.min(window.devicePixelRatio || 1, 2);
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
        gl.uniform2f(loc.res, W, H);
        list.forEach(function (q) {
          var blur = q.sigma > 0.06;
          gl.bindTexture(gl.TEXTURE_2D, tex[q.tex]);
          gl.uniform4f(loc.rect, q.x, q.y, q.w, q.h);
          gl.uniform1f(loc.pad, blur ? 2.2 * q.sigma : 0);
          gl.uniform1f(loc.blur, blur ? 1 : 0);
          gl.uniform1f(loc.bias, Math.log2(Math.max(1, q.sigma * dpr * 0.55)));
          gl.uniform2f(loc.rad, 2 * q.sigma / q.w, 2 * q.sigma / q.h);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        });
      },
      destroy: function () {
        tex.forEach(function (t) { gl.deleteTexture(t); });
        gl.deleteBuffer(buffer); gl.deleteProgram(program);
      }
    };
  }

  function flatRenderer(ctx) {
    return {
      draw: function (list) {
        var dpr = Math.min(window.devicePixelRatio || 1, 2);
        ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        list.forEach(function (q) {
          ctx.filter = q.sigma > 0.06 ? 'blur(' + q.sigma * dpr + 'px)' : 'none';
          ctx.drawImage(textures[q.tex], q.x, q.y, q.w, q.h);
        });
      },
      destroy: function () {}
    };
  }

  function createRenderer() {
    var gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
    if (gl) {
      var made = glRenderer(gl);
      if (made) return made;
      var fresh = canvas.cloneNode(false); canvas.replaceWith(fresh); canvas = fresh;
    }
    var ctx = canvas.getContext('2d');
    return ctx ? flatRenderer(ctx) : null;
  }

  canvas.addEventListener('webglcontextlost', function (e) {
    e.preventDefault(); renderer = null; clearTimeout(timer);
  }, { signal: signal });
  canvas.addEventListener('webglcontextrestored', function () {
    if (!textures) return;
    renderer = createRenderer(); layout(); schedule();
  }, { signal: signal });

  /* ---------- easing and motion ---------- */
  function bez(t, p1, p2) { var m = 1 - t; return 3 * m * m * t * p1 + 3 * m * t * t * p2 + t * t * t; }
  function solve(value, p1, p2) {
    var lo = 0, hi = 1;
    for (var i = 0; i < 24; i++) { var mid = (lo + hi) / 2; if (bez(mid, p1, p2) < value) lo = mid; else hi = mid; }
    return (lo + hi) / 2;
  }
  var ease = function (x) { return bez(solve(x, 0.51, 0), 0, 0.98); };
  var easeInverse = function (e) { return bez(solve(e, 0, 0.98), 0.51, 0); };

  function canAuto() { return armed && !reduced.matches && renderer && !move && !pointer && !keyFocus && !document.hidden; }
  function schedule() {
    clearTimeout(timer);
    if (!alive || !canAuto()) return;
    timer = setTimeout(function () { if (canAuto()) step(1, false); }, HOLD);
  }

  function announce(index) { status.textContent = BIKES[mod(index)].name; }

  function settle(to) {
    cancelAnimationFrame(raf); move = null; pos = to; render();
    if (queued) { var q = queued; queued = 0; step(q, true); } else schedule();
  }

  function tick(now) {
    if (!move || !alive) return;
    var x = clamp((now - move.start) / DURATION, 0, 1);
    if (x >= 1) return settle(move.to);
    pos = move.from + (move.to - move.from) * ease(x);
    render();
    raf = requestAnimationFrame(tick);
  }

  function run(from, to, start) {
    clearTimeout(timer); cancelAnimationFrame(raf);
    if (reduced.matches) return settle(to);
    move = { from: from, to: to, start: start };
    raf = requestAnimationFrame(tick);
  }

  function step(dir, byUser) {
    var base = Math.round(pos);
    if (byUser) announce(base + dir);
    run(base, base + dir, performance.now());
  }

  // Continue the same curve from wherever the bike is now.
  function join(target) {
    if (reduced.matches || Math.abs(target - pos) < 1e-4) return settle(target);
    var remaining = Math.min(1, Math.abs(target - pos)), dir = Math.sign(target - pos);
    run(target - dir, target, performance.now() - easeInverse(1 - remaining) * DURATION);
  }

  function arrow(dir) {
    if (pointer) return;
    keyFocus = !!(document.activeElement && root.contains(document.activeElement) && document.activeElement.matches(':focus-visible'));
    if (move) queued = dir; else step(dir, true);
  }
  prevBtn.addEventListener('click', function () { arrow(-1); }, { signal: signal });
  nextBtn.addEventListener('click', function () { arrow(1); }, { signal: signal });

  /* ---------- drag ---------- */
  drag.addEventListener('pointerdown', function (e) {
    if (pointer || (e.pointerType === 'mouse' && e.button !== 0) || !geo) return;
    pointer = { id: e.pointerId, x: e.clientX, y: e.clientY, active: false, from: pos, dest: move ? move.to : Math.round(pos), trail: [{ t: performance.now(), x: e.clientX }] };
    cancelAnimationFrame(raf); move = null; queued = 0; clearTimeout(timer);
    try { drag.setPointerCapture(e.pointerId); } catch (err) {}
  }, { signal: signal });

  drag.addEventListener('pointermove', function (e) {
    if (!pointer || e.pointerId !== pointer.id) return;
    var dx = e.clientX - pointer.x, dy = e.clientY - pointer.y;
    if (!pointer.active) {
      if (Math.abs(dx) < 5 || Math.abs(dx) <= Math.abs(dy)) return;
      pointer.active = true; root.classList.add('hv-grabbing');
    }
    var now = performance.now();
    pointer.trail.push({ t: now, x: e.clientX });
    while (pointer.trail.length > 2 && now - pointer.trail[0].t > 90) pointer.trail.shift();
    pos = pointer.from - dx / geo.step;
    render();
  }, { signal: signal });

  function release(e) {
    if (!pointer || e.pointerId !== pointer.id) return;
    var p = pointer; pointer = null; root.classList.remove('hv-grabbing');
    if (!p.active) return join(p.dest);
    var first = p.trail[0], last = p.trail[p.trail.length - 1];
    var speed = performance.now() - last.t >= 90 || last.t === first.t ? 0 : (last.x - first.x) / (last.t - first.t);
    var target = Math.round(pos);
    if (Math.abs(speed) > 0.45 && e.type !== 'pointercancel') target = speed < 0 ? Math.ceil(pos) : Math.floor(pos);
    if (mod(target) !== mod(Math.round(p.from))) announce(target);
    join(target);
  }
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (type) {
    drag.addEventListener(type, release, { signal: signal });
  });

  /* ---------- pauses ---------- */
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) clearTimeout(timer); else schedule();
  }, { signal: signal });
  reduced.addEventListener('change', function () {
    if (reduced.matches) { clearTimeout(timer); if (move) settle(move.to); } else schedule();
  }, { signal: signal });
  root.addEventListener('focusin', function (e) {
    if (e.target.matches('button:focus-visible')) { keyFocus = true; clearTimeout(timer); }
  }, { signal: signal });
  root.addEventListener('focusout', function () {
    later(function () {
      var el = document.activeElement;
      var next = !!(el && root.contains(el) && el.matches('button:focus-visible'));
      if (next !== keyFocus) { keyFocus = next; schedule(); }
    }, 0);
  }, { signal: signal });

  /* ---------- word ---------- */
  function fitWord() {
    var ctx = document.createElement('canvas').getContext('2d');
    var font = function (size) { return '450 ' + size + 'px "Albert Sans"'; };
    ctx.font = font(100);
    var size = 100 * 198.5 / ctx.measureText('T').actualBoundingBoxAscent;
    ctx.font = font(size);
    var letters = [['R', 22.5, 185], ['I', 214.5, 245.5], ['D', 282.5, 464], ['E', 495, 640], ['O', 760, 978], ['U', 1010, 1187], ['T', 1212, 1379.5]];
    wordSvg.replaceChildren.apply(wordSvg, letters.map(function (l) {
      var m = ctx.measureText(l[0]);
      var sx = (l[2] - l[1]) / (m.actualBoundingBoxLeft + m.actualBoundingBoxRight);
      var text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      text.setAttribute('font-size', size);
      text.setAttribute('transform', 'translate(' + (l[1] - 22.5 + m.actualBoundingBoxLeft * sx) + ',198.5) scale(' + sx + ',1)');
      text.textContent = l[0];
      return text;
    }));
  }

  /* ---------- load ---------- */
  function loadImage(url) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = function () { resolve(img); };
      img.onerror = reject;
      img.src = url;
    });
  }

  function reveal() {
    if (revealed || !alive) return;
    revealed = true;
    root.classList.remove('hv-pending');
    if (!reduced.matches && root.animate) {
      [[word, 0], [canvas, 60], [nav, 120], [prevBtn, 150], [nextBtn, 150], [panel, 150]].forEach(function (item) {
        animations.push(item[0].animate(
          [{ opacity: 0, translate: '0 16px' }, { opacity: 1, translate: '0 0' }],
          { duration: 850, delay: item[1], easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' }
        ));
      });
    }
    later(function () { armed = true; schedule(); }, 1000);
  }

  root.classList.add('hv-pending');
  layout();
  var observer = new ResizeObserver(layout);
  observer.observe(root);

  var fontReady = document.fonts.load('450 100px "Albert Sans"').then(function (faces) {
    if (!alive) return;
    if (faces.length) fitWord();
    layout();
  });
  var sheetReady = loadImage(WEBP).catch(function () { return loadImage(SHEET); }).then(function (img) {
    if (!alive) return;
    textures = BIKES.map(function (bike) { return buildTexture(img, bike); });
    renderer = createRenderer();
    render(); schedule();
  });
  sheetReady.catch(function (err) { console.error('[halven] bike sheet not loaded', err); });
  Promise.allSettled([fontReady, sheetReady]).then(function () {
    if (alive) requestAnimationFrame(reveal);
  });
  later(reveal, 6000);

  return function cleanup() {
    alive = false;
    cancelAnimationFrame(raf);
    clearTimeout(timer);
    timeouts.forEach(clearTimeout);
    observer.disconnect();
    animations.forEach(function (a) { a.cancel(); });
    if (renderer) renderer.destroy();
    renderer = null;
    root.classList.remove('hv-pending', 'hv-grabbing');
  };
})
/* @end hero */
