---
title: The event loop and async JavaScript
summary: How a single-threaded language handles timers, network calls and promises, the difference between tasks and microtasks, and how to solve any output-ordering puzzle step by step.
level: intermediate
minutes: 15
---
JavaScript runs your code on one thread, yet a page can wait for a network response, run a timer and react to clicks all at once. The piece that makes this work is the **event loop**. Interviewers test it with output-ordering puzzles: a mix of `console.log`, `setTimeout`, promises and `async` functions, and the question "in what order do these print?". By the end of this article you will have a reliable method for those puzzles and you will be able to write promise utilities such as `sleep`, `promiseAll` and a retry helper.

## The pieces

There are four moving parts. Learn them by name; the puzzles are just these parts interacting.

1. **The call stack.** Where JavaScript is running right now. Calling a function pushes a frame; returning pops it. While the stack is not empty, nothing else can run.
2. **The host's APIs.** The browser (or Node.js) provides timers, network requests, DOM events and so on. They do their waiting *outside* the JavaScript thread.
3. **The task queue** (often called the macrotask queue). When a timer fires, a click happens or a network response arrives, the host puts a callback here.
4. **The microtask queue.** Promise reactions (`.then`, `.catch`, `.finally`), the code after an `await`, and `queueMicrotask` callbacks go here.

The loop itself is simple:

1. Take **one** task from the task queue and run it until the stack is empty. (Running your script for the first time counts as a task.)
2. Run **every** microtask, including microtasks added while draining, until the microtask queue is empty.
3. If it is time, let the browser render: run `requestAnimationFrame` callbacks, then style, layout and paint.
4. Go back to step 1.

The one sentence to remember: **after each task, the microtask queue is emptied completely before anything else happens.** That is why a resolved promise's callback always beats a `setTimeout(..., 0)` queued at the same moment.

## Watching it run

```javascript
console.log("A");
setTimeout(() => console.log("B"), 0);
Promise.resolve().then(() => console.log("C"));
console.log("D");
// A, D, C, B
```

Here is the loop handling that snippet, one step at a time.

```seq
title: Why the promise beats the timer
actors: Call stack, Web APIs, Task queue, Microtask queue
note: The whole script is the first task. It starts running on the call stack.
Call stack -> Call stack: log "A"
Call stack -> Web APIs: setTimeout(cb, 0)
note: The browser starts a 0 ms timer. The callback is not run now.
Call stack -> Microtask queue: Promise.resolve().then(cb)
note: The promise is already resolved, so its reaction is queued straight away.
Call stack -> Call stack: log "D"
Web APIs -> Task queue: timer done, queue B's callback
note: The script task ends and the stack is empty. Now every microtask runs first.
Microtask queue -> Call stack: run then-callback, log "C"
Task queue -> Call stack: next task, log "B"
note: Only after the microtask queue is empty does the loop pick the next task.
```

## Promises in one page

A promise is an object representing a value that will exist later. It is in one of three states: **pending**, **fulfilled** or **rejected**, and once settled it never changes.

```javascript
const p = new Promise((resolve, reject) => {
  console.log("executor runs now");  // synchronous!
  setTimeout(() => resolve(42), 100);
});

p.then(v => v * 2)                 // each then returns a new promise
 .then(v => console.log(v))        // 84
 .catch(err => console.error(err)) // catches a rejection from any step above
 .finally(() => console.log("done"));
```

Two facts trip people up:

- **The executor runs synchronously.** The function passed to `new Promise` runs immediately, during construction. Only the `.then` callbacks are asynchronous.
- **`.then` callbacks are always asynchronous**, even if the promise is already resolved. They are queued as microtasks, never run inline.

The four combinators come up often:

| Method | Resolves when | Rejects when |
|---|---|---|
| `Promise.all(ps)` | all fulfil (array of values, in input order) | the first one rejects |
| `Promise.allSettled(ps)` | all settle (array of `{status, value/reason}`) | never |
| `Promise.race(ps)` | the first to settle is a fulfilment | the first to settle is a rejection |
| `Promise.any(ps)` | the first one fulfils | all reject (`AggregateError`) |

