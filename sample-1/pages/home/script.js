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

/* @section cinema */
(function (root, { signal } = {}) {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const track = root.querySelector(".sights-track");
  const sightsControls = root.querySelector(".sights-controls");
  const prevButton = root.querySelector(".sight-prev");
  const nextButton = root.querySelector(".sight-next");
  if (!track || !sightsControls || !prevButton || !nextButton) return;
  const originalCards = Array.from(track.querySelectorAll(".sight-card"));
  const originalSightCount = originalCards.length;

  let targetMouseX = 0, targetMouseY = 0, mouseX = 0, mouseY = 0;
  let targetScroll = 0, smoothScroll = 0;
  let initialized = false;
  let rafPending = 0, jumpRaf = 0;
  let sightCards = [];
  let activeSight = originalSightCount;

  const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));
  const smoothstep = (e0, e1, v) => { const x = clamp((v - e0) / (e1 - e0)); return x * x * (3 - 2 * x); };
  const lerp = (a, b, t) => a + (b - a) * t;
  const segmentInOut = (s, a, b, c, d) => {
    const enter = smoothstep(a, b, s), exit = smoothstep(c, d, s);
    return { enter, exit, active: enter * (1 - exit) };
  };
  const getScrollDistance = () =>
    clamp(-root.getBoundingClientRect().top, 0, root.offsetHeight - window.innerHeight);
  const set = (name, value) => root.style.setProperty(name, value);

  function requestTick() {
    if (rafPending) return;
    rafPending = requestAnimationFrame(update);
  }

  function update() {
    rafPending = 0;
    targetScroll = getScrollDistance();
    if (!initialized || reduceMotion.matches) { smoothScroll = targetScroll; initialized = true; }
    else { smoothScroll = lerp(smoothScroll, targetScroll, 0.14); }
    if (Math.abs(smoothScroll - targetScroll) < 0.08) smoothScroll = targetScroll;

    if (reduceMotion.matches) {
      targetMouseX = targetMouseY = mouseX = mouseY = 0;
    } else {
      mouseX = lerp(mouseX, targetMouseX, 0.12);
      mouseY = lerp(mouseY, targetMouseY, 0.12);
    }

    const frame2 = segmentInOut(smoothScroll, 560, 900, 1300, 1620);
    const frame3 = segmentInOut(smoothScroll, 1760, 2140, 2540, 2700);
    const progress = clamp(smoothScroll / 2700);
    const introExit = smoothstep(90, 650, smoothScroll);
    const sightsEnterRaw = smoothstep(2760, 3560, smoothScroll);
    const sightsEnter = Math.pow(sightsEnterRaw, 1.55);
    const sightsControlsEnter = smoothstep(3360, 3660, smoothScroll);
    const blurActive = clamp(frame2.active + frame3.active);
    const frame2Opacity = frame2.active * (1 - frame3.enter);
    const splitDrift = Math.pow(frame2.enter, 1.5);
    const panel2Opacity = frame2.active * (1 - frame2.exit);
    const panel3Opacity = frame3.active * (1 - frame3.exit);
    const backScale = 0.76 + progress * 0.2 + frame2.enter * 0.18 + frame3.enter * 0.16;
    const sharedHeroY = progress * -74;
    const sharedHeroScale = progress * 0.23;
    const sightsScreenTop = Math.min(220, Math.max(112, window.innerHeight * 0.19)) - 50;
    const sightsParentTop = window.innerHeight - (window.innerHeight - sightsScreenTop) / backScale;

    set("--mx", (reduceMotion.matches ? 0 : mouseX).toFixed(4));
    set("--my", (reduceMotion.matches ? 0 : mouseY).toFixed(4));

    set("--back-opacity", (1 - frame2.active * 0.06).toFixed(4));
    set("--back-x", `${(mouseX * -12).toFixed(3)}px`);
    set("--back-y", `${(mouseY * -4).toFixed(3)}px`);
    set("--back-scale", backScale.toFixed(5));
    set("--four-y", `${(10 + progress * 10).toFixed(3)}vh`);
    set("--four-scale", (0.78 + progress * 0.16).toFixed(5));
    set("--bazaar-y", `${(20 - progress * 8).toFixed(3)}vh`);
    set("--blur-px", `${(blurActive * 14).toFixed(3)}px`);
    set("--back-brightness", (1 - blurActive * 0.255).toFixed(4));
    set("--bazaar-blur-px", `${(frame2.active * 14).toFixed(3)}px`);
    set("--bazaar-brightness", (1 - frame2.active * 0.255 - frame3.active * 0.06).toFixed(4));
    set("--bazaar-saturation", (1 + frame3.active * 0.18).toFixed(4));
    set("--shade-opacity", "1");
    set("--shade-z", frame2.active > 0.02 ? "2" : "0");
    set("--shade-top-alpha", (blurActive * 0.465).toFixed(4));
    set("--shade-mid-alpha", (blurActive * 0.42).toFixed(4));
    set("--shade-bottom-alpha", (blurActive * 0.51).toFixed(4));

    set("--title-y", `${(introExit * -210).toFixed(3)}px`);
    set("--title-scale", (1 - introExit * 0.08).toFixed(5));
    set("--title-opacity", (1 - introExit).toFixed(4));

    set("--bridge-x", `calc(-50% + ${(mouseX * 18).toFixed(3)}px)`);
    set("--bridge-y", `${(mouseY * 8 + sharedHeroY - frame2.exit * 760).toFixed(3)}px`);
    set("--bridge-bottom", `${(5 - frame2.enter * 13).toFixed(3)}vh`);
    set("--bridge-width", `${(67.2 + frame2.enter * 37.8).toFixed(3)}vw`);
    set("--bridge-scale", (1.02 + sharedHeroScale + frame2.exit * 0.46).toFixed(5));

    const splitY = `${(mouseY * 10 + sharedHeroY - splitDrift * 180).toFixed(3)}px`;
    const splitScale = (1 + sharedHeroScale + frame2.enter * 0.74).toFixed(5);
    set("--split-left-x", `calc(-50% + ${(-splitDrift * 46).toFixed(3)}vw + ${(mouseX * 22).toFixed(3)}px)`);
    set("--split-left-y", splitY);
    set("--split-left-scale", splitScale);
    set("--split-right-x", `calc(-50% + ${(splitDrift * 46).toFixed(3)}vw + ${(mouseX * 22).toFixed(3)}px)`);
    set("--split-right-y", splitY);
    set("--split-right-scale", splitScale);

    set("--frame2-opacity", frame2Opacity.toFixed(4));
    set("--frame2-x", `calc(-50% + ${(mouseX * 10).toFixed(3)}px)`);
    set("--frame2-y", `calc(-50% + ${(mouseY * 8 - frame2.exit * 150).toFixed(3)}px)`);
    set("--frame2-scale", (1.06 + frame2.enter * 0.08 + frame2.exit * 0.08).toFixed(5));

    set("--intro-copy-y", `${(introExit * 90).toFixed(3)}px`);
    set("--intro-copy-opacity", (1 - introExit).toFixed(4));
    set("--panel2-opacity", panel2Opacity.toFixed(4));
    set("--panel2-y", `calc(-50% + ${(-frame2.exit * 86 + (1 - frame2.enter) * 58).toFixed(3)}px)`);
    set("--panel3-opacity", panel3Opacity.toFixed(4));
    set("--panel3-y", `calc(-50% + ${(-frame3.exit * 86 + (1 - frame3.enter) * 58).toFixed(3)}px)`);

    set("--sights-opacity", sightsEnter.toFixed(4));
    set("--sights-controls-opacity", sightsControlsEnter.toFixed(4));
    sightsControls.classList.toggle("is-ready", sightsControlsEnter > 0.98);
    set("--sights-visibility", sightsEnter > 0.01 ? "visible" : "hidden");
    set("--sights-y", "0px");
    set("--sights-enter-x", `${((1 - sightsEnter) * 420).toFixed(3)}vw`);
    set("--sights-scale", (1 / backScale).toFixed(5));
    set("--sights-top", `${sightsParentTop.toFixed(3)}px`);
    set("--sights-screen-top", `${sightsScreenTop.toFixed(3)}px`);

    if (Math.abs(smoothScroll - targetScroll) > 0.08 ||
        Math.abs(mouseX - targetMouseX) > 0.001 ||
        Math.abs(mouseY - targetMouseY) > 0.001) requestTick();
  }

  function updateSightSlider() {
    if (!sightCards.length) return;
    const cardWidth = sightCards[0].offsetWidth;
    const gap = parseFloat(getComputedStyle(track).columnGap || "0") || 0;
    set("--sights-shift", `${-(cardWidth + gap) * activeSight}px`);
    sightCards.forEach((card, index) => card.classList.toggle("is-active", index === activeSight));
  }

  function moveSightSlider(direction) {
    const next = activeSight + direction;
    // Very fast clicking must not run past the cloned cards before the loop resets.
    if (next < 0 || next >= sightCards.length) return;
    activeSight = next;
    updateSightSlider();
    // Without a transition there is no transitionend, so reset the loop here.
    if (reduceMotion.matches) normalizeSightSlider();
  }

  function selectSightCard(card) {
    const index = Number(card.dataset.sightIndex);
    if (Number.isFinite(index)) activeSight = index;
    updateSightSlider();
    if (reduceMotion.matches) normalizeSightSlider();
  }

  function jumpSightSlider(index) {
    track.classList.add("is-jumping");
    activeSight = index;
    updateSightSlider();
    cancelAnimationFrame(jumpRaf);
    jumpRaf = requestAnimationFrame(() => {
      jumpRaf = requestAnimationFrame(() => track.classList.remove("is-jumping"));
    });
  }

  function normalizeSightSlider() {
    if (activeSight >= originalSightCount * 2) jumpSightSlider(activeSight - originalSightCount);
    else if (activeSight < originalSightCount) jumpSightSlider(activeSight + originalSightCount);
  }

  function setupSightSlider() {
    track.replaceChildren();
    for (let setIndex = 0; setIndex < 3; setIndex += 1) {
      originalCards.forEach((card, cardIndex) => {
        const clone = card.cloneNode(true);
        clone.dataset.sightIndex = String(setIndex * originalSightCount + cardIndex);
        clone.addEventListener("click", () => selectSightCard(clone), { signal });
        clone.addEventListener("keydown", (event) => {
          if (event.key !== "Enter" && event.key !== " ") return;
          event.preventDefault();
          selectSightCard(clone);
        }, { signal });
        track.append(clone);
      });
    }
    sightCards = Array.from(track.children);
    activeSight = originalSightCount;
    track.addEventListener("transitionend", normalizeSightSlider, { signal });
    updateSightSlider();
  }

  window.addEventListener("scroll", requestTick, { passive: true, signal });
  window.addEventListener("resize", () => { updateSightSlider(); requestTick(); }, { signal });
  window.addEventListener("pointermove", (event) => {
    targetMouseX = event.clientX / window.innerWidth - 0.5;
    targetMouseY = event.clientY / window.innerHeight - 0.5;
    requestTick();
  }, { passive: true, signal });
  prevButton.addEventListener("click", () => moveSightSlider(-1), { signal });
  nextButton.addEventListener("click", () => moveSightSlider(1), { signal });

  // A scene photo whose host does not answer stays hidden instead of showing the browser's broken-image icon.
  const sceneImages = Array.from(root.querySelectorAll(".scene-img"));
  sceneImages.forEach((img) => {
    const sync = () => { img.style.visibility = img.complete && img.naturalWidth === 0 ? "hidden" : ""; };
    img.addEventListener("error", sync, { signal });
    img.addEventListener("load", sync, { signal });
    sync();
  });

  setupSightSlider();
  requestTick();

  return function cleanup() {
    sceneImages.forEach((img) => { img.style.visibility = ""; });
    cancelAnimationFrame(rafPending);
    cancelAnimationFrame(jumpRaf);
    track.classList.remove("is-jumping");
    sightsControls.classList.remove("is-ready");
    track.replaceChildren(...originalCards);
    Array.from(root.style).filter((name) => name.startsWith("--")).forEach((name) => root.style.removeProperty(name));
  };
})
/* @end cinema */
