---
title: CSS layout: box model, specificity, flexbox and grid
summary: How the browser sizes boxes, decides which rule wins, and lays elements out with flexbox, grid and positioning, plus the responsive-design habits interviewers expect.
level: beginner
minutes: 14
---
CSS questions in interviews are rarely about memorising properties. They test whether you can reason about why a box is the size it is, why your rule is being ignored, and which layout tool fits a design. After this article you will be able to explain the box model, calculate specificity, choose between flexbox and grid, use each positioning mode correctly, and describe how you would make a page responsive.

> **Note:** CSS and HTML snippets below are shown as plain text blocks.

## The box model

Every element is a rectangular box made of four layers, from the inside out:

1. **Content**: the text or image.
2. **Padding**: space between the content and the border, filled with the background.
3. **Border**: the visible edge.
4. **Margin**: transparent space outside the border, pushing other boxes away.

The trap is what `width` means. By default (`box-sizing: content-box`), `width` sets only the content, and padding and border are added on top:

```text
.card {
  width: 300px;
  padding: 20px;
  border: 2px solid #ccc;
}
/* content-box: rendered width = 300 + 20*2 + 2*2 = 344px */
/* border-box:  rendered width = 300px, content shrinks to 256px */
```

Most projects set `box-sizing: border-box` on everything, so `width` means the visible width including padding and border. It makes layouts far easier to reason about:

```text
*, *::before, *::after { box-sizing: border-box; }
```

### Margin collapsing

Vertical margins between block elements in normal flow **collapse**: two adjacent margins of 20px and 30px produce a gap of 30px, not 50px. A child's top margin can also collapse through its parent if the parent has no border, padding or other content in between. Margins do not collapse inside flex or grid containers, which is one reason modern layouts surprise people less.

## Display: block, inline and inline-block

- **block** (`div`, `p`, `h1`): starts on a new line, fills the available width, respects width, height and all margins.
- **inline** (`span`, `a`, `strong`): flows within text, ignores `width` and `height`, and vertical margins do not push other lines away.
- **inline-block**: flows like text but accepts width, height and vertical margins, useful for buttons in a line.
- **none**: removed from layout entirely (unlike `visibility: hidden`, which keeps the space).

`display: flex` and `display: grid` make the element a block-level container whose *children* are laid out by the flex or grid rules.

## Specificity: which rule wins

When several rules set the same property on an element, the browser picks one. The decision runs in this order, stopping at the first step that produces a winner:

```flow
title: How the browser picks one declaration
Matching declarations -> Importance: important beats normal
Importance -> Cascade layers: later or unlayered layer wins
Cascade layers -> Specificity: higher selector weight wins
Specificity -> Source order: last one written wins
Source order -> Winning value
note: Inline style attributes beat any selector, unless a selector rule uses !important.
```

Specificity is a three-part score, written as (ids, classes, elements):

| Selector part | Adds to |
|---|---|
| `#id` | ids column |
| `.class`, `[attr]`, `:hover` and other pseudo-classes | classes column |
| `div`, `p`, `::before` and other pseudo-elements | elements column |
| `*`, combinators (`>`, `+`, `~`, space) | nothing |

Compare column by column from the left; the first larger column wins. No number of classes ever beats one id.

```text
#nav a          -> (1, 0, 1)
.menu .item a   -> (0, 2, 1)
ul li a:hover   -> (0, 1, 3)
```

`#nav a` wins against both, even though `.menu .item a` has more parts. Two newer pseudo-classes matter here: `:where()` always adds zero specificity, which makes it ideal for easy-to-override library defaults, and `:is()` takes the specificity of its most specific argument.

> **Common mistake:** Fixing a specificity fight with `!important`. It works once, then the next person needs another `!important` to override you. Lower the specificity of the original rule instead, or use cascade layers (`@layer`) to order whole groups of styles.

## Flexbox: one dimension

Flexbox lays children out along a single line, a row or a column. Learn the two axes and everything else follows:

- The **main axis** runs in the `flex-direction` (row: left to right; column: top to bottom).
- The **cross axis** is perpendicular to it.

`justify-content` aligns items along the main axis; `align-items` aligns them along the cross axis. Swap the direction and the meaning of the two swaps with it.

```text
.toolbar {
  display: flex;
  justify-content: space-between; /* main axis */
  align-items: center;            /* cross axis */
  gap: 12px;
}
```

Each child's size comes from `flex: grow shrink basis`:

| Shorthand | Means | Behaviour |
|---|---|---|
| `flex: 1` | `1 1 0%` | Share free space equally, ignoring content size |
| `flex: auto` | `1 1 auto` | Start from content size, then share extra space |
| `flex: none` | `0 0 auto` | Never grow or shrink |

A classic layout: a sidebar of fixed width and a main area that takes the rest.

```text
.layout { display: flex; }
.sidebar { flex: 0 0 240px; }
.main { flex: 1; min-width: 0; }
```

That `min-width: 0` is worth explaining in an interview. Flex items default to `min-width: auto`, which stops them shrinking below their content's width. A long URL or a wide table in `.main` would otherwise overflow the page.

Centering anything, the question everyone gets asked:

```text
.parent {
  display: flex;
  justify-content: center;
  align-items: center;
}
/* or with grid: display: grid; place-items: center; */
```

## Grid: two dimensions

Grid lays out rows and columns at the same time. Use it when you care about alignment in both directions, such as page layouts, galleries and dashboards.

```text
.gallery {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 16px;
}
```

That one rule creates a responsive gallery with no media queries: as many columns as fit, each at least 200px wide, sharing leftover space equally. The `fr` unit means "a fraction of the free space".

