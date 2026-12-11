---
title: React fundamentals and hooks
summary: What a render really is, how state and props flow, why keys matter, the useEffect mistakes that cause most bugs, when memoisation helps, and how to write the custom hooks interviewers ask for.
level: intermediate
minutes: 16
---
React interviews follow a pattern. First you are asked what happens when state changes. Then you are shown a component with a subtle bug: a stale value, an infinite effect loop, a list that scrambles its inputs. Then you are asked to write a small custom hook. This article prepares you for all three. You will learn the render cycle, state and props, keys, effects and their pitfalls, memoisation, context, forms, and how to build `useDebounce`, `usePrevious` and `useFetch`.

## Components and rendering

A React component is a function that takes **props** and returns a description of the UI (JSX). React calls this function to find out what should be on screen. That call is a **render**.

```javascript
function Greeting({ name }) {
  return <h1>Hello, {name}</h1>;
}
```

Rendering does not mean touching the DOM. The process has two phases:

1. **Render phase**: React calls your components and builds a new tree of elements. It compares the new tree with the previous one (this comparison is called **reconciliation**) to work out what changed. This phase must be pure: no side effects.
2. **Commit phase**: React applies the minimum set of DOM changes. After the browser paints, it runs your effects.

```seq
title: What happens after setState
actors: Event handler, React, Component, DOM, Effects
Event handler -> React: setCount(c => c + 1)
note: The update is queued, not applied immediately. Several updates in one event are batched together.
React -> Component: call Counter() again
Component --> React: new JSX tree
React -> React: diff new tree against old tree
React -> DOM: commit only the changed text node
DOM -> DOM: browser paints
React -> Effects: run effects whose dependencies changed
note: Cleanup from the previous run of each effect happens first.
```

A component re-renders when **its state changes**, when **its parent re-renders** (by default, even if the props are the same), or when a **context it reads changes**. Remember the middle one: a parent re-render re-renders every child unless you opt out with `memo`.

## State

`useState` gives a component memory that survives between renders.

```javascript
function Counter() {
  const [count, setCount] = useState(0);
  return <button onClick={() => setCount(count + 1)}>{count}</button>;
}
```

Three rules explain almost every state bug.

**State is a snapshot.** Within one render, `count` is a constant. Calling `setCount` does not change it; it asks React for a new render where `count` will be different.

```javascript
function handleClick() {
  setCount(count + 1);
  setCount(count + 1);
  setCount(count + 1);
  console.log(count); // still the old value
}
// count goes up by 1, not 3: all three calls used the same snapshot
```

Use the **updater function** when the next value depends on the previous one. React queues the updaters and runs them in order:

```javascript
setCount(c => c + 1);
setCount(c => c + 1);
setCount(c => c + 1); // now it goes up by 3
```

**Updates are batched.** Since React 18, multiple state updates in the same event, timeout or promise callback produce one re-render, not one per call.

**Never mutate state.** React decides whether something changed by comparing references with `Object.is`. If you push into the existing array and set the same array, React sees no change and may skip the render.

```javascript
// Wrong: same array reference
items.push(newItem);
setItems(items);

// Right: a new array
setItems(prev => [...prev, newItem]);
setUser(prev => ({ ...prev, name: "Meera" }));
```

## Props and data flow

Props flow down from parent to child and are read-only. When a child needs to change something, the parent passes a callback. When two siblings need the same data, you **lift the state up** to their closest common parent. This one-way flow is what makes React apps predictable: to find where a value comes from, you look up the tree.

Do not copy props into state unless you really mean "initial value". `const [name, setName] = useState(props.name)` only uses `props.name` on the first render, so later changes are ignored. Most of the time you should compute from props directly during render.

## Keys

When rendering a list, React uses each item's `key` to match items between renders.

```javascript
{todos.map(todo => <TodoRow key={todo.id} todo={todo} />)}
```

With a stable id, React knows that row 42 moved from position 3 to position 1 and keeps its state and DOM node. With the array index as the key, inserting an item at the top shifts every index, so React thinks every row changed identity. The visible bug: a row's text input keeps the typed text while the label next to it changes, because the input's state stayed with the index.

