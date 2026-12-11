---
title: The browser: DOM, events and rendering
summary: How events travel through the DOM, how the browser turns HTML and CSS into pixels, what makes pages janky, where to store data on the client, and how to write debounce and throttle from scratch.
level: intermediate
minutes: 15
---
Frontend interviews do not stop at the language. They ask how the browser itself works: why a click handler on a parent fires for a child, why a page flickers when you change a class, why a script tag in the head slows everything down, and where you should keep a login token. After this article you will be able to explain event propagation and delegation, walk through the critical rendering path, avoid layout thrashing, choose a storage option, and write `debounce` and `throttle` on a whiteboard.

## The DOM in one paragraph

The browser parses HTML into the **Document Object Model**, a tree of node objects. JavaScript reads and changes the page only through this tree: `document.querySelector` finds nodes, `element.textContent` and `classList` change them, `appendChild` and `remove` reshape the tree. Every change can cause the browser to recompute styles, layout or pixels, which is why *how* you change the DOM matters for performance.

## Events: capture, target, bubble

When you click a button inside a list inside the body, the click does not happen only on the button. The event travels through the tree in three phases:

1. **Capture phase**: from `window` down through each ancestor to the target's parent.
2. **Target phase**: at the element that was actually clicked.
3. **Bubble phase**: back up from the target through each ancestor to `window`.

```text
<ul id="list">
  <li><button id="buy">Buy</button></li>
</ul>
```

```javascript
const list = document.getElementById("list");
const buy = document.getElementById("buy");

list.addEventListener("click", () => console.log("list, capture"), { capture: true });
list.addEventListener("click", () => console.log("list, bubble"));
buy.addEventListener("click", () => console.log("button"));

// Clicking the button prints:
// list, capture
// button
// list, bubble
```

By default, `addEventListener` listens in the bubble phase. Pass `{ capture: true }` (or `true` as the third argument) to listen on the way down.

Inside a handler, two properties are easy to mix up:

- `event.target` is the element where the event started (the button).
- `event.currentTarget` is the element whose listener is running right now (the list).

Three methods control what happens next:

| Method | Effect |
|---|---|
| `event.stopPropagation()` | The event stops travelling to further elements. Other listeners on the *current* element still run. |
| `event.stopImmediatePropagation()` | Also stops the remaining listeners on the current element. |
| `event.preventDefault()` | Cancels the browser's default action (following a link, submitting a form, checking a box). Propagation continues. |

> **Common mistake:** Using `stopPropagation` to "fix" a bug where a parent reacts to a child's click. It breaks anything else that relies on bubbling, such as analytics or a "click outside to close" handler. Check `event.target` in the parent instead.

Not every event bubbles. `focus`, `blur`, `mouseenter` and `mouseleave` do not; `focusin`, `focusout`, `mouseover` and `mouseout` are their bubbling versions.

## Event delegation

Suppose a list has 1,000 rows, each with a delete button, and rows are added and removed all the time. Attaching 1,000 listeners costs memory, and every new row needs a new listener. **Event delegation** attaches one listener to a common ancestor and uses bubbling to find out which child was clicked:

```javascript
list.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action='delete']");
  if (!button || !list.contains(button)) return;
  const row = button.closest("li");
  row.remove();
});
```

`closest` matters: if the button contains an icon, `event.target` may be the `<svg>` inside it, and `closest` walks up to the button. Delegation works for rows added later, because the listener is on the parent that never changes. React uses the same idea internally: it attaches listeners at the root and dispatches to your components.

## The critical rendering path

The **critical rendering path** is the sequence of work between receiving HTML and painting the first pixels.

```flow
title: From bytes to pixels
HTML -> DOM tree -> Render tree: elements
CSS -> CSSOM -> Render tree: computed styles
note: The render tree holds only visible nodes, each with its final styles. display:none nodes are left out.
Render tree -> Layout: sizes and positions
Layout -> Paint: fill pixels into layers
Paint -> Composite: combine layers on the GPU
note: Composite puts the layers together in the right order; the result appears on screen.
```

