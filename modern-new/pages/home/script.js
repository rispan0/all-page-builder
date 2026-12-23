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

/* @section tour */
(function (root, { signal } = {}) {
  var ml = root.querySelector('.ml');
  var $ = function (s) { return root.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(root.querySelectorAll(s)); };
  var canvas = $('.scene'), fallback = $('.fallback'), pinsEl = $('.pins'), head = $('.head'), hintEl = $('.hint'),
    panel = $('.panel'), boxBtn = $('.boxbtn'), badge = $('.badge'), loader = $('.loader'), you = $('.you'), chipsEl = $('.chips');
  var reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var small = Math.min(screen.width, screen.height) < 700;
  var alive = true, raf = 0, timers = [];
  function later(fn, ms) { var t = setTimeout(fn, ms); timers.push(t); return t; }
  function on(el, type, fn, opts) { el.addEventListener(type, fn, Object.assign({ signal: signal }, opts || {})); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function ease(rate, dt) { return 1 - Math.exp(-rate * dt); }

  /* ---------- data ---------- */
  var CDN = 'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/';
  function P(name, w) { return 'https://images.higgs.ai/?default=1&output=webp&url=' + encodeURIComponent(CDN + name) + '&w=' + (w || (small ? 1920 : 3072)) + '&q=86'; }
  var PHOTOS = [
    { base: 'hf_20261217_031553_d9444395-c390-43ae-986b-1cf9208aca57.png' },
    { base: 'hf_20261217_031404_7f5b8a52-bf50-4e38-9ff1-fecc4f71cabc.b9c161cbffcf8545fdff69a005b51b71f0061ea1f5561c792bbd6bff6edba300.png',
      lights: 'hf_20261217_031611_e3745cd5-0b7a-4915-b71a-d72b4532be38.f894eaab7bd4633d9aba4e3a586d80550522c672009637d583921486dd0738c4.png',
      ovens: 'hf_20261217_031612_37ffd36f-18ec-4e11-a633-454971c656d5.dbc2415f255666e0aed8a054e6d8dfc6593342d5c9ea24d24ff57f78357c3cd3.png',
      lamps: 'hf_20261217_031656_982a6a95-13f5-4ff1-b8e9-87e9cf1baec1.a29ef5879c909f4f9e33c6f38ccaf40acd1c6628f31ffb13e7ac2f8fbc234785.png',
      bread: 'hf_20261217_031721_7794d93a-72cd-4c8c-8926-0a500e905d12.4cae9aca4227cc93d04e33737055640413610f6f637fba982ab6f2b156914f2c.png',
      door: 'hf_20261217_031740_f92fc852-c7c8-4356-9df9-2baa95beacb2.f65cd9401a728ff5f3f030d3e821174d7734c7e0b28978a15711d51ad12bdaa3.png',
      combo: 'hf_20261217_032641_c6818ad7-d605-46c5-b291-8dc783ccc49f.ee5effb8698ec7dcd636ed4741524c94d8835cee91065f469e640b543a12d218.png' },
    { base: 'hf_20261217_031416_51b620b8-0fa8-49b8-b3f7-2e2b99e58e43.png',
      lights: 'hf_20261217_031733_9faca571-710f-4bc3-b9d6-6d354210bfb4.7d73c6646429e52b9a41a5222d66aebc65628ad277ddb9f5a45c024e4e320bd2.png',
      lamps: 'hf_20261217_031735_f686155d-0979-461f-a0d6-0852c262b42a.2026791b9a2a363aa79cecaed6a74f0629da9edf1a1a4c2af81483b5dbade49d.png',
      door: 'hf_20261217_031739_c72535f6-89cd-4b8e-98a6-7fcac87f7217.4248700f29c61d13a2b1e6f1e67f6aad0249b508166628d207fdee5354c197f1.png',
      combo: 'hf_20261217_032724_f1b31b83-7f23-4996-9858-c33983bdcee8.5c924de2a6cd29c6c5b895064c1a7c3bcd7bb26199a3218cdfd26f82c85a9d03.png' },
    { base: 'hf_20261217_031417_0d417cbb-8ec3-401e-9088-6fdc73ed9cb8.png',
      lights: 'hf_20261217_031755_52d09a4d-06d2-4fb3-b086-e00dd4778663.43f94e9f3691576874692a98b80c8dd2f2519722b4eff6f21347a1785082e7e7.png',
      bread: 'hf_20261217_031826_223e1481-d7d8-4a99-95e0-ed8b1f164e5c.7df85e78906364e72d7d6961e242c9803b7022a7e949a1f6d2d6d048ca119a4a.png',
      combo: 'hf_20261217_032701_d893d190-060c-45a5-ae17-125cd31b1bb8.ba56e924ba70d155f6a0be59651d23c406194d32c70842d27a8102a23d1aeef5.png' },
    { base: 'hf_20261217_031415_e0573fc2-f2b5-46fb-b660-0e48f52a93ea.png',
      lights: 'hf_20261217_031834_92c5acb2-8cce-4be7-815d-7528c34f5526.5bfbed3c2b6cf8154f73ffe94b57d8ea4516c371fe85a12b6e339c5161931c01.png' },
    { base: 'hf_20261217_031416_22452ba0-fad9-4471-b61e-546a804f3a17.png',
      lights: 'hf_20261217_031842_3ccd6bd1-d5cf-4e44-a033-a159f7e39ecb.46a0866a9ddf59ca3b821249314d9f9d04429153625d7358b4b6d23fda20826f.png',
      ovens: 'hf_20261217_031847_fcda6afa-eb6e-482e-a28a-d2f222f8e7dd.42dba946e00513f1a18cc940a1d92efdd8ab4ee24e8de2154777fedf74f7c723.png' },
    { base: 'hf_20261217_031414_0ee18b8a-a527-4d33-a4fc-b98d5b514ea6.png',
      lights: 'hf_20261217_031856_f9c276cf-7595-4778-858f-9ebd0d752829.b7e898bc4f0c28d5b138e9e08770551dfb6b4249bd289c22d1e6de122351d84b.png',
      ovens: 'hf_20261217_031853_269d2d42-0fd3-4620-b2a5-159bb5956c85.439cf1acfd517c97f83ddf49a1d98081a3fad8758f4000b0c5e6a6343f49c1fe.png',
      bread: 'hf_20261217_031903_0b94fd63-0452-4dff-8c2c-165ba42b6834.4891b6a4b27f708fd620ca1933b537d01aaa6faf599575e964efb26c0044d683.png',
      combo: 'hf_20261217_032649_323e6e42-b1fa-4380-95c3-cca96b292caa.e8bd17112aa84f6c10b6c086cf3588cde9bf354dc91281ab3d0408e4cc38f0cd.png' }
  ];
  var CLIPS = [
    'hf_20261217_031904_f8a21ef4-a1f4-491e-ac64-1ec19395843b.mp4', 'hf_20261217_031924_7e95259f-067b-488e-9796-4105ab1de9ac.mp4',
    'hf_20261217_031606_b1716cde-a208-4d0c-adda-ac81bbddc383.mp4', 'hf_20261217_031609_37f8b042-8f7f-47a4-8910-2cb437b73051.mp4',
    'hf_20261217_031610_58d3d019-9a98-4d31-a0f2-c49a6b5a98f5.mp4', 'hf_20261217_031608_4b17baf4-650e-41eb-b370-d53671c3f7f5.mp4'
  ].map(function (n) { return CDN + n; });
  var TABLES = [
    [0,.0752,.1355,.1923,.2465,.2988,.3509,.4037,.4558,.507,.5584,.6109,.664,.7185,.7787,.8596,1],
    [0,.0864,.1572,.2316,.3049,.3635,.415,.4637,.5114,.5587,.6061,.6539,.7027,.7532,.8074,.8697,1],
    [0,.058,.1126,.1657,.2189,.2717,.3237,.3766,.4318,.4876,.5429,.6,.6596,.7196,.7832,.8607,1],
    [0,.0679,.13,.1908,.2496,.3064,.363,.4199,.4757,.5312,.5882,.6454,.7024,.7619,.8255,.894,1],
    [0,.0623,.1181,.1718,.2244,.2761,.3276,.3803,.4349,.4916,.5493,.6068,.6635,.7213,.7869,.8668,1],
    [0,.0658,.124,.1803,.2353,.2884,.3416,.3963,.4511,.505,.5597,.617,.6757,.7362,.804,.8829,1]
  ];
  var PLACES = [
    ['The plan', 'One door, four rooms. Pick a room and walk in.', []],
    ['The bakery', 'Roof off, ovens on. Flip a switch, or pick a room and walk in.', ['lights','ovens','lamps','bread','door']],
    ['Front door', 'Ovens on at five, door open at seven. Closed on Mondays.', ['lights','lamps','door']],
    ['Counter', 'Warm at seven, gone by noon. Tap a dot to fill your box.', ['lights','bread']],
    ['Window seat', 'Grab it early. Stay until the last croissant is gone.', ['lights']],
    ['Dough room', 'Three days of patience on one oak table.', ['lights','ovens']],
    ['Ovens', 'Three decks of stone. On at five, every morning.', ['lights','ovens','bread']]
  ];
  function T(x, y, n) { return { tag: n, x: x, y: y }; }
  function D(x, y, title, text, price) { return { x: x, y: y, title: title, text: text, price: price }; }
  var NAMES = { 2: 'Front door', 3: 'Counter', 4: 'Window seat', 5: 'Dough room', 6: 'Ovens' };
  var PINS = [
    [T(.481,.835,2), T(.59,.655,3), T(.35,.655,4), T(.385,.275,5), T(.635,.33,6)],
    [T(.405,.8,2), T(.585,.49,3), T(.315,.445,4), T(.42,.29,5), T(.69,.27,6)],
    [T(.461,.62,3),
      D(.914,.565,'Open at seven','Tuesday to Sunday, 7:00 to 18:00. The lamp goes off when the door opens.'),
      D(1.079,.827,'The morning round','Two baskets of bread go out to the neighbours before eight.')],
    [D(.4,.309,'Country loaf','Naturally leavened, with a dark crust and an open crumb.',6.5),
      D(.65,.446,'Croissant','Buttery, flaky and richly layered. Our signature.',3.2),
      D(.793,.576,'Canelé','A caramelized shell and a soft, custardy centre.',3),
      D(.771,.364,'Baguette','Crisp crust, creamy crumb, best before lunch.',2.8),
      D(1.031,.446,'Café crème','Rich espresso with steamed milk and light foam.',3.8)],
    [D(.486,.647,'Coffee and croissant','One café crème, one warm croissant, one hour of nothing.',6.5),
      D(-.029,.674,'The long bench','Room for six, or for two and a newspaper.'),
      T(.879,.5,5)],
    [D(.521,.642,'72 hours','A long, cool rise gives the dough its flavour and its light texture.'),
      D(.093,.353,'Cane baskets','Each loaf rests overnight in its own basket. That leaves the rings on the crust.'),
      D(.929,.5,'27 layers','Dough and butter, rolled and folded three times over.'),
      T(.514,.3,6)],
    [D(.5,.571,'212 °C','Hot stone below, steam for the first ten minutes, then a dry, dark finish.'),
      D(.079,.456,'Baguette','Straight off the rack, still crackling.',2.8),
      D(1.05,.593,'Croissant','From the six o’clock tray. Mind the steam.',3.2)]
  ];
  var PATH = [[1.3,.481,.93,0],[2,.481,.87,0],[2.5,.481,.8,0],[3,.555,.735,0],[3.35,.5,.7,-50],[3.7,.45,.62,-90],[4,.405,.6,-90],[4.5,.415,.5,0],[5,.37,.455,35],[5.5,.47,.385,75],[6,.64,.365,0]];

  /* ---------- state ---------- */
  var SW = ['lights','ovens','lamps','bread','door'];
  var off = { lights: false, ovens: false, lamps: false, bread: false, door: false };
  var w = { lights: 0, ovens: 0, lamps: 0, bread: 0, door: 0 };
  var pos = 1, travel = null, vel = 0, keys = {}, lastWheel = 0, used = 0, waiting = null;
  var look = 0, lookT = 0, tilt = 0, tiltT = 0, mx = 0, my = 0, px = 0, py = 0;
  var filmAlpha = 0, night = 0, node = -1, lastRoom = 2;
  var W = 1, H = 1, dpr = 1, drag = null, dirty = 1, lastKey = '', lastTime = 0;

  /* ---------- WebGL ---------- */
  var gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'high-performance' });
  canvas.style.opacity = '0';
  var VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  var COMMON = 'precision mediump float;uniform vec2 uRes;uniform vec4 uCam;uniform float uTilt;uniform float uFade;' +
    'vec2 frame(){vec2 f=uCam.xy+(vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y)-uRes*.5)*uCam.zw;f.x+=uTilt*(f.y-.5);return f;}' +
    'vec3 backdrop(vec3 q,vec2 f){float d=length(max(max(-f,f-1.),0.));return mix(q,vec3(.955,.91,.82),smoothstep(0.,.14,d)*uFade);}';
  var PHOTO_FS = COMMON + 'uniform vec4 uMap;uniform sampler2D uB,uL,uO,uS,uBr,uD,uC;uniform float wL,wO,wS,wBr,wD,uRect;' +
    'void main(){vec2 f=frame();vec2 t=clamp(uMap.zw+f*uMap.xy,.001,.999);vec3 b=texture2D(uB,t).rgb;vec3 q=b;' +
    'float r=smoothstep(.359,.371,f.x)*(1.-smoothstep(.434,.446,f.x))*smoothstep(.594,.606,f.y)*(1.-smoothstep(.824,.836,f.y));' +
    'float mB=wBr*mix(1.,1.-r,uRect);float mD=wD*mix(1.,r,uRect);' +
    'q=mix(q,texture2D(uBr,t).rgb,mB);q=mix(q,texture2D(uD,t).rgb,mD);' +
    'if(wL>0.){vec3 dk=mix(texture2D(uL,t).rgb,texture2D(uC,t).rgb,max(mB,mD));q=mix(q,dk,wL);}' +
    'if(wO>0.||wS>0.){vec3 o=texture2D(uO,t).rgb,s=texture2D(uS,t).rgb;vec3 rO=(o+.012)/(b+.012),rS=(s+.012)/(b+.012);' +
    /* where bread or door were swapped, the ratio's fine detail belongs to things that are gone: use a soft version there */
    'float gone=smoothstep(.02,.12,length(mix(mix(b,texture2D(uBr,t).rgb,mB),texture2D(uD,t).rgb,mD)-b));' +
    'if(gone>0.){vec3 ab=b,ao=o,as=s;for(int i=0;i<12;i++){float a=float(i)*.5236;float rr=mod(float(i),2.)<.5?.006:.013;vec2 d=t+vec2(cos(a),sin(a)*1.7778)*rr;' +
    'ab+=texture2D(uB,d).rgb;ao+=texture2D(uO,d).rgb;as+=texture2D(uS,d).rgb;}' +
    'rO=mix(rO,(ao/13.+.012)/(ab/13.+.012),gone);rS=mix(rS,(as/13.+.012)/(ab/13.+.012),gone);}' +
    'q*=mix(vec3(1.),rO,wO);q*=mix(vec3(1.),rS,wS);}' +
    'gl_FragColor=vec4(backdrop(q,f),1.);}';
  var FILM_FS = COMMON + 'uniform sampler2D uA,uZ;uniform float uMix,uNight,uAlpha;' +
    'void main(){vec2 f=frame();vec2 t=clamp(f,.001,.999);vec3 q=mix(texture2D(uA,t).rgb,texture2D(uZ,t).rgb,uMix);' +
    'q=backdrop(q,f);q*=mix(vec3(1.),vec3(.42,.5,.66),uNight);gl_FragColor=vec4(q,uAlpha);}';
  var photoProg, filmProg, buf, frameTex = [];
  function program(fs, names) {
    var p = gl.createProgram();
    [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]].forEach(function (s) {
      var sh = gl.createShader(s[0]); gl.shaderSource(sh, s[1]); gl.compileShader(sh); gl.attachShader(p, sh); gl.deleteShader(sh);
    });
    gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    var u = {};
    names.concat(['uRes','uCam','uTilt','uFade']).forEach(function (n) { u[n] = gl.getUniformLocation(p, n); });
    return { p: p, u: u };
  }
  function newTex() {
    var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]
      .forEach(function (a) { gl.texParameteri(gl.TEXTURE_2D, a[0], a[1]); });
    return t;
  }
  if (gl) {
    try {
      photoProg = program(PHOTO_FS, ['uMap','uB','uL','uO','uS','uBr','uD','uC','wL','wO','wS','wBr','wD','uRect']);
      filmProg = program(FILM_FS, ['uA','uZ','uMix','uNight','uAlpha']);
      buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,3,-1,-1,3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      for (var i = 0; i < 6; i++) frameTex.push({ t: newTex(), key: '', used: 0 });
    } catch (e) { console.warn('WebGL unavailable', e); gl = null; }
  }
  if (!gl) canvas.style.background = 'transparent';

  /* ---------- photos ---------- */
  var photos = {};
  function want(n, k, first) {
    var id = n + ':' + k;
    if (photos[id] || !PHOTOS[n][k]) return photos[id];
    var rec = photos[id] = { img: new Image(), ok: false, tex: null, n: n, k: k };
    rec.img.crossOrigin = 'anonymous';
    if (first) rec.img.fetchPriority = 'high';
    rec.img.onload = function () { rec.ok = true; dirty++; if (first) ready(); pump(); };
    rec.img.onerror = function () { rec.failed = true; if (first) ready(true); pump(); };
    rec.img.src = P(PHOTOS[n][k]);
    return rec;
  }
  var queue = [];
  [1, 2, 3, 4, 5, 6, 0].forEach(function (n) { queue.push([n, 'base']); });
  [1, 3, 2, 6, 4, 5].forEach(function (n) { Object.keys(PHOTOS[n]).forEach(function (k) { if (k !== 'base') queue.push([n, k]); }); });
  var pumping = false;
  function pump() {
    if (!alive || !pumping) return;
    var busy = Object.keys(photos).filter(function (id) { return !photos[id].ok && !photos[id].failed; }).length;
    while (busy < 3 && queue.length) { var q = queue.shift(); if (!photos[q[0] + ':' + q[1]]) { want(q[0], q[1]); busy++; } }
  }
  function upload(n) {
    /* one upload per frame, only while standing still */
    var keysFor = Object.keys(PHOTOS[n]);
    for (var i = 0; i < keysFor.length; i++) {
      var r = want(n, keysFor[i]);
      if (r && r.ok && !r.tex) {
        r.tex = newTex(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, r.img); dirty++;
        Object.keys(photos).forEach(function (id) {
          var o = photos[id];
          if (o.tex && Math.abs(o.n - n) > 1 && o.k !== 'base') { gl.deleteTexture(o.tex); o.tex = null; }
        });
        return;
      }
    }
  }

  /* ---------- film ---------- */
  var canFilm = !!gl && !reduced && 'VideoDecoder' in window && 'OffscreenCanvas' in window && 'createImageBitmap' in window;
  var clips = CLIPS.map(function () { return { state: 'idle', p: 0, blobs: null }; });
  var order = [1, 2, 3, 4, 5, 0], workers = [], workerURL = null;
  var bitmaps = new Map(), pending = new Set();
  function workerMain() {
    importScripts('https://unpkg.com/mp4box@0.5.2/dist/mp4box.all.min.js');
    self.onmessage = function (e) {
      var m = e.data;
      function fail(err) { self.postMessage({ i: m.i, error: String(err) }); }
      fetch(m.url).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); }).then(function (data) {
        var file = MP4Box.createFile(), track, samples = [];
        file.onError = fail;
        file.onReady = function (info) {
          track = info.videoTracks[0];
          file.setExtractionOptions(track.id, null, { nbSamples: 1000 });
          file.start();
        };
        file.onSamples = function (id, user, s) { samples.push.apply(samples, s); };
        data.fileStart = 0; file.appendBuffer(data); file.flush();
        var description;
        file.getTrackById(track.id).mdia.minf.stbl.stsd.entries.forEach(function (en) {
          var box = en.avcC || en.hvcC;
          if (box) { var s = new DataStream(undefined, 0, DataStream.BIG_ENDIAN); box.write(s); description = new Uint8Array(s.buffer, 8); }
        });
        var cv = new OffscreenCanvas(m.w, m.h), ctx = cv.getContext('2d'), out = [], done = 0;
        var dec = new VideoDecoder({
          output: function (frame) {
            var ts = frame.timestamp;
            ctx.drawImage(frame, 0, 0, m.w, m.h); frame.close();
            out.push(cv.convertToBlob({ type: 'image/jpeg', quality: .87 }).then(function (b) {
              self.postMessage({ i: m.i, p: ++done / samples.length }); return { ts: ts, b: b };
            }));
          },
          error: fail
        });
        dec.configure({ codec: track.codec, codedWidth: track.video.width, codedHeight: track.video.height, description: description });
        samples.forEach(function (s) {
          dec.decode(new EncodedVideoChunk({ type: s.is_sync ? 'key' : 'delta', timestamp: Math.round(s.cts * 1e6 / s.timescale), duration: Math.round(s.duration * 1e6 / s.timescale), data: s.data }));
        });
        return dec.flush().then(function () { dec.close(); return Promise.all(out); }).then(function (all) {
          all.sort(function (a, b) { return a.ts - b.ts; });
          self.postMessage({ i: m.i, blobs: all.map(function (f) { return f.b; }) });
        });
      }).catch(fail);
    };
  }
  function feed(wk) {
    while (order.length) {
      var i = order.shift();
      if (clips[i].state !== 'idle') continue;
      clips[i].state = 'loading'; wk.busy = i;
      wk.postMessage({ i: i, url: CLIPS[i], w: small ? 1120 : 1600, h: small ? 630 : 900 });
      return;
    }
    wk.busy = null;
  }
  function filmFailed() { canFilm = false; dirty++; }
  function startWorkers() {
    if (!canFilm || workers.length) return;
    try {
      workerURL = URL.createObjectURL(new Blob(['(' + workerMain.toString() + ')()'], { type: 'text/javascript' }));
      [0, 1].forEach(function () {
        var wk = new Worker(workerURL);
        wk.onmessage = function (e) {
          var m = e.data, c = clips[m.i];
          if (m.error) { console.warn('Clip ' + m.i + ' not available: ' + m.error); c.state = 'failed'; feed(wk); }
          else if (m.blobs) { c.blobs = m.blobs; c.state = m.blobs.length ? 'ready' : 'failed'; c.p = 1; feed(wk); }
          else c.p = m.p;
          dirty++;
        };
        wk.onerror = function (e) { e.preventDefault(); filmFailed(); };
        workers.push(wk); feed(wk);
      });
    } catch (e) { filmFailed(); }
  }
  function need(list) {
    for (var k = list.length - 1; k >= 0; k--) {
      var i = list[k];
      if (clips[i].state === 'idle') { order = [i].concat(order.filter(function (o) { return o !== i; })); }
    }
    workers.forEach(function (wk) { if (wk.busy === null) feed(wk); });
  }
  function bitmap(i, f) {
    var key = i + ':' + f, b = bitmaps.get(key);
    if (b) { bitmaps.delete(key); bitmaps.set(key, b); return b; }
    if (!pending.has(key) && pending.size < 12) {
      pending.add(key);
      createImageBitmap(clips[i].blobs[f]).then(function (bm) {
        pending.delete(key);
        if (!alive) return bm.close();
        bitmaps.set(key, bm); dirty++;
        while (bitmaps.size > 40) { var first = bitmaps.keys().next().value; bitmaps.get(first).close(); bitmaps.delete(first); }
      }).catch(function () { pending.delete(key); });
    }
    return null;
  }
  var tick = 0;
  function texFor(i, f) {
    var key = i + ':' + f;
    var slot = frameTex.find(function (s) { return s.key === key; });
    if (!slot) {
      var bm = bitmap(i, f);
      if (!bm) return null;
      slot = frameTex.reduce(function (a, b) { return a.used < b.used ? a : b; });
      gl.bindTexture(gl.TEXTURE_2D, slot.t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, bm);
      slot.key = key;
    }
    slot.used = ++tick;
    return slot.t;
  }
  function filmAt(p, dir) {
    var i = clamp(Math.floor(p), 0, 5), c = clips[i];
    if (!c.blobs) return null;
    var t = clamp(p - i, 0, 1) * 16, k = Math.min(15, Math.floor(t));
    var x = lerp(TABLES[i][k], TABLES[i][k + 1], t - k) * (c.blobs.length - 1);
    var a = Math.floor(x), b = Math.min(a + 1, c.blobs.length - 1);
    var ta = texFor(i, a), tb = texFor(i, b);
    for (var n = 1; n <= 7; n++) { var f = a + n * dir; if (f >= 0 && f < c.blobs.length) bitmap(i, f); }
    if (!ta && !tb) return null;
    return { a: ta || tb, b: tb || ta, mix: x - a };
  }

  /* ---------- camera ---------- */
  function phone() { return window.innerWidth <= 820; }
  function cover() { return Math.max(W, H * 16 / 9); }
  function widthAt(p) {
    var c = cover(), fit = Math.min(c, W / (phone() ? .66 : .8));
    var f0 = Math.min(c * .9, fit);
    return p < 1 ? lerp(f0, fit, p) : p < 2 ? lerp(fit, c, p - 1) : c;
  }
  function shiftAt(p) { return phone() ? 0 : p < 1 ? lerp(-.05, -.045, p) : p < 2 ? lerp(-.045, 0, p - 1) : 0; }
  function maxLook() { return pos >= 2 ? Math.max(0, .714 - W / (2 * cover())) : 0; }
  function camera() {
    return { cx: .5 + shiftAt(pos) + look + px * .012 + tilt, cy: .5 + py * .008, fw: widthAt(pos) };
  }
  function resize() {
    W = root.clientWidth || 1; H = root.querySelector('.ml').clientHeight || 1;
    dpr = Math.min(window.devicePixelRatio || 1, small ? 2 : 1.5);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    lookT = clamp(lookT, -maxLook(), maxLook()); dirty++;
  }

  /* ---------- drawing ---------- */
  function bindCommon(pr, cam, fade) {
    gl.useProgram(pr.p);
    gl.uniform2f(pr.u.uRes, canvas.width, canvas.height);
    gl.uniform4f(pr.u.uCam, cam.cx, cam.cy, 1 / (cam.fw * dpr), 1 / (cam.fw * 9 / 16 * dpr));
    gl.uniform1f(pr.u.uTilt, tilt * .8);
    gl.uniform1f(pr.u.uFade, fade);
  }
  function tex(unit, t) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); }
  function draw(film) {
    var cam = camera(), n = Math.round(pos), base = photos[n + ':base'];
    gl.viewport(0, 0, canvas.width, canvas.height);
    var drew = false;
    if (filmAlpha < 1 && base && base.tex) {
      var u = photoProg.u;
      bindCommon(photoProg, cam, n < 2 ? 1 : 0);
      if (n < 2) gl.uniform4f(u.uMap, 1, 1, 0, 0); else gl.uniform4f(u.uMap, .7, .9175, .15, .04126);
      var get = function (k) { var r = photos[n + ':' + k]; return r && r.tex; };
      [['uB','base'],['uL','lights'],['uO','ovens'],['uS','lamps'],['uBr','bread'],['uD','door'],['uC','combo']].forEach(function (s, i) {
        tex(i, get(s[1]) || base.tex); gl.uniform1i(u[s[0]], i);
      });
      gl.uniform1f(u.wL, get('lights') ? w.lights : 0);
      gl.uniform1f(u.wO, get('ovens') ? w.ovens : 0);
      gl.uniform1f(u.wS, get('lamps') ? w.lamps : 0);
      gl.uniform1f(u.wBr, get('bread') ? w.bread : 0);
      gl.uniform1f(u.wD, get('door') ? w.door : 0);
      gl.uniform1f(u.uRect, n === 1 ? 1 : 0);
      gl.disable(gl.BLEND);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      drew = true;
    }
    gl.activeTexture(gl.TEXTURE0);
    if (film && filmAlpha > 0) {
      var f = filmProg.u;
      bindCommon(filmProg, cam, pos < 2 ? 1 : 0);
      tex(0, film.a); tex(1, film.b);
      gl.uniform1i(f.uA, 0); gl.uniform1i(f.uZ, 1);
      gl.uniform1f(f.uMix, film.mix); gl.uniform1f(f.uNight, night);
      gl.uniform1f(f.uAlpha, drew ? filmAlpha : 1);
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.activeTexture(gl.TEXTURE0);
      drew = true;
    }
    if (drew) { canvas.style.opacity = '1'; fallback.style.visibility = 'hidden'; }
  }

  /* ---------- pins and box ---------- */
  var pins = [], open = null, box = new Map(), boxView = 'box';
  var money = function (v) { return '€' + v.toFixed(2); };
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; if (tag === 'button') e.type = 'button'; return e; }
  function buildPins(n) {
    pinsEl.textContent = ''; open = null;
    pins = PINS[n].map(function (d) {
      var wrap = el('div', 'pin'), o = { d: d, el: wrap };
      wrap.style.visibility = 'hidden';
      if (d.tag) {
        var t = el('button', 'tag l', NAMES[d.tag]);
        t.onclick = function () { go(d.tag); };
        wrap.appendChild(t);
      } else {
        var dot = el('button', 'dot');
        dot.setAttribute('aria-label', d.title); dot.setAttribute('aria-expanded', 'false');
        var pop = el('div', 'pop');
        pop.appendChild(el('h3', 'd', d.title));
        pop.appendChild(el('p', '', d.text));
        if (d.price) {
          var row = el('div', 'row');
          row.appendChild(el('span', 'price', money(d.price)));
          var add = el('button', 'solid l add');
          add.onclick = function () {
            var it = box.get(d.title) || { price: d.price, qty: 0 };
            it.qty++; box.set(d.title, it); boxView = 'box';
            add.textContent = 'Added'; o.added = true;
            later(function () { o.added = false; labelAdds(); }, 900);
            badge.classList.remove('bump'); void badge.offsetWidth; badge.classList.add('bump');
            renderBox();
          };
          o.add = add; row.appendChild(add); pop.appendChild(row);
        }
        dot.onclick = function () {
          if (open === o) return closePin();
          closePin(); open = o; wrap.classList.add('open'); dot.setAttribute('aria-expanded', 'true');
          if (phone()) lookT = clamp(d.x - .5, -maxLook(), maxLook());
          dirty++;
        };
        o.dot = dot; wrap.appendChild(dot); wrap.appendChild(pop);
      }
      pinsEl.appendChild(wrap);
      return o;
    });
    labelAdds();
  }
  function labelAdds() {
    pins.forEach(function (o) {
      if (!o.add || o.added) return;
      o.add.disabled = off.bread;
      o.add.textContent = off.bread ? 'Back at seven' : 'Add to box';
    });
  }
  function closePin() {
    if (!open) return false;
    open.el.classList.remove('open'); open.dot.setAttribute('aria-expanded', 'false'); open = null; dirty++;
    return true;
  }
  function placePins(settled) {
    var cam = camera(), fh = cam.fw * 9 / 16;
    pins.forEach(function (o) {
      var x = W / 2 + (o.d.x - cam.cx) * cam.fw, y = H / 2 + (o.d.y - cam.cy) * fh;
      o.el.style.visibility = settled && x > -10 && x < W + 10 && y > 0 && y < H ? 'visible' : 'hidden';
      o.el.style.transform = 'translate(' + x + 'px,' + y + 'px)';
      if (o.dot) {
        o.el.classList.toggle('left', x > W * .62); o.el.classList.toggle('down', y < H * .36);
        if (phone()) {
          var pop = o.el.querySelector('.pop'), half = pop.offsetWidth / 2;
          pop.style.marginLeft = (clamp(x, half + 12, Math.max(half + 12, W - half - 12)) - x) + 'px';
        }
      }
    });
    if (open && !settled) closePin();
  }
  function renderBox() {
    var count = 0, total = 0;
    box.forEach(function (it) { count += it.qty; total += it.qty * it.price; });
    badge.textContent = count;
    panel.textContent = '';
    if (boxView === 'done') {
      panel.appendChild(el('h2', 'd', 'See you at seven.'));
      panel.appendChild(el('p', '', 'Your box is set aside on the counter until 10:00. This is a demo, so nothing was ordered.'));
    } else if (!count) {
      panel.appendChild(el('h2', 'd', 'Still empty.'));
      panel.appendChild(el('p', '', 'Walk to the counter and tap a dot on anything that looks good.'));
      var g = el('button', 'solid l', 'Go to the counter');
      g.onclick = function () { toggleBox(false); go(3); };
      panel.appendChild(g);
    } else {
      panel.appendChild(el('h2', 'd', 'Your box'));
      box.forEach(function (it, name) {
        var row = el('div', 'item'), q = el('span', 'qty');
        row.appendChild(el('span', 'n', name));
        [['−', -1, 'One less '], ['+', 1, 'One more ']].forEach(function (s, i) {
          var b = el('button', '', s[0]);
          b.setAttribute('aria-label', s[2] + name);
          b.onclick = function (ev) {
            ev.stopPropagation(); it.qty += s[1]; if (it.qty <= 0) box.delete(name); renderBox();
            var again = panel.querySelector('[aria-label="' + s[2] + name + '"]'); if (again) again.focus();
          };
          q.appendChild(b); if (!i) q.appendChild(el('span', '', it.qty));
        });
        row.appendChild(q); row.appendChild(el('span', 'sum', money(it.qty * it.price)));
        panel.appendChild(row);
      });
      var tot = el('div', 'total'); tot.appendChild(el('span', '', 'Total')); tot.appendChild(el('span', '', money(total)));
      panel.appendChild(tot);
      var s = el('button', 'solid l', 'Set aside for 7:00');
      s.onclick = function (ev) { ev.stopPropagation(); box.clear(); boxView = 'done'; renderBox(); };
      panel.appendChild(s);
    }
  }
  function toggleBox(show) {
    panel.hidden = !show; boxBtn.setAttribute('aria-expanded', String(show));
    if (show) renderBox(); else boxView = 'box';
  }

  /* ---------- places ---------- */
  function setPlace(n) {
    var first = node === -1;
    node = n;
    if (n >= 2) lastRoom = n;
    var pl = PLACES[n];
    head.querySelector('h1').textContent = pl[0];
    head.querySelector('p').textContent = pl[1];
    if (!first) { head.classList.remove('in'); void head.offsetWidth; head.classList.add('in'); }
    $$('[data-sw]').forEach(function (b) { b.hidden = pl[2].indexOf(b.dataset.sw) < 0; });
    $('.switches').hidden = !pl[2].length;
    ml.style.setProperty('--n', pl[2].length);
    $$('[data-tab]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.tab === 'walk' ? n >= 2 : +b.dataset.tab === n));
    });
    $$('[data-go]').forEach(function (b) {
      var cur = +b.dataset.go === n;
      b.setAttribute('aria-current', String(cur));
      if (cur && phone()) chipsEl.scrollTo({ left: b.offsetLeft - (chipsEl.clientWidth - b.offsetWidth) / 2, behavior: reduced ? 'auto' : 'smooth' });
    });
    buildPins(n);
    if (!gl && PHOTOS[n]) fallback.src = P(PHOTOS[n].base);
    dirty++;
  }
  function segments(a, b) {
    var out = [];
    for (var i = Math.floor(Math.min(a, b)); i < Math.ceil(Math.max(a, b)); i++) out.push(i);
    if (b < a) out.reverse();
    return out;
  }
  function go(target) {
    closePin(); vel = 0; keys = {}; waiting = null; lookT = 0; tiltT = 0;
    if (travel && travel.to === target) return;
    if (Math.abs(target - pos) < .001) { travel = null; return; }
    var segs = segments(pos, target);
    if (!canFilm || segs.some(function (i) { return clips[i].state === 'failed'; })) { travel = null; pos = target; filmAlpha = 0; dirty++; return; }
    need(segs);
    travel = { from: pos, to: target, t: 0, wait: 0, segs: segs };
  }
  function manual() { if (used < 3) used++; dirty++; }

  /* ---------- loop ---------- */
  function step(now) {
    if (!alive) return;
    raf = requestAnimationFrame(step);
    var dt = Math.min(.05, (now - (lastTime || now)) / 1000); lastTime = now;
    var before = pos;
    waiting = null;
    var dir = (keys.fwd ? 1 : 0) - (keys.back ? 1 : 0);
    if (travel && !canFilm) { pos = travel.to; travel = null; }
    if (travel) {
      var missing = travel.segs.filter(function (i) { return !clips[i].blobs; });
      if (missing.length) {
        if (missing.some(function (i) { return clips[i].state === 'failed'; })) { pos = travel.to; travel = null; }
        else waiting = missing;
      } else if (travel.wait < .45 && (travel.wait === 0 || Math.abs(look) > .004 || w.bread > .02 || w.door > .02 || w.ovens > .02 || w.lamps > .02)) {
        travel.wait += dt;
      } else {
        var hops = Math.abs(travel.to - travel.from);
        var dur = hops <= 1 ? 3.5 * Math.max(.3, hops) : Math.min(6.5, 2.1 * hops + .9);
        travel.t = Math.min(1, travel.t + dt / dur);
        var t = travel.t, quad = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2, smooth = t * t * (3 - 2 * t);
        pos = lerp(travel.from, travel.to, lerp(quad, smooth, .55));
        if (t === 1) { pos = travel.to; travel = null; }
      }
    } else {
      if (dir) vel += (dir * .34 - vel) * ease(5, dt);
      else vel *= Math.exp(-5 * dt);
      if (vel) {
        var lo = pos < 1 ? 0 : 1;
        var next = clamp(pos + vel * dt, lo, 6);
        if (next !== pos) {
          var seg = clamp(Math.floor(vel > 0 ? pos : Math.ceil(pos) - 1), 0, 5);
          if (!clips[seg].blobs) { need([seg]); if (clips[seg].state === 'failed') { pos = vel > 0 ? seg + 1 : seg; vel = 0; keys = {}; } else waiting = [seg]; }
          else pos = next;
        } else vel = 0;
      }
      var near = Math.round(pos);
      if (!dir && !waiting && now - lastWheel > 250 && Math.abs(pos - near) <= .16 && pos !== near) {
        vel = 0; pos += (near - pos) * ease(5, dt);
        if (Math.abs(pos - near) < .002) pos = near;
      }
      if (Math.abs(vel) < .002 && !dir) vel = 0;
    }
    var moving = !!travel && !waiting || Math.abs(pos - Math.round(pos)) > .0005 || pos !== before;
    if ((pos > 2.001 && pos < 2.999 || before < 3 && pos >= 3 && before >= 2 || before > 2 && pos <= 2) && off.door) setSwitch('door', false);
    if (Math.round(pos) !== node) setPlace(Math.round(pos));

    /* look, tilt, parallax */
    var side = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    if (moving || travel) lookT = 0;
    else if (side) lookT += side * .42 * dt;
    lookT = clamp(lookT, -maxLook(), maxLook());
    look += (lookT - look) * ease(7, dt);
    if (Math.abs(lookT - look) < .0002) look = lookT;
    tilt += ((drag ? tiltT : 0) - tilt) * ease(7, dt);
    if (Math.abs(tilt) < .00005) tilt = 0;
    var still = !moving && !travel;
    var tx = still && !reduced ? mx : 0, ty = still && !reduced ? my : 0;
    px += (tx - px) * ease(5, dt); py += (ty - py) * ease(5, dt);
    if (Math.abs(tx - px) < .002) px = tx;
    if (Math.abs(ty - py) < .002) py = ty;

    /* switches */
    var leaving = travel && !waiting;
    SW.forEach(function (k) {
      var target = off[k] ? 1 : 0;
      if (k !== 'lights' && (leaving || moving)) target = 0;
      if (reduced) w[k] = target;
      else w[k] += (target - w[k]) * ease(target > w[k] ? 7 : 9, dt);
      if (Math.abs(target - w[k]) < .003) w[k] = target;
    });
    night += ((off.lights ? 1 : 0) - night) * ease(8, dt);
    if (Math.abs((off.lights ? 1 : 0) - night) < .003) night = off.lights ? 1 : 0;

    var film = null, base = photos[Math.round(pos) + ':base'];
    var filming = canFilm && (moving || (travel && travel.t > 0));
    if (gl && canFilm && (filming || filmAlpha > 0)) {
      var d = pos >= before ? 1 : -1;
      var at = pos === Math.round(pos) && before < pos ? pos - 1e-6 : pos;
      film = filmAt(clamp(at, 0, 6), d);
    }
    if (filming && film) filmAlpha = Math.min(1, filmAlpha + dt / .12);
    else if (!filming && base && base.tex) filmAlpha = Math.max(0, filmAlpha - dt / .2);
    if (!canFilm) filmAlpha = 0;

    if (gl) {
      if (!filming) upload(Math.round(pos));
      var key = [pos, look, tilt, px, py, filmAlpha, night, w.lights, w.ovens, w.lamps, w.bread, w.door, film && film.mix, dirty].join();
      if (key !== lastKey) { lastKey = key; draw(film); }
    }

    /* interface */
    var settled = still && filmAlpha < .05 && pos === Math.round(pos);
    placePins(settled);
    ml.classList.toggle('walk', pos > 1.3);
    var hint = '', wait = !!waiting;
    if (wait) {
      var pc = waiting.reduce(function (s, i) { return s + clips[i].p; }, 0) / waiting.length;
      hint = 'Opening the way ' + Math.round(pc * 100) + '%';
    } else if (pos > 1.3 && used < 3) hint = phone() ? 'Drag to look around' : 'to walk. Drag to look around.';
    hintEl.hidden = !hint;
    hintEl.classList.toggle('wait', wait);
    var span = hintEl.querySelector('span'); if (hint && span.textContent !== hint) span.textContent = hint;
    updateMap();
  }
  function updateMap() {
    var p = Math.max(1.3, pos), i = 0;
    while (i < PATH.length - 2 && p > PATH[i + 1][0]) i++;
    var a = PATH[i], b = PATH[i + 1], t = clamp((p - a[0]) / (b[0] - a[0]), 0, 1);
    var x = (lerp(a[1], b[1], t) - .133) / .734 * 300, y = (lerp(a[2], b[2], t) - .065) / .87 * 200;
    var v = 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') rotate(' + (lerp(a[3], b[3], t) + look * 110).toFixed(1) + ')';
    if (you.getAttribute('transform') !== v) you.setAttribute('transform', v);
  }

  /* ---------- input ---------- */
  function setSwitch(k, isOff) {
    off[k] = isOff;
    $('[data-sw="' + k + '"]').setAttribute('aria-checked', String(!isOff));
    if (k === 'bread') labelAdds();
    dirty++;
  }
  $$('[data-sw]').forEach(function (b) { on(b, 'click', function () { setSwitch(b.dataset.sw, !off[b.dataset.sw]); }); });
  $$('[data-tab]').forEach(function (b) { on(b, 'click', function () { go(b.dataset.tab === 'walk' ? lastRoom : +b.dataset.tab); }); });
  $$('[data-go]').forEach(function (b) { on(b, 'click', function () { go(+b.dataset.go); }); });
  on($('.logo'), 'click', function () { go(1); });
  on($('.mini'), 'click', function () { go(0); });
  on(boxBtn, 'click', function () { toggleBox(panel.hidden); });
  on(canvas, 'pointerdown', function (e) {
    closePin();
    drag = { x: e.clientX, y: e.clientY, look: lookT, moved: false };
    canvas.classList.add('grabbing');
    try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
  });
  on(canvas, 'pointermove', function (e) {
    if (!drag) return;
    var dx = e.clientX - drag.x;
    if (!drag.moved && Math.abs(dx) > 8) { drag.moved = true; manual(); }
    if (pos >= 2) lookT = clamp(drag.look - dx * 1.15 / cover(), -maxLook(), maxLook());
    else tiltT = clamp(-dx / W * .05, -.025, .025);
  });
  function release() { drag = null; tiltT = 0; canvas.classList.remove('grabbing'); }
  on(canvas, 'pointerup', release);
  on(canvas, 'pointercancel', release);
  on(root, 'pointermove', function (e) {
    if (e.pointerType !== 'mouse') return;
    var r = root.getBoundingClientRect();
    mx = (e.clientX - r.left) / W * 2 - 1; my = (e.clientY - r.top) / H * 2 - 1;
  });
  on(root, 'wheel', function (e) {
    if (panel.contains(e.target) || e.ctrlKey) return;
    e.preventDefault();
    var now = performance.now(), fresh = now - lastWheel > 250;
    lastWheel = now;
    if (fresh) manual();
    var delta = e.deltaY * (e.deltaMode === 1 ? 16 : 1);
    if (!delta) return;
    closePin();
    if (!canFilm) { if (fresh) go(clamp(Math.round(pos) + (delta > 0 ? 1 : -1), 1, 6)); return; }
    travel = null;
    vel = clamp(vel + delta * .0011, -.42, .42);
  }, { passive: false });
  var KEYMAP = { KeyW: 'fwd', ArrowUp: 'fwd', KeyS: 'back', ArrowDown: 'back', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right' };
  on(window, 'keydown', function (e) {
    if (e.key === 'Escape') {
      if (!panel.hidden) { toggleBox(false); boxBtn.focus(); }
      else if (!closePin()) go(1);
      return;
    }
    var k = KEYMAP[e.code];
    if (!k || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable) return;
    e.preventDefault();
    if (!e.repeat) manual();
    if (k === 'fwd' || k === 'back') {
      closePin();
      if (!canFilm) { if (!e.repeat) go(clamp(Math.round(pos) + (k === 'fwd' ? 1 : -1), 1, 6)); return; }
      travel = null;
    }
    keys[k] = true;
  });
  on(window, 'keyup', function (e) { var k = KEYMAP[e.code]; if (k) keys[k] = false; });
  on(window, 'blur', function () { keys = {}; });

  /* ---------- start ---------- */
  var gone = false, fontsDone = false, photoDone = false, progress = 0, progressTimer = 0;
  function leave() {
    if (gone || !fontsDone || !photoDone) return;
    gone = true; clearInterval(progressTimer);
    loader.style.setProperty('--p', '100%');
    later(function () { loader.classList.add('gone'); }, 150);
    later(function () { loader.style.display = 'none'; }, 950);
    pumping = true; pump(); startWorkers();
  }
  function ready() { photoDone = true; leave(); }
  ml.classList.add('js');
  loader.classList.remove('gone'); loader.style.display = '';
  progressTimer = setInterval(function () { progress += (90 - progress) * .08; loader.style.setProperty('--p', progress + '%'); }, 80);
  (document.fonts ? Promise.all([document.fonts.load('900 40px Archivo'), document.fonts.load('500 16px Figtree')]) : Promise.resolve())
    .catch(function () {}).then(function () { fontsDone = true; leave(); });
  later(function () { fontsDone = true; photoDone = true; leave(); }, 9000);
  var ro = new ResizeObserver(resize); ro.observe(root);
  resize();
  setPlace(1);
  want(1, 'base', true);
  raf = requestAnimationFrame(step);

  return function cleanup() {
    alive = false;
    cancelAnimationFrame(raf);
    clearInterval(progressTimer);
    timers.forEach(clearTimeout);
    ro.disconnect();
    workers.forEach(function (wk) { wk.terminate(); });
    if (workerURL) URL.revokeObjectURL(workerURL);
    bitmaps.forEach(function (b) { b.close(); }); bitmaps.clear();
    Object.keys(photos).forEach(function (id) {
      var r = photos[id]; r.img.onload = r.img.onerror = null;
      if (gl && r.tex) gl.deleteTexture(r.tex);
    });
    if (gl) {
      frameTex.forEach(function (s) { gl.deleteTexture(s.t); });
      gl.deleteBuffer(buf); gl.deleteProgram(photoProg.p); gl.deleteProgram(filmProg.p);
    }
    pinsEl.textContent = ''; panel.textContent = ''; panel.hidden = true; badge.textContent = '0';
    $$('[data-sw]').forEach(function (b) { b.setAttribute('aria-checked', 'true'); });
    ml.classList.remove('js', 'walk'); head.classList.remove('in');
    fallback.style.visibility = '';
  };
})
/* @end tour */