Use index keys only for static lists that never reorder, insert or delete. Never use `Math.random()`: a new key every render means React throws away and recreates every item.

A useful trick: changing a component's `key` on purpose resets it completely. `<ProfileForm key={userId} />` gives a fresh form for each user.

## useEffect and its pitfalls

`useEffect` synchronises your component with something outside React: a network request, a subscription, a timer, a manual DOM change.

```javascript
useEffect(() => {
  const id = setInterval(() => setSeconds(s => s + 1), 1000);
  return () => clearInterval(id); // cleanup
}, []); // dependencies
```

The dependency array controls when it re-runs: no array means after every render, `[]` means after the first render only, `[a, b]` means whenever `a` or `b` changes. The cleanup runs before the effect runs again and when the component unmounts.

The mistakes interviewers look for:

**1. Missing dependencies give stale values.** The effect closes over the values from the render where it was created. If you use `query` inside but leave it out of the array, the effect keeps seeing the old `query` forever. The `react-hooks/exhaustive-deps` lint rule catches this; do not silence it.

**2. Objects and functions in dependencies cause endless re-runs.** An object or function created during render is a new reference every render, so an effect depending on it runs every time. If that effect sets state, you get an infinite loop. Move the object inside the effect, or memoise it.

**3. Race conditions when fetching.** If the user types "re" then "react", two requests are in flight and the slower one may land last and overwrite the right result. Ignore stale responses in the cleanup:

```javascript
useEffect(() => {
  let ignore = false;
  fetch(`/api/search?q=${encodeURIComponent(query)}`)
    .then(res => res.json())
    .then(data => { if (!ignore) setResults(data); });
  return () => { ignore = true; };
}, [query]);
```

An `AbortController` in the cleanup is even better because it cancels the request itself.

**4. Effects for derived data.** If a value can be computed from props or state, compute it during render. `useEffect(() => setFullName(first + " " + last), [first, last])` causes an extra render and a moment of wrong output. Just write `const fullName = first + " " + last`.

> **Tip:** In development, React's Strict Mode mounts each component, unmounts it and mounts it again, so every effect runs, cleans up and runs once more. This is deliberate: it exposes effects with missing cleanup. It does not happen in production builds.

## Memoisation: memo, useMemo, useCallback

- `memo(Component)` skips re-rendering a component when its props are shallowly equal to last time.
- `useMemo(() => compute(a), [a])` caches a computed value between renders.
- `useCallback(fn, [deps])` caches a function reference, which is the same as `useMemo(() => fn, [deps])`.

They work together. `memo` on a child is useless if the parent passes a new function or object every render, because the props are never equal:

```javascript
const Row = memo(function Row({ item, onSelect }) { /* ... */ });

function List({ items }) {
  const [selected, setSelected] = useState(null);
  const handleSelect = useCallback(id => setSelected(id), []);
  return items.map(item =>
    <Row key={item.id} item={item} onSelect={handleSelect} />);
}
```

Memoisation has a cost: extra memory and a dependency comparison every render. Reach for it when you have measured a slow render, when a child is expensive, or when a value is used as an effect dependency. As of 2026, the React Compiler can add much of this memoisation automatically at build time, but you are still expected to explain how it works by hand.

## Context

Context passes a value deep into the tree without threading props through every level, for things like the theme, the signed-in user or the locale.

```javascript
const ThemeContext = createContext("light");

function App() {
  const [theme, setTheme] = useState("dark");
  const value = useMemo(() => ({ theme, setTheme }), [theme]);
  return (
    <ThemeContext.Provider value={value}>
      <Page />
    </ThemeContext.Provider>
  );
}

function Button() {
  const { theme } = useContext(ThemeContext);
  return <button className={theme}>OK</button>;
}
```

Every component that reads a context re-renders when its value changes. That is why the value above is memoised (otherwise a new object every render would re-render every consumer), and why large apps split contexts by concern or use a state library for frequently changing data. Context is a delivery mechanism, not a state manager.

## Controlled and uncontrolled forms

A **controlled** input takes its value from React state and reports changes through `onChange`. React is the single source of truth, which makes validation, formatting and conditional fields easy.

