---
title: Web performance and accessibility
summary: How Core Web Vitals measure a page, the techniques that make pages load and respond fast (bundling, code splitting, lazy loading, images, caching), and the accessibility basics every frontend engineer is expected to know.
level: intermediate
minutes: 15
---
Two questions show up in almost every frontend loop, often in the same round: "How would you make this page faster?" and "Is this component accessible?" Both reward a structured answer over a list of tricks. After this article you will be able to explain what Core Web Vitals measure, pick the right fix for each one, describe bundling, code splitting, image and caching strategies, and review a component for semantic HTML, ARIA, keyboard access and colour contrast.

## Measure first: Core Web Vitals

Google's **Core Web Vitals** are three user-centred metrics. As of 2026 they are:

| Metric | What it measures | Good | Poor |
|---|---|---|---|
| **LCP**, Largest Contentful Paint | when the biggest image or text block in the viewport is painted | at most 2.5 s | over 4 s |
| **INP**, Interaction to Next Paint | how long the page takes to show a response after clicks, taps and key presses, across the whole visit | at most 200 ms | over 500 ms |
| **CLS**, Cumulative Layout Shift | how much visible content jumps around unexpectedly | at most 0.1 | over 0.25 |

A page "passes" when the **75th percentile** of real visits is in the good range, so the slow phones on poor networks matter, not just your laptop. INP replaced the older First Input Delay (FID) metric in March 2024, because FID only measured the delay before the *first* interaction's handler started.

Two other metrics help with diagnosis: **TTFB** (time to first byte, how fast the server responds) and **FCP** (first contentful paint, when anything appears).

There are two kinds of data. **Lab data** comes from tools such as Lighthouse and the browser's Performance panel, in a controlled run; it is great for debugging. **Field data** (real user monitoring) comes from actual visitors, for example through the `web-vitals` library or the Chrome UX Report; it is what users experience. Start with field data to find the problem and use lab data to fix it.

```flow
title: Where each metric comes from during a page load
Request -> Server: TTFB
Server -> HTML parsed: bytes arrive
HTML parsed -> First paint: FCP
First paint -> Hero image painted: LCP
Hero image painted -> User taps: page interactive
User taps -> Next frame painted: INP
note: CLS is collected through the whole visit, whenever content moves without the user causing it.
```

## Fixing LCP: get the main content on screen sooner

LCP is usually a hero image or a heading. It is delayed by four things, in order: slow server response, render-blocking resources, slow loading of the LCP resource itself, and client-side rendering that waits for JavaScript.

- **Faster server response**: cache HTML at a CDN, server-render or statically generate the page instead of rendering everything in the browser.
- **Unblock rendering**: inline the small amount of critical CSS, load the rest without blocking, and use `defer` for scripts.
- **Prioritise the LCP image**: make it discoverable in the HTML (not set later by JavaScript), never lazy-load it, and give it a high priority:

```text
<img src="/hero.avif" width="1200" height="600" alt="Students in a library"
     fetchpriority="high">
```

- **Preconnect** to critical third-party origins (`<link rel="preconnect" href="https://cdn.example.com">`) so the connection setup starts early.

## Fixing INP: keep the main thread free

INP is poor when the main thread is busy at the moment the user interacts, or when the handler itself does heavy work before the next paint. Any task longer than 50 ms is called a **long task**.

- Ship less JavaScript (see bundling below), and audit third-party scripts, which are a frequent cause.
- Break long work into smaller tasks so the browser can respond in between, for example by yielding with `await new Promise(r => setTimeout(r, 0))` or `scheduler.yield()` where supported.
- Do the visible part of the response first (show the spinner, toggle the button), and defer the rest.
- Move heavy computation to a Web Worker.
- In React, avoid re-rendering huge trees on every keystroke; use memoisation, virtualised lists and transitions for non-urgent updates.

## Fixing CLS: reserve space

Content jumps when something arrives late and pushes what is already there.

- Always set `width` and `height` attributes (or CSS `aspect-ratio`) on images, videos and iframes, so the browser reserves the right box before they load.
- Reserve space for ads, embeds and banners with a fixed `min-height`.
- Do not insert content above existing content unless the user asked for it.
- Load web fonts with `font-display: swap` or `optional` and a similar fallback font, so text does not reflow badly.
- Animate with `transform`, not with `top` or `height`.