Named areas make page layouts readable:

```text
.page {
  display: grid;
  grid-template-columns: 220px 1fr;
  grid-template-rows: auto 1fr auto;
  grid-template-areas:
    "header header"
    "nav    main"
    "footer footer";
  min-height: 100vh;
}
.page header { grid-area: header; }
.page nav    { grid-area: nav; }
.page main   { grid-area: main; }
.page footer { grid-area: footer; }
```

**Flexbox or grid?** A good rule of thumb: flexbox is content-out (items decide their size and wrap naturally, good for toolbars, nav links and button groups); grid is layout-in (you define the tracks and place items into them, good for page structure and card grids). Real pages use both, often grid for the skeleton and flexbox inside each component.

## Positioning

| Value | Positioned relative to | In normal flow? |
|---|---|---|
| `static` (default) | not positioned; `top`/`left` ignored | yes |
| `relative` | its own normal position | yes, its original space is kept |
| `absolute` | the nearest positioned ancestor (any value except `static`) | no |
| `fixed` | the viewport | no |
| `sticky` | acts relative until a scroll threshold, then sticks within its scroll container | yes |

The common pattern is a `relative` parent with an `absolute` child, for badges, tooltips and close buttons:

```text
.card { position: relative; }
.card .badge { position: absolute; top: 8px; right: 8px; }
```

Two gotchas interviewers like:

- A `fixed` element is positioned relative to an ancestor instead of the viewport if that ancestor has a `transform`, `filter` or `perspective`. This breaks modals placed inside animated containers.
- `sticky` does nothing if no threshold (`top`, for example) is set, or if an ancestor has `overflow: hidden` that becomes the scroll container.

### z-index and stacking contexts

`z-index` only works on positioned elements (and flex or grid children). It is compared only within the same **stacking context**. Properties such as `opacity` below 1, `transform`, and `position` with a `z-index` create a new context. A child with `z-index: 9999` cannot escape a parent context that sits below a sibling, which explains most "z-index is not working" bugs.

## Responsive design

A responsive page adapts to the screen instead of having one fixed width. The habits interviewers look for:

1. **The viewport meta tag**, without which mobile browsers render a desktop-width page and zoom out:

```text
<meta name="viewport" content="width=device-width, initial-scale=1">
```

2. **Mobile-first media queries**: write the base styles for small screens, then add `min-width` queries for larger ones. Base styles stay simple, and small devices download and apply less.

```text
.grid { display: grid; grid-template-columns: 1fr; }
@media (min-width: 768px) {
  .grid { grid-template-columns: repeat(3, 1fr); }
}
```

3. **Relative units**: `rem` (relative to the root font size, respects user settings), `em` (relative to the element's font size), `%`, `vw`/`vh`. Use `rem` for font sizes and spacing so the page scales when a user increases their default text size.

4. **Fluid values** with `clamp(min, preferred, max)`, for example `font-size: clamp(1rem, 2.5vw, 1.5rem)`.

5. **Flexible media**: `img { max-width: 100%; height: auto; }` stops images overflowing small screens.

6. **Container queries**: `@container (min-width: 400px)` styles a component by the width of its container instead of the viewport, so the same card can adapt in a sidebar or in the main column. As of 2026 they work in all major browsers.

## Interview questions

**Q:** Explain the CSS box model and `box-sizing`.

Each box has content, padding, border and margin. With `content-box`, the default, `width` covers only the content and padding plus border are added on top. With `border-box`, `width` includes padding and border, so the visible size matches what you set, which is why most resets apply it globally.

**Q:** How is specificity calculated?

As a (ids, classes, elements) score: ids count in the first column; classes, attributes and pseudo-classes in the second; elements and pseudo-elements in the third. Compare left to right. Inline styles beat selectors, `!important` beats normal declarations, and equal specificity falls back to source order.

**Q:** When would you use flexbox and when grid?

Flexbox for one-dimensional arrangements where content size drives the layout, like toolbars and nav bars. Grid for two-dimensional layouts where you define rows and columns, like page skeletons and card galleries. They combine well.

**Q:** What is the difference between `relative`, `absolute`, `fixed` and `sticky`?

`relative` offsets an element from its normal position while keeping its space. `absolute` removes it from flow and positions it against the nearest positioned ancestor. `fixed` positions it against the viewport. `sticky` behaves like `relative` until the scroll reaches a threshold, then sticks within its scroll container.

**Q:** How do you center a div horizontally and vertically?

Make the parent a flex container with `justify-content: center` and `align-items: center`, or a grid container with `place-items: center`. For a known-size absolutely positioned element, `inset: 0; margin: auto` also works.

**Q:** Why might `z-index: 9999` not bring an element to the front?

The element might not be positioned, or it may sit inside a stacking context created by an ancestor (with `transform`, `opacity` below 1, or a positioned `z-index`). z-index values only compete inside the same stacking context, so the ancestor's position decides.

**Q:** What does mobile-first mean?

Writing base styles for the smallest screens and layering enhancements with `min-width` media queries for wider screens. It keeps the default simple and makes it natural to add complexity only where there is room.

## Further reading

- [MDN: The box model](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Styling_basics/Box_model)
- [MDN: Specificity](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Cascade/Specificity)
- [CSS-Tricks: A Complete Guide to Flexbox](https://css-tricks.com/snippets/css/a-guide-to-flexbox/)
- [CSS-Tricks: A Complete Guide to CSS Grid](https://css-tricks.com/snippets/css/complete-guide-grid/)
- [web.dev: Learn CSS](https://web.dev/learn/css)
