---
title: Frontend system design: autocomplete and infinite feeds
summary: A repeatable way to run a frontend system design round, worked through two classic prompts, an autocomplete (typeahead) and an infinite news feed, covering components, state, API, caching and performance.
level: advanced
minutes: 17
---
Senior frontend loops, and many product-company loops for SDE-2 and above, include a **frontend system design** round. You get a vague prompt ("design a typeahead", "design the Instagram feed") and 45 to 60 minutes. Unlike backend design, nobody wants database sharding here. They want to see how you structure a client application: components, state, the contract with the server, caching, performance and accessibility. After this article you will have a framework for the round and two complete worked answers to practise from.

## A framework for the round

Interviewers mostly judge whether you drive the conversation in a sensible order. One common structure has five steps. (Some prep sites call a version of this RADIO: requirements, architecture, data model, interface, optimisations.)

| Step | Time | What you produce |
|---|---|---|
| 1. Requirements | 5 to 8 min | Functional scope, non-functional goals, what is out of scope |
| 2. Architecture | 8 to 10 min | Components and how they talk to each other and to the server |
| 3. Data model | 5 min | Client state: what is stored, where, in what shape |
| 4. API | 5 to 8 min | Endpoints, parameters, response shape, pagination |
| 5. Deep dives | the rest | Performance, caching, network edge cases, accessibility, i18n |

**Requirements** deserve real time. Ask: which devices? How many items or results? Is it real-time? Offline? Who are the users? Write down two or three non-functional goals in measurable terms, for example "results appear within 300 ms of the user pausing" or "the feed scrolls at 60 fps on a mid-range Android phone". Every later decision should trace back to these.

> **Tip:** Say what you are leaving out. "I will assume the server already ranks suggestions, and I will not cover the admin tools" shows judgement and saves time.

## Worked example 1: autocomplete (typeahead)

**Prompt:** Design a search box that shows suggestions as the user types, like the one on a shopping site.

### Requirements

Functional:
- Show up to 10 suggestions as the user types.
- Navigate suggestions with the mouse and with arrow keys; Enter selects; Escape closes.
- Highlight the matching part of each suggestion.
- Selecting a suggestion navigates to results or fills the input.

Non-functional:
- Feels instant: suggestions within a few hundred milliseconds of a pause.
- Does not flood the server with a request per keystroke.
- Works on slow mobile networks and never shows results for an old query.
- Fully accessible with keyboard and screen readers.
- Reusable: the same component on different pages with different data sources.

### Architecture

```flow
title: Typeahead components
Input -> Controller: typed text
Controller -> Cache: lookup query
Controller -> API client: fetch on a miss
API client -> Controller: results
Controller -> Cache: store results
Controller -> Results list: suggestions, active index
Results list -> Controller: user picks an item
note: The controller owns state and timing. Input and list stay simple and reusable.
```

- **Input**: a controlled text field. Emits changes and key presses.
- **Results list**: renders suggestions, the highlighted index and the "no results" or error states.
- **Controller** (a hook or small store): owns the query, the results, loading and error states and the active index. Applies debouncing, checks the cache, calls the API and discards stale responses.
- **Cache**: query string to results.
- **API client**: wraps `fetch`, supports cancellation.

Making the data source a prop (`fetchSuggestions(query, signal)`) keeps the component reusable for products, users or cities.

### Data model

```typescript
type Suggestion = { id: string; label: string; type: "product" | "category"; url: string };

type TypeaheadState = {
  query: string;
  results: Suggestion[];
  status: "idle" | "loading" | "success" | "error";
  activeIndex: number;      // -1 when nothing is highlighted
  open: boolean;
};

// cache: Map<string, { results: Suggestion[]; storedAt: number }>
```

### API

```http
GET /api/suggestions?q=iph&limit=10

200 OK
{ "query": "iph", "results": [ { "id": "p1", "label": "iPhone 16", "type": "product", "url": "/p/p1" } ] }
```

Echoing `query` in the response lets the client confirm which request a response belongs to. The server does the ranking; the client should never download the whole catalogue.