## Bundling, tree shaking and code splitting

A **bundler** (Vite, webpack, esbuild, Rollup and others) takes your modules and produces a small number of optimised files. Along the way:

- **Minification** removes whitespace and shortens names.
- **Tree shaking** removes exports nobody imports. It works on ES modules (`import`/`export`), because their structure is known before the code runs. Import only what you need: `import debounce from "lodash-es/debounce"` rather than the whole library.
- **Code splitting** breaks the bundle into chunks loaded on demand, so the first page does not download code for every page.

The browser primitive is the dynamic `import()`, which returns a promise of a module. Bundlers turn each one into a separate chunk. In React:

```javascript
import { lazy, Suspense } from "react";

const AdminPanel = lazy(() => import("./AdminPanel"));

function App({ isAdmin }) {
  return (
    <Suspense fallback={<p>Loading...</p>}>
      {isAdmin && <AdminPanel />}
    </Suspense>
  );
}
```

Split by **route** first (each page its own chunk), then by heavy, rarely used features (charts, editors, modals). Frameworks such as Next.js split by route automatically. Check your bundle with a visualiser to find large dependencies.

## Lazy loading and images

Images are often the heaviest part of a page.

- **Native lazy loading**: `loading="lazy"` on images and iframes below the fold defers them until the user scrolls near. Never use it on the LCP image.
- **Responsive images**: send small files to small screens with `srcset` and `sizes`:

```text
<img src="/card-800.jpg"
     srcset="/card-400.jpg 400w, /card-800.jpg 800w, /card-1600.jpg 1600w"
     sizes="(max-width: 600px) 100vw, 400px"
     width="800" height="500" alt="Dashboard showing weekly progress"
     loading="lazy">
```

The browser picks the smallest file that looks sharp for the display.

- **Modern formats**: AVIF and WebP are usually much smaller than JPEG and PNG at similar quality. Use `<picture>` with fallbacks if you must support old browsers.
- **Compress and size correctly**: never ship a 4000-pixel image into a 400-pixel slot.

For your own components, `IntersectionObserver` tells you when an element enters the viewport, which is the building block for lazy-loading anything and for infinite scroll.

## Caching

The fastest request is the one you never make. HTTP caching is controlled by response headers:

- **Hashed static assets** (`app.3f9a2c.js`): the file name changes whenever the content changes, so cache them forever: `Cache-Control: public, max-age=31536000, immutable`.
- **HTML**: must update quickly, so use `Cache-Control: no-cache`, which means "store it, but check with the server before using it". The server answers `304 Not Modified` if the `ETag` still matches, which costs a round trip but no download.
- **API responses**: short `max-age` or `stale-while-revalidate`, which serves a cached copy immediately and refreshes it in the background.

A **CDN** stores copies close to users, cutting latency. A **service worker** can cache assets and responses in the browser for offline support and instant repeat visits. Compression (Brotli or gzip) on text responses is a quick win that many sites still miss.

## Accessibility: building for everyone

Accessibility (often written **a11y**) means people using screen readers, keyboards, voice control, magnification or high contrast can use your product. It is part of quality, it is a legal requirement in many places, and the guidelines most teams follow are the **Web Content Accessibility Guidelines (WCAG)**, version 2.2 as of 2026, usually at level AA.

### Semantic HTML first

The most effective accessibility work is using the right element. A `<button>` is focusable, works with Enter and Space, and is announced as a button, all for free. A `<div onclick>` has none of that.

```text
<!-- Inaccessible -->
<div class="btn" onclick="save()">Save</div>

<!-- Accessible, with no extra work -->
<button type="button" onclick="save()">Save</button>
```

Use landmarks (`<header>`, `<nav>`, `<main>`, `<footer>`), a logical heading order (`h1` then `h2`, no skipped levels for styling), `<label for>` on every form field, lists for lists and `<a href>` for navigation. Give every meaningful image useful `alt` text, and decorative images `alt=""` so screen readers skip them.

### ARIA basics

ARIA attributes add meaning that HTML cannot express. The first rule of ARIA: **do not use ARIA if a native element does the job**. ARIA only changes what assistive technology announces; it adds no behaviour.

Common, legitimate uses:

- `aria-label` names a control with no visible text, such as an icon button: `<button aria-label="Close dialog">×</button>`.
- `aria-expanded="true|false"` on a button that opens a menu or accordion.
- `aria-live="polite"` on a region whose text updates, so screen readers announce changes like "3 results found".
- `aria-describedby` links an input to its error message.
- `aria-hidden="true"` hides decorative content from screen readers (never on focusable elements).

### Keyboard access

Every action must work without a mouse.

- Everything interactive must be reachable with Tab in a logical order. Use `tabindex="0"` to make a custom widget focusable and `tabindex="-1"` for elements you focus from code. Avoid positive `tabindex` values, which break the natural order.
- Never remove the focus outline without a visible replacement. `:focus-visible` lets you show it for keyboard users only.
- Modals should move focus inside when opened, keep Tab inside while open, close on Escape, and return focus to the button that opened them. The native `<dialog>` element with `showModal()` handles much of this.
- Add a "Skip to main content" link as the first focusable element on content-heavy pages.

### Colour and contrast

WCAG AA requires a contrast ratio of at least **4.5:1** for normal text, **3:1** for large text (roughly 24 px regular or 19 px bold and above), and **3:1** for meaningful UI parts such as input borders and focus indicators. Never use colour alone to carry meaning: an error field needs an icon or message, not just a red border. Browser dev tools show contrast ratios when you inspect text.

### Testing

Use automated checkers such as axe or Lighthouse's accessibility audit to catch mechanical issues, then test by hand: unplug the mouse and use the page with the keyboard, and try a screen reader (NVDA on Windows, VoiceOver on Mac and iOS, TalkBack on Android). Automated tools miss many real problems, such as confusing focus order or unhelpful labels.

## Interview questions

**Q:** What are Core Web Vitals?

LCP measures loading (when the largest content element paints, good at 2.5 s or less), INP measures responsiveness to interactions (good at 200 ms or less), and CLS measures visual stability (good at 0.1 or less). They are judged at the 75th percentile of real user visits.

**Q:** How would you improve a poor LCP?

Find the LCP element first. Then reduce server response time (CDN, caching, server rendering), remove render-blocking CSS and scripts, make the LCP image discoverable in HTML with `fetchpriority="high"` and no lazy loading, and serve it in a modern format at the right size.

**Q:** What is code splitting and how do you do it in React?

Splitting the JavaScript bundle into chunks loaded on demand so the first load is smaller. Use dynamic `import()`; in React, wrap it with `React.lazy` and render inside `Suspense` with a fallback. Split by route first, then by heavy features.

**Q:** How would you set caching headers for a single-page app?

Hashed JS and CSS files get a one-year `max-age` with `immutable`, because a change produces a new file name. The HTML gets `no-cache` so the browser revalidates it every time and picks up new asset names. API responses get short or `stale-while-revalidate` lifetimes depending on how fresh they must be.

**Q:** What causes layout shift and how do you prevent it?

Content that loads late without reserved space, such as images without dimensions, ads, embeds, banners inserted at the top and font swaps. Set width and height or `aspect-ratio`, reserve space for dynamic slots, avoid inserting content above existing content, and tune font loading.

**Q:** How would you make a custom dropdown accessible?

Prefer a native `<select>` if the design allows. Otherwise use a button with `aria-expanded` and `aria-haspopup`, a list with appropriate roles, full keyboard support (arrows, Enter, Escape, Tab), visible focus, and focus returning to the button on close. Test it with a screen reader.

**Q:** What is the first rule of ARIA?

Do not use ARIA when a native HTML element or attribute already provides the meaning and behaviour. ARIA only changes how things are announced; it adds no keyboard handling or focus behaviour, so incorrect ARIA can make a page worse.

## Further reading

- [web.dev: Web Vitals](https://web.dev/articles/vitals)
- [web.dev: Optimize Largest Contentful Paint](https://web.dev/articles/optimize-lcp)
- [MDN: Lazy loading](https://developer.mozilla.org/en-US/docs/Web/Performance/Guides/Lazy_loading)
- [MDN: Accessibility](https://developer.mozilla.org/en-US/docs/Web/Accessibility)
- [W3C WAI: WCAG 2 overview](https://www.w3.org/WAI/standards-guidelines/wcag/)