## `async` and `await`

An `async` function always returns a promise. Inside it, `await x` pauses the function until `x` settles. The key detail for ordering puzzles: **everything after an `await` runs later, as a microtask**, even if the awaited value was already available.

```javascript
async function f() {
  console.log("1");
  await null;            // pauses, even though null is not a promise
  console.log("3");
}
f();
console.log("2");
// 1, 2, 3
```

The code before the first `await` runs synchronously, just like a promise executor. `f()` returns at the `await`, the caller carries on and logs 2, and the rest of `f` runs from the microtask queue.

Errors in `async` code are handled with ordinary `try`/`catch` around the `await`:

```javascript
async function loadUser(id) {
  try {
    const res = await fetch(`/api/users/${id}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (err) {
    console.error("could not load user", err);
    return null;
  }
}
```

> **Common mistake:** Awaiting in a loop when the calls do not depend on each other. `for (const id of ids) await load(id)` runs them one after another. `await Promise.all(ids.map(load))` runs them at the same time and is usually what you want.

## A method for ordering puzzles

Keep three lists on paper: **output**, **microtasks**, **tasks**. Then:

1. Run the script top to bottom. Synchronous logs go straight to output. Promise executors and the part of an `async` function before its first `await` are synchronous too.
2. Every `setTimeout`/`setInterval` callback goes to the end of tasks (ordered by delay, then by the order they were scheduled).
3. Every `.then` on an already-settled promise, and every `await` continuation, goes to the end of microtasks.
4. When the script ends, drain microtasks one by one. Anything they queue goes to the end of the same list and also runs now.
5. Take the first task, run it, then drain microtasks again. Repeat.

Try it on this one before reading the answer:

```javascript
async function a() {
  console.log("a1");
  await b();
  console.log("a2");
}
async function b() {
  console.log("b");
}