```javascript
function SignupForm() {
  const [email, setEmail] = useState("");
  const valid = email.includes("@");
  return (
    <form onSubmit={e => { e.preventDefault(); submit(email); }}>
      <input value={email} onChange={e => setEmail(e.target.value)} />
      <button disabled={!valid}>Sign up</button>
    </form>
  );
}
```

An **uncontrolled** input keeps its own value in the DOM; you read it with a `ref` or from the form data on submit. It means fewer re-renders and less code for simple forms. Libraries such as React Hook Form use uncontrolled inputs for performance.

## Writing custom hooks

A custom hook is a function whose name starts with `use` and that calls other hooks. It shares *logic*, not state: each component calling it gets its own state. Hooks must be called at the top level of a component or hook, never inside conditions or loops, because React identifies each hook by its call order.

`useDebounce`, for search boxes:

```javascript
function useDebounce(value, delay) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id); // a new value cancels the old timer
  }, [value, delay]);
  return debounced;
}
```

`usePrevious`, which uses a ref because refs change without causing renders:

```javascript
function usePrevious(value) {
  const ref = useRef();
  useEffect(() => { ref.current = value; }, [value]);
  return ref.current; // the value from the previous render
}
```

`useFetch`, combining the race-condition fix with loading and error state:

```javascript
function useFetch(url) {
  const [state, setState] = useState({ data: null, error: null, loading: true });
  useEffect(() => {
    const controller = new AbortController();
    setState({ data: null, error: null, loading: true });
    fetch(url, { signal: controller.signal })
      .then(res => { if (!res.ok) throw new Error(res.status); return res.json(); })
      .then(data => setState({ data, error: null, loading: false }))
      .catch(error => {
        if (error.name !== "AbortError") setState({ data: null, error, loading: false });
      });
    return () => controller.abort();
  }, [url]);
  return state;
}
```

In production you would usually reach for a data library such as TanStack Query, which adds caching, deduplication and retries, but writing this by hand shows you understand the pieces.

## Interview questions

**Q:** What happens when you call `setState`?

React queues the update and schedules a re-render. It calls the component again with the new state, diffs the new element tree against the old one, commits only the necessary DOM changes, and then runs effects whose dependencies changed. Updates in the same event are batched into one render.

**Q:** Why should you not use the array index as a key?

Keys tell React which item is which between renders. When items are inserted, removed or reordered, indexes shift, so React attaches state and DOM nodes to the wrong items, causing bugs like inputs keeping the wrong text. Use a stable unique id from the data.

**Q:** Why does calling `setCount(count + 1)` three times only add one?

`count` is a snapshot fixed for that render, so each call computes the same next value. Use the updater form, `setCount(c => c + 1)`, which receives the latest queued value each time.

**Q:** What is a stale closure in a hook?

A function or effect captures the props and state of the render that created it. If an effect leaves a value out of its dependency array, it keeps using the old value after updates. Include all dependencies, or use an updater function or ref when you need the latest value without re-running.

**Q:** When would you use `useMemo` and `useCallback`?

When an expensive calculation should not run every render, when a memoised child needs stable props, or when a value or function is an effect dependency and must keep the same reference. Not by default, since memoisation has its own cost.

**Q:** Controlled vs uncontrolled components?

Controlled inputs store their value in React state and update it through `onChange`, giving full control over validation and formatting. Uncontrolled inputs keep the value in the DOM and you read it via a ref or on submit, which is simpler and causes fewer renders.

**Q:** Why does every consumer re-render when a context value changes, and how do you limit it?

Consumers subscribe to the provider's value and re-render whenever it changes by reference. Memoise the value object, split unrelated data into separate contexts, and keep fast-changing state out of widely used contexts.

**Q:** Implement `useDebounce`.

Keep a debounced copy in state. In an effect that depends on the value and delay, start a timer that copies the value after the delay, and clear the timer in the cleanup so each new value cancels the previous timer.

## Further reading

- [React docs: State as a snapshot](https://react.dev/learn/state-as-a-snapshot)
- [React docs: You might not need an effect](https://react.dev/learn/you-might-not-need-an-effect)
- [React docs: Preserving and resetting state](https://react.dev/learn/preserving-and-resetting-state)
- [React docs: Reusing logic with custom hooks](https://react.dev/learn/reusing-logic-with-custom-hooks)
