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

/* @section ring */
(function (root, { signal } = {}) {
  const own = new AbortController();
  if (signal) signal.addEventListener('abort', () => own.abort());
  const on = (el, type, fn, opts) => el.addEventListener(type, fn, Object.assign({ signal: own.signal }, opts));
  const $ = (s) => root.querySelector(s);
  const doc = root.ownerDocument, win = doc.defaultView;
  const motionQuery = win.matchMedia('(prefers-reduced-motion: reduce)');
  let reduced = motionQuery.matches;
  on(motionQuery, 'change', () => { reduced = motionQuery.matches; });

  /* ---------- head ---------- */
  const added = [];
  const oldTitle = doc.title, oldLang = doc.documentElement.lang;
  doc.title = 'OMBRY, night portraits';
  doc.documentElement.lang = 'en';
  function headNode(tag, attrs, find) {
    let el = find && doc.head.querySelector(find);
    if (!el) { el = doc.createElement(tag); doc.head.appendChild(el); added.push(el); }
    for (const k in attrs) el.setAttribute(k, attrs[k]);
    return el;
  }
  headNode('meta', { name: 'description', content: "OMBRY is a photographer's portfolio of night portraits in the rain, hung as prints on a ring you can turn, tilt and open." }, 'meta[name="description"]');
  headNode('meta', { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' }, 'meta[name="viewport"]');
  const themeMeta = headNode('meta', { name: 'theme-color', content: '#fcf7fc' }, 'meta[name="theme-color"]');
  headNode('link', { rel: 'icon', type: 'image/svg+xml', href: 'data:image/svg+xml,' + encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' width='32' height='32' viewBox='0 0 32 32'><rect width='32' height='32' fill='#4a1448'/><rect x='10.5' y='10.5' width='11' height='11' fill='none' stroke='#fcf7fc' stroke-width='3'/></svg>") }, 'link[rel="icon"]');
  headNode('link', { rel: 'preconnect', href: 'https://images.higgs.ai', crossorigin: '' });
  for (const href of ['https://fonts.gstatic.com/s/roboto/v51/KFO7CnqEu92Fr1ME7kSn66aGLdTylUAMa3yUBA.woff2', 'https://fonts.gstatic.com/s/arvo/v23/tDbM2oWUg0MKoZw1-LPK8w.woff2']) {
    headNode('link', { rel: 'preload', as: 'font', type: 'font/woff2', crossorigin: '', href });
  }

  /* ---------- data ---------- */
  const CDN = 'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/';
  const FILES = ['hf_20261122_104107_4bafcf96-fa68-439e-85bb-af0d6b852e6c.png', 'hf_20261122_104106_ea17bea1-c68a-4d63-8805-44540b71f692.png', 'hf_20261122_104106_ff428d1d-9435-40f4-a91a-a694b86d7051.png', 'hf_20261122_104106_da9ea015-80a7-4acf-b00c-4140b08fcc00.png'];
  const STORY = {
    A: ['Street rain', 'Nocturnal', ['Shot after midnight, in steady rain', 'with one street lamp to light the face,', 'and the wet road as a reflector.']],
    B: ['Window rain', 'Tailored', ['Seen from the dry side of a window,', 'where every drop bends the city lights,', 'and the face is left half found.']],
    C: ['Quiet hours', 'Profiles', ['An hour between the last two trams,', 'spent waiting for a person to turn away', 'just far enough from the lights.']],
    D: ['Night coats', 'Wet street', ['Long wool, high collars, cold hands', 'photographed slowly on a long walk home', 'as the shop signs went out late.']],
    E: ['River night', 'Cine stills', ['Made along the river after a storm,', 'on fast film pushed two stops for grain', 'then printed softly on warm rag.']],
    F: ['Empty roads', 'Wet street', ['The city after everyone has gone in', 'with only the things they have left out', 'lying in the light of the lamps.']]
  };
  /* title, sheet, cell, width, height, gap, keepX, keepY, placeholder, story, border */
  const TABLE = [
    ['Wool night', 1, 0, 197, 378, 96, .5, .2, '#33172f', 'D', 0],
    ['Clear rain', 0, 0, 293, 438, 62, .5, .5, '#2b2029', 'A', 0],
    ['Glass rain', 0, 1, 222, 333, 16, .5, .5, '#3c2a45', 'B', 0],
    ['Lamp light', 0, 2, 216, 374, 30, .5, .5, '#4a3d50', 'A', 1],
    ['Lilac knot', 0, 3, 233, 370, 74, .5, .5, '#30212f', 'D', 0],
    ['Walks home', 1, 1, 217, 404, 48, 1, .5, '#3f2a48', 'D', 0],
    ['Wet stones', 1, 2, 384, 400, 48, .5, .75, '#38263b', 'F', 0],
    ['Back seats', 1, 3, 336, 360, 48, .5, .35, '#35293a', 'B', 0],
    ['Lilac hood', 2, 0, 376, 432, 48, .5, .2, '#5b465f', 'A', 0],
    ['Stone step', 2, 1, 344, 384, 48, .5, .75, '#3a2f3d', 'D', 0],
    ['Night tram', 2, 3, 392, 416, 48, .5, .65, '#443448', 'C', 1],
    ['Shared sky', 3, 0, 328, 372, 48, .5, .3, '#392638', 'E', 0],
    ['River rail', 3, 1, 368, 420, 48, .5, .3, '#33283a', 'E', 0],
    ['Warm doors', 3, 3, 373, 392, 48, .5, .2, '#3b2230', 'B', 0]
  ];
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const THEMES = {
    light: { css: '#fcf7fc', page: hex('#fcf7fc'), ink: hex('#4a1448'), dots: hex('#dccedc'), inkCss: '#4a1448', mutedCss: '#8a6689' },
    dark: { css: '#4a1448', page: hex('#4a1448'), ink: hex('#fcf7fc'), dots: hex('#714670'), inkCss: '#fcf7fc', mutedCss: '#a78aa6' }
  };

  /* ---------- math ---------- */
  const PI = Math.PI, TAN = Math.tan(PI / 12);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const mod = (a, n) => ((a % n) + n) % n;
  const wrap = (v, c) => mod(v + c / 2, c) - c / 2;
  const approach = (x, goal, rate, dt) => x + (goal - x) * (1 - Math.exp(-rate * dt));
  function bezier(x1, y1, x2, y2) {
    const f = (a, b, t) => ((1 - 3 * b + 3 * a) * t + (3 * b - 6 * a)) * t * t + 3 * a * t;
    return (x) => {
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      let lo = 0, hi = 1, t = x;
      for (let i = 0; i < 24; i++) { t = (lo + hi) / 2; if (f(x1, x2, t) < x) lo = t; else hi = t; }
      return f(y1, y2, t);
    };
  }
  const E = {
    step: bezier(.45, 0, .12, 1), open: bezier(.25, 1, .5, 1), roll: bezier(.86, 0, .07, 1),
    close: bezier(.65, .04, .4, 1), soak: bezier(.22, .24, .6, .84)
  };

  /* ---------- state ---------- */
  const canvas = $('.om-canvas'), numbersEl = $('.om-numbers'), project = $('.om-project'), thumbsEl = $('.om-thumbs');
  const thumbs = Array.from(root.querySelectorAll('.om-thumb'));
  const mark = $('.om-mark'), controls = $('.om-controls'), caption = $('.om-caption'), themeBtn = $('.om-theme'), fileInput = $('.om-file');
  const countEl = $('.om-count'), titleEl = $('.om-title'), col = $('.om-col');
  const lines = Array.from(project.querySelectorAll('.om-m > *'));
  let W = 1, H = 1, DPR = 1, S = 1, U = 1, H0 = 504, R = 1, C = 1, D = 1, tier = 'wide';
  let prints = [], custom = false;
  let T = 0, raf = 0, last = 0, stepH = 1 / 120;
  let pos = 2, goal = 2, target = 2, vel = 0, stiff = 30, goalRate = 5, snapAt = 0;
  let glides = [];
  let tilt = 0;
  const spring = (w) => ({ x: 0, v: 0, g: 0, w });
  const camPitch = spring(5), camLift = spring(3.2), camDist = spring(3);
  const tween = (value) => ({ from: value, to: value, t0: 0, dur: 0, ease: E.step, v: value });
  function run(tw, to, delay, dur, ease) {
    tw.from = tw.v; tw.to = to; tw.ease = ease;
    tw.t0 = T + (reduced ? 0 : delay); tw.dur = reduced ? .01 : dur;
  }
  function tick(tw) { tw.v = tw.dur ? lerp(tw.from, tw.to, tw.ease(clamp((T - tw.t0) / tw.dur, 0, 1))) : tw.to; return tw.v; }
  const P = tween(0), slide = tween(0);
  let veil = 0, veil1 = 0, veilFloor = 0;
  let open = null;            /* { i, t0 } */
  let openIdx = -1;           /* print that is open or still closing */
  let wheelIgnore = 0;
  let shown = 0, wanted = 0, soak = null, hoverTimer = 0;
  let dark = false, drop = null;
  let prevX = null, prevV = 0;
  let ripple = 0, rippleV = 0;
  const history = new Float32Array(256); let histAt = 0;
  let captionKey = null;
  let drag = null;
  let visitorUrls = [];
  let view = null;            /* per-frame camera */
  let boxes = [];

  /* ---------- WebGL ---------- */
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, depth: true });
  function headCleanup() {
    added.forEach((n) => n.remove());
    doc.title = oldTitle;
    doc.documentElement.lang = oldLang;
  }
  if (!gl) {
    root.classList.add('om-nogl');
    return () => { own.abort(); headCleanup(); };
  }
  const COMMON = `#version 300 es
  precision highp float;
  uniform vec3 uPageA,uPageB,uInkA,uInkB,uDotsA,uDotsB;
  uniform vec4 uDrop; uniform float uTime,uDpr; uniform vec2 uRes;
  float inNew(){
    vec2 p=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y)/uDpr;
    vec2 d=p-uDrop.xy;
    float r=uDrop.z*(1.0+uDrop.w*sin(3.0*atan(d.y,d.x+1e-5)+uTime*1.4));
    return clamp((r-length(d))*0.5+0.5,0.0,1.0);
  }`;
  const BG_V = `#version 300 es
  void main(){ vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2)); gl_Position=vec4(p*2.0-1.0,0.0,1.0); }`;
  const BG_F = COMMON + `
  out vec4 o;
  void main(){ o=vec4(mix(uPageA,uPageB,inNew()),1.0); }`;
  const PRINT_V = `#version 300 es
  precision highp float;
  in vec2 aUv;
  uniform mat4 uVP;
  uniform float uCenter,uW,uH,uSway,uFlare,uHem,uK,uR;
  out vec2 vUv; out vec3 vN;
  vec3 at(vec2 uv){
    float loose=pow(max(uv.y,0.0),1.7);
    float x=uCenter+(uv.x-0.5)*uW+uSway*loose;
    vec3 p; vec3 n;
    if(uK<0.000001){ p=vec3(x,0.0,uR); n=vec3(0.0,0.0,1.0); }
    else { float a=uK*x; float s=sin(a*0.5); p=vec3(sin(a)/uK,0.0,uR-2.0*s*s/uK); n=vec3(sin(a),0.0,cos(a)); }
    p+=n*uFlare*loose;
    p.y=-uH*uv.y+uHem*uv.y*uv.y;
    return p;
  }
  void main(){
    vUv=aUv;
    vec3 p=at(aUv);
    vec3 du=at(aUv+vec2(0.01,0.0))-p;
    vec3 dv=at(aUv+vec2(0.0,0.01))-p;
    vN=cross(dv,du);
    gl_Position=uVP*vec4(p,1.0);
  }`;
  const PRINT_F = COMMON + `
  in vec2 vUv; in vec3 vN;
  uniform sampler2D uTex,uOld;
  uniform vec4 uCrop,uCropOld;
  uniform vec2 uSize,uScreen;
  uniform float uBorder,uRoll,uSoak;
  uniform vec4 uWave; /* origin.xy, front, amplitude */
  uniform float uRamp;
  out vec4 o;
  void main(){
    vec2 uv=vUv;
    vec2 dx=dFdx(uv), dy=dFdy(uv);
    if(uv.y>1.0-uRoll) discard;
    float b=uBorder*0.062*uSize.x;
    vec2 lo=vec2(b,b)/uSize;
    vec2 span=vec2(1.0)-vec2(2.0*b,b*2.55)/uSize;
    vec2 q=(uv-lo)/span;
    vec2 qx=dx/span, qy=dy/span;
    vec3 col;
    if(uSoak<0.5){
      col=textureGrad(uTex,uCrop.xy+clamp(q,0.0,1.0)*uCrop.zw,qx*uCrop.zw,qy*uCrop.zw).rgb;
    } else {
      float aspect=uSize.x/uSize.y;
      vec2 p=vec2(uv.x*aspect,uv.y);
      vec2 rel=p-uWave.xy;
      float len=max(length(rel),1e-4);
      float d=len-uWave.z-uWave.w*sin(3.0*atan(rel.y,rel.x+1e-5)+uTime*0.7);
      float w=1.0-smoothstep(0.0,d>0.0?0.5:0.34,abs(d));
      float wet=w*w*uRamp;
      vec2 push=rel/len*wet*0.02/vec2(aspect,1.0);
      vec2 base=q-push/span;
      float spread=1.0+(exp2(3.7*wet)-1.0)*uScreen.y/600.0;
      float widen=1.0+0.42*(spread-1.0);
      vec3 a=vec3(0.0), c=vec3(0.0);
      for(int i=0;i<10;i++){
        float ang=float(i)*2.39996;
        float rad=sqrt((float(i)+0.5)/10.0)*0.62*(spread-1.0);
        vec2 s=clamp(base+vec2(cos(ang),sin(ang))*rad/uScreen/span,0.0,1.0);
        a+=textureGrad(uTex,uCrop.xy+s*uCrop.zw,qx*uCrop.zw*widen,qy*uCrop.zw*widen).rgb;
        c+=textureGrad(uOld,uCropOld.xy+s*uCropOld.zw,qx*uCropOld.zw*widen,qy*uCropOld.zw*widen).rgb;
      }
      col=mix(a/10.0,c/10.0,smoothstep(-0.26,0.26,d));
    }
    if(uBorder>0.5){
      vec2 fw=max(abs(dx)+abs(dy),vec2(1e-5))/span;
      vec2 edge=clamp(min(q,1.0-q)/fw+0.5,0.0,1.0);
      col=mix(vec3(0.961,0.949,0.965),col,edge.x*edge.y);
    }
    vec3 n=normalize(vN); if(!gl_FrontFacing) n=-n;
    col*=0.9+0.12*dot(n,normalize(vec3(-0.45,0.35,0.82)));
    if(!gl_FrontFacing){
      vec3 page=mix(uPageA,uPageB,inNew());
      float g=smoothstep(0.35,0.9,page.g);
      col=mix(col,page,mix(0.22,0.70,g))+(1.0-g)*0.09;
    }
    o=vec4(col,1.0);
  }`;
  const FLAT_V = `#version 300 es
  precision highp float;
  in vec3 aPos; in vec2 aMix;
  uniform mat4 uVP;
  out vec2 vMix; out vec3 vPos;
  void main(){ vMix=aMix; vPos=aPos; gl_Position=uVP*vec4(aPos,1.0); }`;
  const FLAT_F = COMMON + `
  in vec2 vMix; in vec3 vPos;
  uniform vec4 uClip;
  out vec4 o;
  void main(){
    if(vPos.x<uClip.x||vPos.y<uClip.y||vPos.x>uClip.z||vPos.y>uClip.w) discard;
    float m=inNew();
    vec3 page=mix(uPageA,uPageB,m);
    vec3 c=page;
    if(vMix.y<0.5) c=mix(mix(uDotsA,uDotsB,m),page,vMix.x);
    else if(vMix.y<1.5) c=mix(uInkA,uInkB,m);
    o=vec4(c,1.0);
  }`;
  const resources = [];
  function program(vs, fs, attribs) {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) console.error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s); gl.deleteShader(s);
    }
    attribs.forEach((a, i) => gl.bindAttribLocation(p, i, a));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) console.error(gl.getProgramInfoLog(p));
    const u = {};
    const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0;
    for (let i = 0; i < n; i++) { const name = gl.getActiveUniform(p, i).name; u[name] = gl.getUniformLocation(p, name); }
    resources.push(() => gl.deleteProgram(p));
    return { p, u };
  }
  const bgProg = program(BG_V, BG_F, []);
  const printProg = program(PRINT_V, PRINT_F, ['aUv']);
  const flatProg = program(FLAT_V, FLAT_F, ['aPos', 'aMix']);
  function buffer(target_, data, usage) {
    const b = gl.createBuffer();
    gl.bindBuffer(target_, b);
    if (data) gl.bufferData(target_, data, usage || gl.STATIC_DRAW);
    resources.push(() => gl.deleteBuffer(b));
    return b;
  }
  const bgVao = gl.createVertexArray();
  const gridVao = gl.createVertexArray();
  const flatVao = gl.createVertexArray();
  resources.push(() => [bgVao, gridVao, flatVao].forEach((v) => gl.deleteVertexArray(v)));
  const COLS = 12, ROWS = 14;
  let gridCount = 0;
  {
    gl.bindVertexArray(gridVao);
    const uv = [], idx = [];
    for (let j = 0; j <= ROWS; j++) for (let i = 0; i <= COLS; i++) uv.push(i / COLS, j / ROWS);
    for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) {
      const a = j * (COLS + 1) + i, b = a + 1, c = a + COLS + 1, d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
    buffer(gl.ARRAY_BUFFER, new Float32Array(uv));
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    buffer(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx));
    gridCount = idx.length;
  }
  gl.bindVertexArray(flatVao);
  const flatBuf = buffer(gl.ARRAY_BUFFER);
  gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0);
  gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 12);
  gl.bindVertexArray(null);

  const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  const textures = new Set();
  function makeTexture(source) {
    const t = gl.createTexture();
    textures.add(t);
    gl.bindTexture(gl.TEXTURE_2D, t);
    if (Array.isArray(source)) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([source[0] * 255, source[1] * 255, source[2] * 255, 255]));
    } else {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    }
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    return t;
  }
  function dropTexture(t) { gl.deleteTexture(t); textures.delete(t); }

  /* ---------- prints and media ---------- */
  function makePrint(o) {
    return Object.assign({ sway: 0, swayV: 0, flare: 0, flareV: 0, dSway: 0, dFlare: 0, hem: 0, roll: tween(0), rank: 0, hidden: 0, c: 0, w: 100, h: 100, x: 0 }, o);
  }
  function defaultPrints() {
    return TABLE.map((r) => {
      const ph = hex(r[8]), s = STORY[r[9]];
      return makePrint({
        title: r[0], sheet: r[1], cell: r[2], bw: r[3], bh: r[4], bg: r[5], keep: [r[6], r[7]], color: r[8], border: r[10],
        tex: makeTexture(ph), tw: 2, th: 3, series: s[0], mood: s[1], note: s[2]
      });
    });
  }
  const sheets = [null, null, null, null];
  const small = Math.min(win.screen.width, win.screen.height) * Math.min(win.devicePixelRatio || 1, 2) < 820;
  let alive = true;
  function loadSheet(n) {
    const original = CDN + FILES[n];
    const optimised = 'https://images.higgs.ai/?default=1&output=webp&url=' + encodeURIComponent(original) + '&w=' + (small ? 1400 : 2336) + '&q=85';
    const attempt = (url, fallback) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => { if (alive) useSheet(n, img, url); };
      img.onerror = () => { if (alive && fallback) attempt(fallback, null); };
      img.src = url;
    };
    attempt(optimised, original);
  }
  function useSheet(n, img, url) {
    const cw = img.naturalWidth / 2, ch = img.naturalHeight / 2, trim = Math.ceil(img.naturalWidth * .004);
    const sheet = { url, cells: {} };
    sheets[n] = sheet;
    TABLE.forEach((r) => {
      if (r[1] !== n) return;
      const c = doc.createElement('canvas');
      c.width = Math.round(cw - trim * 2); c.height = Math.round(ch - trim * 2);
      c.getContext('2d').drawImage(img, (r[2] % 2) * cw + trim, Math.floor(r[2] / 2) * ch + trim, c.width, c.height, 0, 0, c.width, c.height);
      sheet.cells[r[2]] = c;
    });
    applySheet(n);
  }
  function applySheet(n) {
    if (custom || !sheets[n]) return;
    prints.forEach((p) => {
      if (p.sheet !== n || p.ready) return;
      const c = sheets[n].cells[p.cell];
      dropTexture(p.tex);
      p.tex = makeTexture(c); p.tw = c.width; p.th = c.height; p.ready = true;
    });
    if (openIdx >= 0) paintThumbs();
  }

  /* ---------- layout ---------- */
  function layout() {
    W = Math.max(1, root.clientWidth); H = Math.max(1, root.clientHeight);
    DPR = Math.min(win.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
    tier = W / H <= 1.05 ? 'tall' : (H <= 520 || W <= 860) ? 'short' : 'wide';
    S = tier === 'tall' ? Math.min(.46 * H / 504, W / 430) : Math.min(W / 1180, Math.min(.56 * H, Math.max(560, .315 * W)) / 504);
    H0 = 504 * S; U = Math.max(S, .68); D = (H / 2) / TAN;
    let run_ = 0;
    prints.forEach((p, i) => {
      let gap;
      if (custom) {
        p.h = Math.round(H0 * [1, .74, .88, .66, .82][i % 5] / 4) * 4;
        p.w = Math.round(Math.min(p.h * clamp(p.aspect, .68, 1.5), .7 * W) / 8) * 8;
        p.w = Math.max(8, p.w); p.h = Math.max(4, p.h);
        gap = 32 * S;
      } else { p.w = p.bw * S; p.h = p.bh * S; gap = p.bg * S; }
      p.c = run_ + p.w / 2;
      run_ += p.w + gap;
    });
    C = Math.max(run_, 2 * PI * 420 * S);
    R = C / (2 * PI);
  }
  function railPx(u) {
    const n = prints.length, i = Math.floor(u), f = u - i;
    const at = (k) => prints[mod(k, n)].c + Math.floor(k / n) * C;
    return lerp(at(i), at(i + 1), f);
  }
  const nextDist = () => { const i = Math.round(pos); return Math.max(1, Math.abs(railPx(i + 1) - railPx(i))); };
  const current = () => mod(Math.round(pos), prints.length);

  /* ---------- camera ---------- */
  function cameraTargets(pitch) {
    const steep = 1 - Math.cos(pitch), s = Math.abs(Math.sin(pitch));
    let dist = Math.max(R + D, (2 * R * s + H0 * Math.cos(pitch)) / (.92 * 2 * TAN));
    if (W < H) dist = Math.max(dist, 2 * R * s / (.92 * 2 * TAN * W / H));
    return { lift: -H0 * (.546 - .322 * steep), dist };
  }
  function stepSpring(s, target_, dt) {
    if (reduced) { s.g = s.x = target_; s.v = 0; return; }
    s.g = approach(s.g, target_, 5, dt);
    s.v += (s.w * s.w * (s.g - s.x) - 2 * s.w * s.v) * dt;
    s.x += s.v * dt;
  }
  function snapCamera() {
    const c = cameraTargets(tilt);
    for (const [s, v] of [[camPitch, tilt], [camLift, c.lift], [camDist, c.dist]]) { s.x = s.g = v; s.v = 0; }
  }
  function openBox(i) {
    const p = prints[i];
    let zoom, cx, top;
    if (tier === 'wide') {
      zoom = Math.max(1, Math.min(.72 * H / p.h, .42 * W / p.w)); cx = .27 * W; top = H / 2 - zoom * (p.h / 2 + 8 * U);
    } else {
      const th = thumbs[0].offsetHeight;
      if (tier === 'short') {
        const room = Math.max(40, H - 72 - (th + 8) - 10);
        zoom = Math.min(room / p.h, .39 * W / p.w); cx = .235 * W; top = 72 + (room - zoom * p.h) / 2;
      } else {
        const head = W <= 560 ? 108 : 100;
        const room = Math.max(40, col.offsetTop - 16 - (th + 8) - head);
        zoom = Math.min(room / p.h, .78 * W / p.w); cx = W / 2; top = head + (room - zoom * p.h) / 2;
      }
    }
    return { zoom, cx, top };
  }
  function makeView() {
    const Pv = P.v;
    let pitch = camPitch.x, lift = camLift.x, dist = camDist.x, pan = 0;
    let shift = .0714 * H0 * Math.cos(pitch);
    let box = null;
    if (openIdx >= 0) {
      box = openBox(openIdx);
      pitch = lerp(pitch, 0, Pv); shift = lerp(shift, 0, Pv);
      dist = lerp(dist, R + D / box.zoom, Pv);
      lift = lerp(lift, (box.top - H / 2) / box.zoom, Pv);
      pan = lerp(0, (W / 2 - box.cx) / box.zoom, Pv);
    }
    const s = Math.sin(pitch), c = Math.cos(pitch);
    const eye = [pan, lift + s * dist, c * dist];
    /* view rows: right (1,0,0), up (0,c,-s), back (0,s,c) */
    const tx = -eye[0], ty = -(c * eye[1] - s * eye[2]), tz = -(s * eye[1] + c * eye[2]);
    const f = 1 / TAN, a = W / H, near = 20, far = 16000;
    const k = (far + near) / (near - far), l = 2 * far * near / (near - far), sh = 2 * shift / H;
    const m = new Float32Array([
      f / a, 0, 0, 0,
      0, f * c - sh * s, k * s, -s,
      0, -f * s - sh * c, k * c, -c,
      f / a * tx, f * ty + sh * tz, k * tz + l, -tz
    ]);
    return { m, pitch, box, flat: Pv * Pv, k: (1 - Pv * Pv) / R };
  }
  function screen(x, y, z) {
    const m = view.m;
    const w = m[3] * x + m[7] * y + m[11] * z + m[15];
    return {
      x: ((m[0] * x + m[4] * y + m[8] * z + m[12]) / w * .5 + .5) * W,
      y: (.5 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / w * .5) * H,
      w
    };
  }
  function curve(x) {
    const k = view.k;
    if (k < 0.000001) return { x, z: R, nx: 0, nz: 1 };
    const a = k * x, s = Math.sin(a / 2);
    return { x: Math.sin(a) / k, z: R - 2 * s * s / k, nx: Math.sin(a), nz: Math.cos(a) };
  }
  function printPoint(p, u, v) {
    const loose = Math.pow(v, 1.7);
    const c = curve(p.x + (u - .5) * p.w + p.dSway * loose);
    const fl = p.dFlare * loose;
    return screen(c.x + c.nx * fl, -p.h * v + p.hem * v * v, c.z + c.nz * fl);
  }
  const rollOf = (p) => Math.max(p.roll.v, veil * smooth((Math.abs(p.x / R) - PI / 2) / (.35 * PI)));
  const facing = (p) => Math.cos(p.x / R * (1 - view.flat));
  function outline(p) {
    const vm = 1 - rollOf(p), pts = [];
    for (let i = 0; i <= 4; i++) pts.push(printPoint(p, i / 4, 0));
    pts.push(printPoint(p, 1, vm / 2));
    for (let i = 4; i >= 0; i--) pts.push(printPoint(p, i / 4, vm));
    pts.push(printPoint(p, 0, vm / 2));
    return pts;
  }
  function signedDistance(pts, x, y) {
    let inside = false, best = 1e9;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const a = pts[i], b = pts[j];
      if ((a.y > y) !== (b.y > y) && x < (b.x - a.x) * (y - a.y) / (b.y - a.y) + a.x) inside = !inside;
      const dx = b.x - a.x, dy = b.y - a.y;
      const t = clamp(((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
      best = Math.min(best, Math.hypot(x - a.x - dx * t, y - a.y - dy * t));
    }
    return inside ? best : -best;
  }
  function hit(x, y) {
    let found = -1, depth = 1e9;
    prints.forEach((p, i) => {
      if (facing(p) < .15 || rollOf(p) >= .993) return;
      if (signedDistance(outline(p), x, y) <= 0) return;
      const d = printPoint(p, .5, .5).w;
      if (d < depth) { depth = d; found = i; }
    });
    return found;
  }

  /* ---------- turning ---------- */
  function glide(delta) {
    if (!delta) return;
    const dur = Math.min(2.2, 1.5 + .2 * Math.max(0, Math.abs(delta) - 1));
    glides.push({ t: 0, dur: reduced ? .01 : dur, delta, done: 0 });
  }
  function stepArrow(dir) { target = Math.round(target); goalRate = 5; stiff = 30; snapAt = 0; glide(dir); }

  /* ---------- project ---------- */
  function cover(p, aspectInner) {
    const ta = p.tw / p.th;
    let fx = 1, fy = 1;
    if (ta > aspectInner) fx = aspectInner / ta; else fy = ta / aspectInner;
    return [p.keep[0] * (1 - fx), p.keep[1] * (1 - fy), fx, fy];
  }
  function fillProject(i) {
    const p = prints[i], n = prints.length;
    const pad = (v) => String(v).padStart(2, '0');
    $('.om-no').textContent = 'NO ' + pad(i + 1) + ' / ' + pad(n);
    $('.om-name').textContent = p.title;
    $('.om-series').textContent = p.series;
    $('.om-mood').textContent = p.mood;
    $('.om-shot').textContent = String(custom ? new Date().getFullYear() : 2026 - (i % 3));
    $('.om-work').textContent = custom ? 'On this device only' : 'Portraits and lighting';
    root.querySelectorAll('.om-line').forEach((el, k) => { el.textContent = p.note[k]; });
  }
  const thumbPrint = (slot) => mod(openIdx + slot, prints.length);
  function paintThumbs() {
    thumbs.forEach((b, slot) => {
      b.style.display = slot < prints.length ? '' : 'none';
      const p = prints[thumbPrint(slot)];
      const tw = b.offsetWidth || 72, th = b.offsetHeight || 54;
      if (custom) {
        b.style.backgroundImage = 'url("' + p.url + '")';
        b.style.backgroundSize = 'cover';
        b.style.backgroundPosition = 'center';
      } else {
        const sheet = sheets[p.sheet];
        b.style.backgroundColor = p.color;
        b.style.backgroundImage = sheet ? 'url("' + sheet.url + '")' : 'none';
        b.style.backgroundSize = (tw * 2) + 'px auto';
        const off = clamp(.7 * p.keep[1], 0, 1) * Math.max(0, tw * 1.5 - th);
        b.style.backgroundPosition = (-(p.cell % 2) * tw) + 'px ' + (-(Math.floor(p.cell / 2) * tw * 1.5 + off)) + 'px';
      }
      b.style.transition = 'opacity .9s cubic-bezier(.22,.61,.36,1), clip-path 1.1s cubic-bezier(.22,1,.36,1)';
    });
    markThumb();
  }
  function markThumb() { thumbs.forEach((b, slot) => { b.style.opacity = thumbPrint(slot) === wanted ? '1' : '.55'; }); }
  function want(i) { wanted = i; markThumb(); }
  function reveal(show) {
    lines.forEach((el, i) => {
      el.style.transition = show
        ? 'transform 1s cubic-bezier(.22,1,.36,1) ' + (reduced ? 0 : 1.5 + .055 * i) + 's'
        : 'transform .28s cubic-bezier(.4,0,1,1)';
      el.style.transform = show ? 'translateY(0)' : 'translateY(105%)';
    });
    thumbs.forEach((b, i) => {
      const delay = reduced ? 0 : 1.8 + .07 * i;
      b.style.transition = 'opacity .9s cubic-bezier(.22,.61,.36,1), clip-path ' + (show ? '1.1s cubic-bezier(.22,1,.36,1) ' + delay + 's' : '.28s cubic-bezier(.4,0,1,1)');
      b.style.clipPath = show ? 'inset(0 0 0% 0)' : 'inset(0 0 100% 0)';
    });
  }
  function openProject(i) {
    if (open) return;
    if (openIdx >= 0 && openIdx !== i) { prints.forEach((p) => { p.roll = tween(p.roll.v); }); P.v = P.to = P.from = 0; P.dur = 0; }
    openIdx = i; open = { i, t0: T };
    shown = wanted = i; soak = null;
    target = goal = pos; goalRate = 5; stiff = 30; snapAt = 0; glides = [];
    glide(wrap(i - pos, prints.length));
    fillProject(i);
    root.classList.add('om-open');
    project.inert = false; thumbsEl.inert = false;
    paintThumbs();
    void project.offsetWidth;
    reveal(true);
    run(P, 1, 0, 2.4, E.open);
    const sel = prints[i];
    prints.map((p, k) => ({ p, d: Math.abs(wrap(p.c - sel.c, C)), k }))
      .sort((a, b) => (a.k === i ? -1 : b.k === i ? 1 : a.d - b.d))
      .forEach((o, rank) => {
        o.p.rank = Math.min(rank, 8);
        run(o.p.roll, o.k === i ? 0 : 1, .06 * o.p.rank, 1.75, E.roll);
      });
    veilFloor = veil;
  }
  function closeProject() {
    if (!open) return;
    open = null;
    const focusInside = project.contains(doc.activeElement) || thumbsEl.contains(doc.activeElement);
    project.inert = true; thumbsEl.inert = true;
    root.classList.remove('om-open');
    clearTimeout(hoverTimer);
    reveal(false);
    const full = P.v >= .999;
    run(P, 0, .15, 2.8, E.close);
    prints.forEach((p) => run(p.roll, 0, .4 + .07 * p.rank, 2, E.close));
    run(slide, 0, .15, 2.8, E.close);
    want(openIdx);
    tilt = 0;
    if (full) snapCamera();
    if (focusInside || doc.activeElement === doc.body) canvas.focus({ preventScroll: true });
  }

  /* ---------- theme ---------- */
  function toneNodes() { return root.querySelectorAll('[data-om-tone]'); }
  function themeStart() {
    if (drop) return;
    const rr = root.getBoundingClientRect(), br = themeBtn.getBoundingClientRect();
    const cx = br.left - rr.left + br.width / 2, cy = br.top - rr.top + br.height / 2;
    const far = Math.max(Math.hypot(cx, cy), Math.hypot(W - cx, cy), Math.hypot(cx, H - cy), Math.hypot(W - cx, H - cy));
    drop = { t: 0, dur: reduced ? .01 : 1.9, cx, cy, far, from: dark ? 'dark' : 'light', to: dark ? 'light' : 'dark', r: 0, wob: .05 };
    dark = !dark;
    themeBtn.textContent = dark ? 'LIGHT' : 'DARK';
  }
  function paintDropText() {
    const rr = root.getBoundingClientRect(), a = THEMES[drop.from], b = THEMES[drop.to];
    toneNodes().forEach((el) => {
      const r = el.getBoundingClientRect();
      const x = drop.cx - (r.left - rr.left), y = drop.cy - (r.top - rr.top);
      const ang = Math.atan2(r.top - rr.top + r.height / 2 - drop.cy, r.left - rr.left + r.width / 2 - drop.cx);
      const rad = drop.r * (1 + drop.wob * Math.sin(3 * ang + T * 1.4));
      const muted = el.dataset.omTone === 'muted';
      el.style.color = 'transparent';
      el.style.backgroundImage = 'radial-gradient(circle at ' + x + 'px ' + y + 'px, ' + (muted ? b.mutedCss : b.inkCss) + ' ' + rad + 'px, ' + (muted ? a.mutedCss : a.inkCss) + ' ' + (rad + 1.5) + 'px)';
      el.style.webkitBackgroundClip = 'text';
      el.style.backgroundClip = 'text';
    });
  }
  function themeEnd() {
    toneNodes().forEach((el) => { el.style.color = ''; el.style.backgroundImage = ''; el.style.webkitBackgroundClip = ''; el.style.backgroundClip = ''; });
    root.setAttribute('data-om-theme', drop.to);
    themeMeta.setAttribute('content', THEMES[drop.to].css);
    drop = null;
  }

  /* ---------- simulation ---------- */
  function step(dt) {
    T += dt; stepH = dt;
    for (const g of glides) {
      g.t += dt;
      const now = E.step(clamp(g.t / g.dur, 0, 1)) * g.delta, inc = now - g.done;
      g.done = now; pos += inc; goal += inc; target += inc;
    }
    glides = glides.filter((g) => g.t < g.dur);
    if (snapAt && T >= snapAt) { target = Math.round(target); snapAt = 0; }
    if (reduced) { pos = goal = target; vel = 0; }
    else {
      goal = goalRate ? approach(goal, target, goalRate, dt) : target;
      vel += (stiff * (goal - pos) - 2 * Math.sqrt(stiff) * vel) * dt;
      pos += vel * dt;
    }

    const c = cameraTargets(tilt);
    stepSpring(camPitch, tilt, dt); stepSpring(camLift, c.lift, dt); stepSpring(camDist, c.dist, dt);
    tick(P); tick(slide);
    prints.forEach((p) => tick(p.roll));

    const flat = P.v * P.v;
    let vg = 0;
    if (open) vg = Math.max(veilFloor, smooth((T - open.t0) / 1.7));
    else if (openIdx >= 0) vg = clamp(14 * flat, 0, 1);
    if (reduced) veil = veil1 = vg;
    else {
      veil1 = approach(veil1, vg, vg > veil1 ? 9 : 2.4, dt);
      veil = approach(veil, veil1, veil1 > veil ? 9 : 2.4, dt);
    }
    if (!open && openIdx >= 0 && P.v <= 0 && P.to === 0 && veil < .002 && !soak && prints.every((p) => p.roll.v <= 0)) {
      veil = veil1 = 0; openIdx = -1;
    }

    /* soak */
    if (!soak && openIdx >= 0 && wanted !== shown) soak = { from: shown, to: wanted, t: 0, dur: reduced ? .01 : 2 };
    if (soak) { soak.t += dt; if (soak.t >= soak.dur) { shown = soak.to; soak = null; } }

    /* paper */
    const X = railPx(pos);
    let acc = 0, spin = 0;
    if (prevX !== null) {
      const v = (X - prevX) / dt;
      acc = clamp((v - prevV) / dt, -30000, 30000); spin = v / R; prevV = v;
    } else prevV = 0;
    prevX = X;
    for (const p of prints) {
      if (reduced) { p.sway = p.swayV = p.flare = p.flareV = p.dSway = p.dFlare = p.hem = 0; continue; }
      const w = 2 * PI * Math.sqrt(H0 / p.h);
      p.swayV += (.85 * acc - w * w * p.sway - 2 * .34 * w * p.swayV) * dt;
      p.sway = clamp(p.sway + p.swayV * dt, -.6 * p.h, .6 * p.h);
      p.flareV += (spin * spin * R - w * w * p.flare - 2 * .7 * w * p.flareV) * dt;
      p.flare = clamp(p.flare + p.flareV * dt, 0, .8 * p.h);
      p.dSway = .2 * p.h * Math.tanh(p.sway / (.2 * p.h));
      p.dFlare = .34 * p.h * Math.tanh(p.flare / (.34 * p.h));
      p.hem = (p.dSway * p.dSway + p.dFlare * p.dFlare) / (2 * p.h) * .7;
    }
    const rw = 2 * PI * 2.4;
    if (reduced) ripple = rippleV = 0;
    else { rippleV += (.1 * acc - rw * rw * ripple - 2 * .3 * rw * rippleV) * dt; ripple += rippleV * dt; }
    histAt = (histAt + 1) & 255; history[histAt] = ripple;

    if (drop) {
      drop.t += dt;
      const e = E.close(clamp(drop.t / drop.dur, 0, 1));
      drop.r = e * (1.12 * drop.far + 8); drop.wob = .05 * (1 - e);
    }
  }

  /* ---------- drawing ---------- */
  function common(pr) {
    const u = pr.u, a = THEMES[drop ? drop.from : dark ? 'dark' : 'light'], b = THEMES[drop ? drop.to : dark ? 'dark' : 'light'];
    gl.useProgram(pr.p);
    if (u.uPageA) gl.uniform3fv(u.uPageA, a.page);
    if (u.uPageB) gl.uniform3fv(u.uPageB, b.page);
    if (u.uInkA) gl.uniform3fv(u.uInkA, a.ink);
    if (u.uInkB) gl.uniform3fv(u.uInkB, b.ink);
    if (u.uDotsA) gl.uniform3fv(u.uDotsA, a.dots);
    if (u.uDotsB) gl.uniform3fv(u.uDotsB, b.dots);
    if (u.uDrop) gl.uniform4f(u.uDrop, drop ? drop.cx : 0, drop ? drop.cy : 0, drop ? drop.r : -10, drop ? drop.wob : 0);
    if (u.uTime) gl.uniform1f(u.uTime, T);
    if (u.uDpr) gl.uniform1f(u.uDpr, DPR);
    if (u.uRes) gl.uniform2f(u.uRes, canvas.width, canvas.height);
    return u;
  }
  function draw() {
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.DEPTH_TEST);
    common(bgProg);
    gl.bindVertexArray(bgVao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.frontFace(gl.CW);
    let u = common(printProg);
    gl.bindVertexArray(gridVao);
    gl.uniformMatrix4fv(u.uVP, false, view.m);
    gl.uniform1f(u.uK, view.k); gl.uniform1f(u.uR, R);
    gl.uniform1i(u.uTex, 0); gl.uniform1i(u.uOld, 1);
    prints.forEach((p, i) => {
      const roll = rollOf(p);
      if (roll >= .993) return;
      const b = p.border * .062 * p.w;
      const inner = (p.w - 2 * b) / Math.max(1, p.h - b * 2.55);
      let a = p, old = p, soaking = false;
      if (i === openIdx) {
        a = prints[soak ? soak.to : shown] || p;
        if (soak) { soaking = true; old = prints[soak.from] || p; }
      }
      gl.uniform1f(u.uCenter, p.x); gl.uniform1f(u.uW, p.w); gl.uniform1f(u.uH, p.h);
      gl.uniform1f(u.uSway, p.dSway); gl.uniform1f(u.uFlare, p.dFlare); gl.uniform1f(u.uHem, p.hem);
      gl.uniform2f(u.uSize, p.w, p.h);
      gl.uniform1f(u.uBorder, p.border); gl.uniform1f(u.uRoll, roll);
      gl.uniform1f(u.uSoak, soaking ? 1 : 0);
      gl.uniform4fv(u.uCrop, cover(a, inner));
      gl.uniform4fv(u.uCropOld, cover(old, inner));
      if (soaking) soakUniforms(u, p);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, old.tex);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, a.tex);
      gl.drawElements(gl.TRIANGLES, gridCount, gl.UNSIGNED_SHORT, 0);
    });
    drawRail();
    gl.bindVertexArray(null);
  }
  function soakUniforms(u, p) {
    const e = E.soak(clamp(soak.t / soak.dur, 0, 1));
    const zoom = view.box ? view.box.zoom : 1;
    let slot = mod(soak.to - openIdx, prints.length);
    if (slot > 3) slot = 0;
    const tw = thumbs[0].offsetWidth, th = thumbs[0].offsetHeight, gap = parseFloat(getComputedStyle(thumbsEl).columnGap) || 0;
    const ox = (rowShift + slot * (tw + gap) + tw / 2) / zoom / p.h, oy = 1 + (16 + th / 2) / zoom / p.h;
    const aspect = p.w / p.h;
    const near = Math.hypot(ox - clamp(ox, 0, aspect), oy - clamp(oy, 0, 1));
    const far = Math.hypot(Math.max(Math.abs(ox), Math.abs(ox - aspect)), Math.max(Math.abs(oy), Math.abs(oy - 1)));
    gl.uniform4f(u.uWave, ox, oy, lerp(near - .5 * .56 - .03, far + .34 + .03 + .01, e), .03 * (1 - .7 * e));
    gl.uniform1f(u.uRamp, smooth(soak.t / .14));
    gl.uniform2f(u.uScreen, p.w * zoom, p.h * zoom);
  }
  const data = [];
  function drawRail() {
    data.length = 0;
    const n = prints.length, r = 3.3 * U, size = 6.6 * U, cy = 12.5 * U;
    const sp = Math.sin(view.pitch), cp = Math.cos(view.pitch);
    const inside = [];
    for (let i = 0; i < n; i++) {
      const a = prints[i].c, b = i + 1 < n ? prints[i + 1].c : prints[0].c + C;
      const count = Math.max(1, Math.round((b - a) / (16 * U)));
      for (let k = 0; k < count; k++) {
        const x = wrap(prints[i].x + (b - a) * k / count, C);
        const ang = x / R;
        const back = Math.round(Math.abs(ang) / PI * .5 / stepH);
        const lean = Math.tanh(history[(histAt - Math.min(255, back)) & 255]) * .9 * .6 * size;
        const fade = veil * smooth((Math.abs(ang) - PI / 2) / (.35 * PI));
        const c = curve(x);
        /* tangent at level, turning toward the screen's horizontal when seen from above */
        let rx = lerp(c.nz, 1, Math.abs(sp)), rz = lerp(-c.nx, 0, Math.abs(sp));
        const len = Math.hypot(rx, rz) || 1; rx /= len; rz /= len;
        const pts = [];
        for (let s = 0; s < 10; s++) {
          const t = s / 10 * PI * 2, lx = Math.cos(t) * r, ly = Math.sin(t) * r;
          const sx = lx + lean * (ly / size + .5);
          pts.push([c.x + rx * sx, cy + ly * cp, c.z + rz * sx - ly * sp]);
        }
        for (let s = 1; s < 9; s++) for (const q of [pts[0], pts[s], pts[s + 1]]) data.push(q[0], q[1], q[2], fade, 0);
        if (Math.abs(x) < 8 * U + size) inside.push(pts);
      }
    }
    const quad = (half, z, kind) => {
      const q = [[-half, cy - half], [half, cy - half], [-half, cy + half], [half, cy - half], [half, cy + half], [-half, cy + half]];
      /* always faces the screen, so it stays a square when seen from above */
      for (const v of q) data.push(v[0], cy + (v[1] - cy) * cp, z - (v[1] - cy) * sp, 0, kind);
    };
    quad(8 * U, R + 1.5, 1);
    quad(4.5 * U, R + 2.5, 2);
    const cutStart = data.length / 5;
    for (const pts of inside) for (let s = 1; s < 9; s++) for (const q of [pts[0], pts[s], pts[s + 1]]) data.push(q[0], q[1], R + 3.5, 0, 2);
    const total = data.length / 5;

    const u = common(flatProg);
    gl.bindVertexArray(flatVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, flatBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.DYNAMIC_DRAW);
    gl.uniformMatrix4fv(u.uVP, false, view.m);
    gl.uniform4f(u.uClip, -1e6, -1e6, 1e6, 1e6);
    gl.drawArrays(gl.TRIANGLES, 0, cutStart);
    if (total > cutStart) {
      gl.uniform4f(u.uClip, -8 * U, cy - 8 * U, 8 * U, cy + 8 * U);
      gl.drawArrays(gl.TRIANGLES, cutStart, total - cutStart);
    }
  }

  /* ---------- overlay ---------- */
  let numberEls = [], rowShift = 0;
  function buildNumbers() {
    numbersEl.textContent = '';
    numberEls = prints.map((p, i) => {
      const s = doc.createElement('span');
      s.textContent = String(i + 1).padStart(2, '0');
      s.dataset.omTone = 'muted';
      numbersEl.appendChild(s);
      p.hidden = 0;
      return s;
    });
  }
  function overlay(dt) {
    const rr = root.getBoundingClientRect();
    boxes = [mark, controls, caption].map((el) => el.getBoundingClientRect())
      .map((r) => ({ l: r.left - rr.left, t: r.top - rr.top, r: r.right - rr.left, b: r.bottom - rr.top }));
    let front = 0;
    prints.forEach((p, i) => { if (Math.abs(p.x) < Math.abs(prints[front].x)) front = i; });
    const outlines = prints.map((p) => (facing(p) > .08 && rollOf(p) < .993 ? outline(p) : null));
    const depths = prints.map((p) => printPoint(p, .5, .5).w);
    prints.forEach((p, i) => {
      const el = numberEls[i], c = curve(p.x - p.w / 2 + 8 * U);
      const q = screen(c.x, 30 * U, c.z);
      let goalH = 0;
      for (let j = 0; j < prints.length; j++) {
        if (j === i || !outlines[j]) continue;
        const gain = clamp((facing(prints[j]) - .08) / .3, 0, 1) * clamp((screen(c.x, 30 * U, c.z).w - depths[j] - 4) / 60, 0, 1);
        if (gain <= 0) continue;
        goalH = Math.max(goalH, smooth((signedDistance(outlines[j], q.x, q.y - 8) + 6) / 16) * gain);
      }
      p.hidden = reduced ? goalH : approach(p.hidden, goalH, 11, dt);
      let alpha = (.28 + .72 * smooth((facing(p) + .2) / .7)) * (1 - rollOf(p)) * (1 - p.hidden);
      const w = el.offsetWidth, h = el.offsetHeight;
      const x = q.x, y = q.y - 8 - h;
      if (q.w <= 0 || x < 0 || y < 0 || x + w > W || y + h > H || boxes.some((b) => x < b.r && x + w > b.l && y < b.b && y + h > b.t)) alpha = 0;
      el.style.transform = 'translate(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px)';
      el.style.opacity = alpha.toFixed(3);
      const tone = i === front ? 'ink' : 'muted';
      if (el.dataset.omTone !== tone) el.dataset.omTone = tone;
    });

    if (openIdx >= 0) {
      const p = prints[openIdx];
      const corner = printPoint(p, 0, 1);
      const tw = thumbs[0].offsetWidth, gap = parseFloat(getComputedStyle(thumbsEl).columnGap) || 0;
      const count = Math.min(4, prints.length), rowW = count * tw + (count - 1) * gap;
      let left = corner.x;
      if (tier !== 'wide' && view.box) {
        const restX = view.box.cx - view.box.zoom * p.w / 2 + slide.v;
        const limit = tier === 'short' ? .47 * W - 10 : W - 12;
        rowShift = clamp(restX, 12, Math.max(12, limit - rowW)) - restX;
        left += rowShift;
      } else rowShift = 0;
      thumbsEl.style.transform = 'translate(' + left.toFixed(2) + 'px,' + (corner.y + (tier === 'wide' ? 16 : 8)).toFixed(2) + 'px)';
    }

    setCaption(open && T - open.t0 >= (reduced ? .01 : 2.4) ? open.i : current());
  }
  function setCaption(i) {
    const n = prints.length, pad = (v) => String(v).padStart(2, '0');
    const count = pad(i + 1) + ' / ' + pad(n), title = prints[i].title;
    if (countEl.textContent !== count) countEl.textContent = count;
    if (captionKey === title) return;
    const first = captionKey === null;
    captionKey = title;
    titleEl.textContent = title;
    if (!first && !reduced && titleEl.animate) titleEl.animate([{ transform: 'translateY(105%)' }, { transform: 'translateY(0)' }], { duration: 900, easing: 'cubic-bezier(.16,1,.3,1)' });
  }

  function frame(now) {
    raf = win.requestAnimationFrame(frame);
    const dt = clamp((now - last) / 1000 || 1 / 60, 1 / 240, 1 / 30);
    last = now;
    step(dt / 2); step(dt / 2);
    render(dt);
  }
  function render(dt) {
    if (gl.isContextLost()) return;
    const X = railPx(pos);
    prints.forEach((p, i) => { p.x = wrap(p.c - X, C) + (i === openIdx ? slideOffset() : 0); });
    view = makeView();
    draw();
    overlay(dt);
    if (drop) { paintDropText(); if (drop.t >= drop.dur) themeEnd(); }
  }
  const slideOffset = () => (openIdx >= 0 ? slide.v / Math.max(1, openBox(openIdx).zoom) : 0);

  function resize() {
    layout();
    prevX = null; prevV = 0; ripple = rippleV = 0; history.fill(0);
    prints.forEach((p) => { p.sway = p.swayV = p.flare = p.flareV = p.dSway = p.dFlare = p.hem = 0; });
    slide.v = slide.from = slide.to = 0; slide.dur = 0;
    snapCamera();
    if (openIdx >= 0) paintThumbs();
    render(1 / 60);
  }

  /* ---------- visitor photos ---------- */
  let loading = 0;
  async function loadFiles(list) {
    const files = Array.from(list).filter((f) => f.type.startsWith('image/')).slice(0, 24);
    if (!files.length) return;
    const ticket = ++loading;
    const items = [];
    for (const file of files) {
      try {
        const bmp = await createImageBitmap(file);
        const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
        const c = doc.createElement('canvas');
        c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k));
        c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
        bmp.close();
        items.push({ file, canvas: c });
      } catch (err) { /* not a readable image: skip it */ }
    }
    if (!alive || ticket !== loading || !items.length) return;
    if (open) closeProject();
    clearTimeout(hoverTimer);
    prints.forEach((p) => dropTexture(p.tex));
    visitorUrls.forEach((u) => URL.revokeObjectURL(u));
    visitorUrls = [];
    custom = true;
    prints = items.map((it) => {
      const url = URL.createObjectURL(it.file);
      visitorUrls.push(url);
      return makePrint({
        title: it.file.name.replace(/\.[^.]+$/, '') || it.file.name, keep: [.5, .5], border: 0,
        tex: makeTexture(it.canvas), tw: it.canvas.width, th: it.canvas.height, aspect: it.canvas.width / it.canvas.height, url,
        series: 'Your photos', mood: 'As loaded', note: ['Your photograph, hung on the ring.', 'It has not been uploaded anywhere', 'and is gone when the page closes.']
      });
    });
    pos = goal = target = 0; vel = 0; glides = []; snapAt = 0;
    open = null; openIdx = -1; soak = null; shown = wanted = 0; veil = veil1 = 0;
    P.v = P.from = P.to = 0; P.dur = 0;
    captionKey = null;
    buildNumbers();
    resize();
  }

  /* ---------- input ---------- */
  on(root, 'wheel', (e) => {
    if (e.ctrlKey) return;
    e.preventDefault();
    if (open) { closeProject(); wheelIgnore = T + .9; return; }
    if (T < wheelIgnore) { wheelIgnore = Math.max(wheelIgnore, T + .25); return; }
    const unit = e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? H : 1;
    const d = (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * unit;
    if (!d) return;
    target += d / nextDist();
    goalRate = 5; stiff = 30; snapAt = T + .16;
  }, { passive: false });

  const local = (e) => { const r = root.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  on(canvas, 'pointerdown', (e) => {
    if (e.button > 0 || drag) return;
    canvas.setPointerCapture(e.pointerId);
    const p = local(e);
    drag = { id: e.pointerId, x: p.x, y: p.y, moved: false, samples: [] };
  });
  on(canvas, 'pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const p = local(e), dx = p.x - drag.x, dy = p.y - drag.y;
    if (!drag.moved) {
      if (Math.hypot(dx, dy) < 6) return;
      drag.moved = true;
      drag.start = target = pos; drag.tilt = tilt; drag.dist = nextDist(); drag.slide = slide.v;
      canvas.classList.add('om-dragging');
      if (!open) { goalRate = 0; stiff = 140; snapAt = 0; glides = []; }
    }
    if (open) {
      const box = openBox(open.i), half = prints[open.i].w * box.zoom / 2;
      const lo = 24 - (box.cx - half), hi = W - 24 - (box.cx + half);
      slide.v = slide.from = slide.to = clamp(drag.slide + dx, Math.min(lo, 0), Math.max(hi, 0));
      slide.dur = 0;
      return;
    }
    target = drag.start - dx / drag.dist;
    tilt = clamp(drag.tilt + .28 * dy * PI / 180, -78 * PI / 180, 84 * PI / 180);
    const now = performance.now();
    drag.samples.push({ t: now, v: target });
    while (drag.samples.length > 2 && now - drag.samples[0].t > 100) drag.samples.shift();
  });
  function endDrag(e, cancelled) {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag; drag = null;
    canvas.classList.remove('om-dragging');
    if (!d.moved) {
      if (cancelled) return;
      if (open) { closeProject(); return; }
      const p = local(e), i = hit(p.x, p.y);
      if (i >= 0) openProject(i);
      return;
    }
    if (open) return;
    let speed = 0;
    const s = d.samples, now = performance.now();
    if (s.length > 1 && now - s[s.length - 1].t < 100) speed = (s[s.length - 1].v - s[0].v) / Math.max(.016, (s[s.length - 1].t - s[0].t) / 1000);
    goal = pos; goalRate = 5; stiff = 30;
    if (Math.abs(speed) > .4) {
      const dir = Math.sign(speed);
      let t = pos + .3 * speed;
      if ((t - target) * dir < 0) t = target;
      t = Math.round(t);
      if ((t - pos) * dir < .14 * Math.abs(speed)) t += dir;
      goal = target; target = t;
    } else target = Math.round(target);
  }
  on(canvas, 'pointerup', (e) => endDrag(e, false));
  on(canvas, 'pointercancel', (e) => endDrag(e, true));

  on(win, 'keydown', (e) => {
    const t = e.target;
    if (e.ctrlKey || e.metaKey || e.altKey || (t && (t.isContentEditable || (t.tagName === 'INPUT' && t.type !== 'file') || t.tagName === 'TEXTAREA'))) return;
    if (e.key === 'Escape') { closeProject(); return; }
    if (e.key === 'Enter' || e.key === ' ') {
      if (t && t.closest && t.closest('button, a')) return;
      e.preventDefault();
      if (e.repeat) return;
      if (open) closeProject(); else openProject(current());
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      if (open) closeProject(); else stepArrow(e.key === 'ArrowRight' ? 1 : -1);
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open) tilt = clamp(tilt + (e.key === 'ArrowDown' ? 12 : -12) * PI / 180, -78 * PI / 180, 84 * PI / 180);
    }
  });

  thumbs.forEach((b, slot) => {
    on(b, 'pointerenter', (e) => {
      if (e.pointerType === 'touch') return;
      clearTimeout(hoverTimer);
      hoverTimer = setTimeout(() => { if (open) want(thumbPrint(slot)); }, 60);
    });
    on(b, 'pointerleave', () => clearTimeout(hoverTimer));
    on(b, 'click', () => { clearTimeout(hoverTimer); if (open) want(thumbPrint(slot)); });
  });
  on($('.om-return'), 'click', closeProject);
  on(themeBtn, 'click', themeStart);
  on($('.om-front'), 'click', () => { if (open) closeProject(); tilt = 0; });
  on($('.om-load'), 'click', () => fileInput.click());
  on(fileInput, 'change', () => { loadFiles(fileInput.files).then(() => { fileInput.value = ''; }); });
  on(win, 'dragover', (e) => { if (e.dataTransfer && Array.from(e.dataTransfer.types).includes('Files')) e.preventDefault(); });
  on(win, 'drop', (e) => {
    if (!e.dataTransfer || !e.dataTransfer.files.length) return;
    e.preventDefault();
    loadFiles(e.dataTransfer.files);
  });
  on(canvas, 'webglcontextlost', (e) => e.preventDefault());
  on(canvas, 'webglcontextrestored', () => win.location.reload());

  /* ---------- start ---------- */
  root.setAttribute('data-om-theme', 'light');
  themeBtn.textContent = 'DARK';
  project.inert = true; thumbsEl.inert = true;
  prints = defaultPrints();
  buildNumbers();
  layout();
  snapCamera();
  [0, 1, 2, 3].forEach(loadSheet);
  render(1 / 60);
  const ro = new ResizeObserver(() => { if (root.clientWidth !== W || root.clientHeight !== H) resize(); });
  ro.observe(root);
  if (doc.fonts) doc.fonts.ready.then(() => { if (alive) resize(); });
  raf = win.requestAnimationFrame(frame);

  return function cleanup() {
    alive = false;
    own.abort();
    ro.disconnect();
    win.cancelAnimationFrame(raf);
    clearTimeout(hoverTimer);
    visitorUrls.forEach((u) => URL.revokeObjectURL(u));
    textures.forEach((t) => gl.deleteTexture(t));
    resources.forEach((f) => f());
    numbersEl.textContent = '';
    headCleanup();
  };
})
/* @end ring */
