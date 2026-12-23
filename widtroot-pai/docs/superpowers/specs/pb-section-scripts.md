<!-- cuanbro:managed-file v=28 | Managed by CuanBro: edits here are replaced when CuanBro updates its rules. Put your own rules in AGENTS.md, outside the managed block. -->
# Section scripts

## The contract
Each section's region in `pages/<slug>/script.js` holds exactly one function expression:

```js
(function (root, { signal } = {}) {
  // root is this section's <section> element. Query only inside it: root.querySelector(...).
  // Pass { signal } to every addEventListener so aborting removes them.
  return function cleanup() {
    // undo everything the setup started
  };
})
```

The app's runtime registers the function under the section key and calls it with the section root and an `AbortSignal`. It aborts the signal and calls `cleanup` whenever the section re-renders on the canvas or leaves the page. The same runtime runs in the preview and in the exported site.

## What cleanup must undo
- **Loops:** cancel every `requestAnimationFrame`, `setInterval` and `setTimeout`.
- **Listeners:** remove every listener not tied to `signal`. That includes those on `window` and `document`.
- **Observers:** disconnect every `IntersectionObserver`, `ResizeObserver` and `MutationObserver`.
- **Memory:** call `URL.revokeObjectURL` for every Blob URL, and `close()` on every `ImageBitmap` you created.
- **Libraries:** stop and destroy library instances (timelines, sliders) the setup created.

A script that leaks gets slower every time the owner edits the canvas.

## External media
- **Assume `fetch` can fail on another host's media**, usually because of CORS, which the app cannot change. Always fall back. For example, if fetching a video into a Blob for frame-accurate scrubbing fails, set `<video src>` to the URL directly and scrub with `currentTime`.
- **Show something without JavaScript.** Keep the media element in the markup with its real `src` or `poster`, so the page shows something even if the script fails.

## Motion and accessibility
- **Reduced motion:** respect `@media (prefers-reduced-motion: reduce)` and `matchMedia('(prefers-reduced-motion: reduce)')`. Reduce motion to a fade or a static state.
- **Performance:** animate only `transform` and `opacity` in loops.
- **Visible content:** never hide essential copy until a script reveals it; content must be readable with JavaScript off.
- **Keyboard:** controls the script adds must work from the keyboard, with a visible focus state.