### The request flow

```seq
title: Typing "ipho" with debounce, cache and cancellation
actors: User, Input, Controller, Cache, Server
User -> Input: types i, p, h quickly
Input -> Controller: "iph"
note: Each keystroke restarts a 250 ms debounce timer, so only "iph" goes further.
Controller -> Cache: get "iph"
Cache --> Controller: miss
Controller -> Server: GET ?q=iph
User -> Input: types o
Input -> Controller: "ipho"
Controller -> Controller: abort the "iph" request
Controller -> Server: GET ?q=ipho
Server --> Controller: results for "ipho"
Controller -> Cache: store "ipho"
note: The aborted response can never overwrite the newer one.
```

### Deep dives

**Debounce.** Wait around 200 to 300 ms after the last keystroke before requesting. Optionally require a minimum of 2 or 3 characters. This cuts requests dramatically for fast typists.

**Race conditions.** Responses can arrive out of order. Cancel the previous request with `AbortController` when a new one starts, and as a safety net ignore any response whose `query` does not match the current one.

**Caching.** Keep an in-memory map from query to results, so backspacing from "iphone" to "iph" is instant. Bound its size with a simple LRU (evict the least recently used entry when full) and give entries a time to live, since suggestions change. For popular prefixes the server can also send `Cache-Control` headers so a CDN serves them. Some designs prefetch suggestions for the empty state (recent and trending searches).

**Performance.** Render at most about 10 items, so no virtualisation is needed. Highlighting should use text nodes, not `innerHTML`, which also prevents XSS from suggestion text.

**Accessibility.** Follow the ARIA combobox pattern: the input has `role="combobox"`, `aria-expanded`, `aria-controls` pointing to the list and `aria-activedescendant` pointing to the highlighted option. The list has `role="listbox"` and each item `role="option"` with `aria-selected`. Focus stays in the input while the arrow keys move the highlight. Announce result counts in a polite live region.

**Failure and edge cases.** Show a quiet inline error with retry, not a modal. Handle empty results. Trim and normalise the query (case, extra spaces) before using it as a cache key. On mobile, make sure the list is not hidden under the on-screen keyboard.

## Worked example 2: an infinite news feed

**Prompt:** Design the home feed of a social app: posts with text, images, likes and comments, loading more as the user scrolls.

### Requirements

Functional: show posts in order; load more on scroll; like a post; open comments; see new posts appear (a "new posts" pill at the top, not a sudden jump).

Non-functional: smooth scrolling for thousands of posts, fast first load, works on poor networks, accessible, and does not drain mobile data.

### Architecture

- **Feed page**: owns the list, triggers pagination.
- **Post card**: author, text, media, action bar. Memoised so one post's like does not re-render the whole feed.
- **Virtualised list**: renders only the posts near the viewport.
- **Store**: normalised posts and users, plus the ordered list of post ids and the pagination cursor.
- **Data layer**: fetching, caching, retries and optimistic updates (a library like TanStack Query, or your own).

### Data model

Store entities **normalised**, by id, rather than nested copies:

```typescript
type FeedState = {
  postIds: string[];                        // order of the feed
  posts: Record<string, Post>;              // by id
  users: Record<string, User>;              // by id, shared across posts
  nextCursor: string | null;                // null when there is no more
  status: "idle" | "loading" | "error";
};
```

When a user changes their avatar, you update one record and every post by them shows it. When a post is liked, you update one record.

### API: cursor pagination

```http
GET /api/feed?cursor=eyJpZCI6IjEyMyJ9&limit=20

200 OK
{ "posts": [ ... ], "nextCursor": "eyJpZCI6IjEwMyJ9" }
```

Prefer **cursor** pagination over **offset** (`?page=3`). In a live feed, new posts arrive at the top; with offsets the pages shift and the user sees duplicates or misses posts. A cursor says "give me items after this one", which stays correct as the list grows.

### Deep dives

**Triggering the next page.** Put a sentinel element near the end of the list and watch it with `IntersectionObserver`, with a `rootMargin` so loading starts before the user hits the bottom. Guard against firing twice while a request is in flight.