1. **Parse HTML into the DOM.** Parsing is incremental: the browser builds the tree as bytes arrive.
2. **Parse CSS into the CSSOM.** CSS is **render-blocking**: the browser will not paint until the CSS it knows about has loaded, because painting with missing styles would cause a flash of unstyled content.
3. **Build the render tree** by matching styles to visible nodes.
4. **Layout** (also called reflow): compute each box's exact size and position.
5. **Paint**: draw text, colours, borders, shadows and images into layers.
6. **Composite**: combine the layers, in order, into the final frame.

### Scripts and the parser

A plain `<script src>` is **parser-blocking**: the HTML parser stops, downloads and runs the script, then continues. The script might call `document.write` or read styles, so the browser has no choice. Two attributes change that:

| Attribute | Download | Runs | Order kept? |
|---|---|---|---|
| none | blocks parsing | immediately | yes |
| `defer` | in parallel | after parsing finishes, before `DOMContentLoaded` | yes |
| `async` | in parallel | as soon as it is downloaded, pausing the parser then | no |

Use `defer` for your app code that needs the DOM. Use `async` for independent scripts such as analytics. Module scripts (`type="module"`) are deferred by default.

## Reflow, repaint and layout thrashing

Changes cost different amounts depending on how far back in the pipeline they push the browser:

- Changing `width`, `height`, `top`, `font-size` or adding nodes changes geometry: **layout, paint and composite** all run again.
- Changing `color` or `background-color` changes pixels only: **paint and composite**.
- Changing `transform` or `opacity` on an element on its own layer can often skip layout and paint: **composite only**. This is why smooth animations use `transform` and `opacity`.

The browser batches DOM changes and does layout once, just before the next frame. But if you *read* a layout value (`offsetHeight`, `getBoundingClientRect`, `scrollTop`) after a write, the browser must do layout immediately to give you a correct answer. Alternating reads and writes in a loop forces a layout on every iteration. That is **layout thrashing**:

```javascript
// Slow: write, read, write, read ... forces layout each time
for (const box of boxes) {
  box.style.width = container.offsetWidth / 2 + "px";
}

// Fast: read once, then do all the writes
const half = container.offsetWidth / 2;
for (const box of boxes) {
  box.style.width = half + "px";
}
```

Other habits that help: change a class instead of many inline styles, build large lists in a `DocumentFragment` before inserting, and put visual updates inside `requestAnimationFrame` so they run once per frame.

## Where to store data on the client

| Option | Size (typical) | Lifetime | Sent to server? | API |
|---|---|---|---|---|
| Cookies | about 4 KB each | set by `Expires`/`Max-Age`, or until the browser session ends | yes, with every matching request | `document.cookie`, `Set-Cookie` header |
| `localStorage` | around 5 MB per origin | until cleared | no | synchronous, strings only |
| `sessionStorage` | around 5 MB per origin | until the tab is closed | no | synchronous, strings only |
| IndexedDB | large, a share of free disk | until cleared or evicted | no | asynchronous, stores objects and files |
| Cache API | large, a share of free disk | until cleared or evicted | no | asynchronous, stores request/response pairs (used by service workers) |

Exact limits differ by browser, so treat these as rough figures.

Security decides the hard question, where to keep an authentication token. Anything in `localStorage` can be read by any script running on your page, so one cross-site scripting (XSS) bug leaks it. A cookie with the `HttpOnly` flag cannot be read by JavaScript at all. Add `Secure` (HTTPS only) and `SameSite=Lax` or `Strict` to limit cross-site requests, which reduces cross-site request forgery (CSRF) risk. That is why many teams keep session tokens in `HttpOnly` cookies. Saying "it depends on the threat model, and here are the trade-offs" is a strong interview answer.

## Debounce and throttle

Some events fire very often: `input` on every keystroke, `scroll` and `resize` many times a second. Two techniques limit how often your handler runs.