console.log("start");
setTimeout(() => console.log("timeout"), 0);
a();
new Promise(resolve => {
  console.log("executor");
  resolve();
}).then(() => console.log("then"));
console.log("end");
```

Walking through it:

- `start` is logged. The timeout callback goes to tasks.
- `a()` logs `a1`, calls `b()`, which logs `b` and returns an already-fulfilled promise. `await` queues the rest of `a` as a microtask: microtasks = [a2].
- The executor logs `executor` and resolves; `.then` queues: microtasks = [a2, then].
- `end` is logged.
- Drain microtasks: `a2`, `then`. Then the task: `timeout`.

Output: `start, a1, b, executor, end, a2, then, timeout`.

> **Tip:** Some tricky variants return a promise from inside a `.then` or an `async` function. Resolving with a promise or thenable costs extra microtask hops, so the ordering shifts by a step or two. In an interview, say that out loud; it shows you know the edge exists. In real code, never depend on exact microtask counts.

A puzzle with chained thens interleaving:

```javascript
Promise.resolve().then(() => console.log(1)).then(() => console.log(2));
Promise.resolve().then(() => console.log(3)).then(() => console.log(4));
// 1, 3, 2, 4
```

The second `.then` in each chain is queued only when the first one finishes, so the chains take turns.

## Things that block or starve the loop

Because there is one thread, a long synchronous loop freezes everything: no clicks, no timers, no painting. Microtasks are dangerous in a quieter way. Since the queue must be empty before rendering, a microtask that keeps queueing another microtask starves the page forever:

```javascript
function forever() { queueMicrotask(forever); } // page hangs, never repaints
```

The same function with `setTimeout` instead would not hang the page, because each call is a separate task and the browser can render in between.

Ways to keep the main thread free: split long work into chunks scheduled as separate tasks, move heavy computation to a **Web Worker**, and use `requestAnimationFrame` for visual updates so they line up with frames.

A note on `setTimeout(fn, 0)`: the delay is a *minimum*, not a promise. The callback still waits for the current task and all microtasks, and browsers clamp deeply nested timers to at least 4 ms.

### Node.js differences

Node.js runs the same model with a few extra queues. `process.nextTick` callbacks run before promise microtasks. `setImmediate` runs in a "check" phase after I/O. In the main module, whether `setTimeout(fn, 0)` or `setImmediate(fn)` fires first is not guaranteed; inside an I/O callback, `setImmediate` always comes first. If you are interviewing for a Node.js role, read the official event loop guide linked below.

## Writing promise utilities

These are frequently asked as small coding questions.

A `sleep` helper:

```javascript
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
```

Your own `Promise.all`:

```javascript
function promiseAll(items) {
  return new Promise((resolve, reject) => {
    const results = new Array(items.length);
    let remaining = items.length;
    if (remaining === 0) return resolve(results);
    items.forEach((item, i) => {
      Promise.resolve(item).then(value => {
        results[i] = value;          // keep input order, not finish order
        remaining -= 1;
        if (remaining === 0) resolve(results);
      }, reject);                    // first rejection wins
    });
  });
}
```

The details interviewers look for: wrap each item with `Promise.resolve` so plain values work, store results by index, handle the empty array, and reject on the first failure.

A retry with exponential backoff:

```javascript
async function retry(fn, attempts = 3, delay = 200) {
  for (let i = 0; i < attempts; i++) {
    try {
      return await fn();
    } catch (err) {
      if (i === attempts - 1) throw err;
      await sleep(delay * 2 ** i);   // 200, 400, 800 ...
    }
  }
}
```

A timeout wrapper uses `Promise.race`:

```javascript
function withTimeout(promise, ms) {
  const timer = new Promise((_, reject) =>
    setTimeout(() => reject(new Error("timed out")), ms));
  return Promise.race([promise, timer]);
}
```

For network requests, prefer `AbortController`, which actually cancels the request rather than only ignoring its result.

## Interview questions

**Q:** Explain the event loop.

JavaScript runs on one thread with a call stack. Asynchronous work is handed to the host (browser or Node.js), which queues callbacks when the work completes. The loop takes one task from the task queue, runs it to completion, then drains the entire microtask queue, gives the browser a chance to render, and repeats.

**Q:** What is the difference between a task and a microtask?

Tasks come from timers, events, network callbacks and the initial script; one runs per loop turn. Microtasks come from promise reactions, `await` continuations and `queueMicrotask`; all of them run after each task before rendering or the next task. That is why promise callbacks run before a `setTimeout(..., 0)` scheduled at the same time.

**Q:** Is the function passed to `new Promise` synchronous or asynchronous?

Synchronous. It runs immediately during construction. Only the reactions registered with `then`, `catch` and `finally` run later, as microtasks.

**Q:** What happens after an `await`?

The `async` function pauses and returns a pending promise to its caller. When the awaited value settles, the rest of the function is queued as a microtask, so it runs after the current synchronous code finishes, even if the value was already available.

**Q:** What is the difference between `Promise.all`, `allSettled`, `race` and `any`?

`all` fulfils with every value or rejects on the first failure. `allSettled` waits for everything and reports each outcome. `race` settles with whichever settles first, success or failure. `any` fulfils with the first success and rejects only if all fail.

**Q:** Can microtasks freeze the page?

Yes. The browser cannot render until the microtask queue is empty, so a microtask that keeps scheduling more microtasks blocks rendering and input forever. Long synchronous work has the same effect; split it into tasks or move it to a Web Worker.

**Q:** Implement `Promise.all`.

Return a new promise, track results by index and a counter of pending items, wrap each input with `Promise.resolve`, resolve when the counter hits zero, and reject on the first rejection. Handle the empty input by resolving immediately with an empty array.

## Further reading

- [MDN: Using promises](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Using_promises)
- [MDN: Using microtasks in JavaScript with queueMicrotask()](https://developer.mozilla.org/en-US/docs/Web/API/HTML_DOM_API/Microtask_guide)
- [Jake Archibald: Tasks, microtasks, queues and schedules](https://jakearchibald.com/2015/tasks-microtasks-queues-and-schedules/)
- [Node.js: The event loop, timers and process.nextTick()](https://nodejs.org/en/learn/asynchronous-work/event-loop-timers-and-nexttick)