```javascript
const observer = new IntersectionObserver(entries => {
  if (entries[0].isIntersecting && status !== "loading" && nextCursor) loadMore();
}, { rootMargin: "800px" });
observer.observe(sentinel);
```

**Virtualisation.** After a few hundred posts, the DOM itself becomes the bottleneck: memory grows and every layout gets slower. Virtualisation (windowing) renders only the items in and near the viewport, with spacer elements standing in for the rest. Feed items have variable heights, so the list must measure items as they render and keep scroll position stable when heights change.

**Images.** Request sizes suited to the device with `srcset`, use modern formats, lazy-load images below the fold, and reserve space with known width and height (the API should return them) so the feed does not jump.

**Optimistic updates.** When the user taps like, update the count immediately, send the request, and roll back with a small message if it fails. Users expect likes to feel instant.

**New posts.** Poll every so often or keep a WebSocket or server-sent events connection. Do not insert new posts above what the user is reading; collect them and show a "New posts" button that scrolls to the top and merges them.

**Caching and returning.** Keep the feed state in memory when the user opens a post and comes back, and restore the scroll position. A stale-while-revalidate approach shows the cached feed instantly and refreshes in the background.

**Accessibility.** Each post is an `<article>` with a heading. Make sure keyboard users can reach the "load more" behaviour, offer a visible "Load more" button as a fallback, and do not trap focus. Manage focus when content is inserted.

**Metrics to mention.** LCP for the first posts, INP for likes and opening comments, scroll smoothness, and the error rate of feed requests.

## Habits that score well

- Draw the component tree and the data flow before talking about libraries.
- State trade-offs explicitly: "cursor pagination is more robust here, at the cost of not being able to jump to page 50".
- Cover the unhappy paths: slow network, errors, empty states, offline.
- Mention accessibility and security (XSS from user content) without being prompted.
- Tie each optimisation back to a requirement or a metric.

## Interview questions

**Q:** How do you stop an autocomplete from sending a request on every keystroke?

Debounce the input so a request only goes out after the user pauses for 200 to 300 ms, optionally with a minimum query length. Combine it with a client cache so repeated queries never hit the network.

**Q:** How do you handle responses arriving out of order?

Cancel the previous request with `AbortController` when starting a new one, and ignore any response that does not match the current query. Either alone usually works; together they are robust.

**Q:** Why cursor pagination for a feed instead of page numbers?

Feeds change while the user scrolls. Offset pages shift when new items are inserted, causing duplicates or gaps. A cursor anchors the next page to the last item seen, so it stays correct.

**Q:** What is list virtualisation and when do you need it?

Rendering only the items visible in and near the viewport, with spacers standing in for the rest. You need it when a list can grow to hundreds or thousands of items, because the DOM size then hurts memory, layout and scrolling performance.

**Q:** Why normalise client state?

Each entity is stored once by id, so an update (a new avatar, a like) happens in one place and every view that references it stays consistent. It also avoids deep nested copies and makes lookups cheap.

**Q:** How would you make the typeahead accessible?

Use the ARIA combobox pattern: `role="combobox"` with `aria-expanded`, `aria-controls` and `aria-activedescendant` on the input, a `listbox` of `option` elements, arrow-key navigation with focus kept in the input, Enter to select, Escape to close, and a live region announcing the number of results.

**Q:** What is an optimistic update and what are its risks?

Updating the UI as if the request succeeded before the server replies, then reconciling with the real response. It makes actions feel instant, but you must handle failure by rolling back and telling the user, and handle conflicts if the server's state differs.

## Further reading

- [MDN: Intersection Observer API](https://developer.mozilla.org/en-US/docs/Web/API/Intersection_Observer_API)
- [WAI-ARIA Authoring Practices: Combobox pattern](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/)
- [MDN: AbortController](https://developer.mozilla.org/en-US/docs/Web/API/AbortController)
- [web.dev: Virtualize large lists with react-window](https://web.dev/articles/virtualize-long-lists-react-window)