**Debounce**: wait until the events *stop* for a given time, then run once. Use it for search-as-you-type: send one request after the user pauses, not one per letter.

```javascript
function debounce(fn, wait) {
  let timer = null;
  return function (...args) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), wait);
  };
}

const onInput = debounce((e) => search(e.target.value), 300);
input.addEventListener("input", onInput);
```

Each call cancels the pending timer and starts a new one. The function only runs when 300 ms pass with no new call. The closure keeps `timer` alive between calls, and `fn.apply(this, args)` passes along the original `this` and arguments.

**Throttle**: run at most once every given interval, no matter how often the event fires. Use it for scroll position tracking or resize handling, where you want steady updates during the activity.

```javascript
function throttle(fn, interval) {
  let last = 0;
  let timer = null;
  return function (...args) {
    const now = Date.now();
    const remaining = interval - (now - last);
    if (remaining <= 0) {
      clearTimeout(timer);
      timer = null;
      last = now;
      fn.apply(this, args);
    } else if (!timer) {
      // make sure the final call is not lost
      timer = setTimeout(() => {
        last = Date.now();
        timer = null;
        fn.apply(this, args);
      }, remaining);
    }
  };
}
```

This version runs immediately on the first call, then at most once per interval, and schedules one trailing call so the last position is not dropped. A simpler version without the trailing call is acceptable in many interviews, but mention the trade-off.

> **Tip:** A common follow-up is "add a `cancel` method" or "support a leading call for debounce". Both are small changes once you understand the timer in the closure.

## Interview questions

**Q:** Explain event bubbling and capturing.

An event travels from the window down to the target (capture), fires at the target, then travels back up to the window (bubble). Listeners run in the bubble phase by default; `{ capture: true }` makes them run on the way down. `stopPropagation` stops the event from reaching further elements.

**Q:** What is event delegation and why use it?

Instead of a listener on each child, you attach one listener to a common ancestor and use `event.target` (usually with `closest`) to find which child triggered it. It saves memory, and it automatically works for children added later.

**Q:** What is the difference between `event.target` and `event.currentTarget`?

`target` is the element where the event originated; `currentTarget` is the element whose listener is currently running. With delegation, `currentTarget` is the parent and `target` is the clicked child.

**Q:** Walk me through the critical rendering path.

The browser parses HTML into the DOM and CSS into the CSSOM, combines them into a render tree of visible nodes, runs layout to compute geometry, paints pixels into layers and composites the layers into a frame. CSS blocks rendering and plain scripts block parsing, so you inline critical CSS and use `defer` or `async` for scripts.

**Q:** What is the difference between reflow and repaint?

Reflow (layout) recomputes sizes and positions and is triggered by geometry changes; it is followed by repaint. Repaint redraws pixels when only visual properties such as colour change. Animating `transform` and `opacity` can avoid both and only composite.

**Q:** What is the difference between `defer` and `async`?

Both download the script without blocking parsing. `defer` scripts run in document order after parsing finishes. `async` scripts run as soon as each one downloads, in no guaranteed order.

**Q:** Where would you store an auth token?

An `HttpOnly`, `Secure`, `SameSite` cookie keeps it out of reach of JavaScript, so an XSS bug cannot read it, though you then need CSRF protection for state-changing requests. `localStorage` is easier to use but any injected script can read it.

**Q:** Implement debounce. How is it different from throttle?

Keep a timer in a closure; on each call clear it and set a new one that calls the function after `wait` ms. Debounce runs once after activity stops; throttle runs at most once per interval while activity continues.

## Further reading

- [MDN: Event bubbling](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Scripting/Event_bubbling)
- [MDN: Critical rendering path](https://developer.mozilla.org/en-US/docs/Web/Performance/Guides/Critical_rendering_path)
- [web.dev: Avoid large, complex layouts and layout thrashing](https://web.dev/articles/avoid-large-complex-layouts-and-layout-thrashing)
- [MDN: Web Storage API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Storage_API)
