# Handoff: refactoring the TS GIS library

Written for the next agent that works on this repo. Read it fully before
touching code. Everything here was verified against the working tree on
2026-11-29 (HEAD `3a02153`, tree clean) unless it says "not verified".

## 1. What this project is

We are **refactoring a legacy GIS web library into a new codebase**. The legacy
code is in `src/_oldLib/src/{lib,app}` (note the extra `src/`). It is **reference
only**: it is git-ignored (`_oldLib` is in `.gitignore`), it does not compile
(~381 `tsc` errors there are expected), and nothing new may import from it.

The new code lives in `src/ui`, `src/widgets`, `src/components`, `src/utils`.
It is plain TypeScript web components (no framework) on top of OpenLayers.

Stack: pnpm, Vite 8, Vitest 5 (jsdom), TypeScript 7, OpenLayers 10, Turf.

## 2. How to work with this user (read this first)

- **The user writes Spanish. Reply in Spanish.** Code, comments, docs in the
  repo and commit messages are in **English**.
- **Ask before running the tests.** They take too long. Never run
  `vitest` on your own initiative, not even a single file or "just to check":
  ask first and say which files you want to run and why. Prefer reasoning and
  the typecheck. (User's request, 2026-11-29.)
- **Never commit** unless the user explicitly asks, and only for that request.
  The user commits their own work. Do not stage, push or amend on your own.
- **Do not implement what was not asked.** If you see something worth doing,
  say so and wait. If the user asks a question, answer it without changing
  files.
- If you must refer to a person and their pronouns were not stated, use
  they/them. Never infer from a name.
- The user's own words matter: when they give a rule, it holds for the rest of
  the work unless they revoke it. Do not re-propose things the user had you
  revert. The one exception was `WebComponent.configure()` (bulk property
  assignment): it was built and reverted on 2026-11-29, and the user then asked
  for it to be **tried again as part of this refactor**. It was built again on
  2026-11-30 and is in the code (section 8, task 5): keep it, unless the user
  says otherwise.

### Design rules the user has set

1. **Inner widgets never know their container.** No `this.closest(Panel)`, no
   listening to the container's events from inside a widget. The *composer*
   (app code, `ToolbarBuilder`) wires the container's events to the widget's
   public methods.
2. **Composition over inheritance.** Extend only when the child really is a
   kind of the parent (`LocationSearch extends Typeahead`, `HomeButton extends
   Button`).
3. **`src/ui` never imports from `src/widgets`.** UI components are generic;
   widgets know the map or a domain.
4. **Texts are properties with defaults** (so i18n can be added later). Do not
   add an i18n dependency to the lib, and do not remove built-in defaults like
   the Panel's "Close".
5. **Examples are explicit**: each example section shows the API in plain code
   (`new Button()`, set `text`, append). No generic builders or config tables.
6. Events are only emitted for **real changes** and, for user-driven controls,
   only for **user** actions (not for programmatic changes).
7. Keep the existing comment style: long, plain-English doc comments that say
   what the thing *does* and why, with a small usage example when it helps.

## 3. Commands

Run from the repo root (`c:\dev\TS-GIS-LIB`).

| Task | Command |
| --- | --- |
| Typecheck (new code only) | `npx tsc --noEmit 2>&1 \| grep "^src" \| grep -v "^src/_oldLib"` (no output = clean) |
| Format (only the files you touched) | `npx prettier --tab-width 4 --single-quote --trailing-comma es5 --end-of-line auto --write <files>` |
| Dev server | `BROWSER=none npx vite --port 5180 --strictPort` → `/ui/` (component examples), `/app/index.html` (app example) |
| Stop the dev server (PowerShell) | `Get-NetTCPConnection -LocalPort 5180 -State Listen \| Stop-Process` |
| Build | `npx vite build` |
| Tests (**ask first**) | `npx vitest run [file]` — 868 tests in 33 files at the last full run (2026-11-30), all passing |

Prettier has no config file: always pass the flags above, and **only on the
files you changed** (never the whole tree: it would reformat untouched files).

Shell gotchas: the Bash tool is Git Bash, the other one is PowerShell. Backticks
inside `node -e "..."` break: write a script file instead. Files may be CRLF
(`--end-of-line auto` keeps them as they are). Use absolute paths.

## 4. Map of the repo

```
src/
  components/           base classes + mapping
    base/
      web-component/        WebComponent (render, slots, elems, abortSignal)
      evented/              Evented<Events>: on / once / emit(protected)
      gis-application/      GISApplication (the page: map + shell)
      state/state.ts        EMPTY FILE (0 bytes), see section 8
    mapping/                LibMap, OpenLayers implementation, gis tools (turf)
    toolbar-builder/        builds toolbars + panels from a config (a composer)
  ui/                   generic components, one folder each (see section 5)
    buttons/ (base, toggle)  dropdown  loadingIndicator  mapShell
    combobox (abstract base of select and typeahead)  nestedList  panel  pill  popup
    select  switch  toolbar  toolbox  typeahead
  widgets/              components that know the map or a domain
    dragButton  homeButton  locationSearch  toc
  utils/                color, core, dom, draggable
  examples/
    ui/                 component gallery, one section per component
    app/                example application (see section 6)
  tests/                mirrors the code: components, mapping, ui, utils, widgets, examples
  _oldLib/              legacy reference code (git-ignored, does not compile)
```

Path alias: `@/` = `src/`. Vite `root` is `src/examples`; the pages are
`index.html`, `ui/index.html`, `app/index.html`.

## 5. The pattern a component follows (the symmetry to preserve and extend)

A component `Foo` in folder `src/ui/foo/` (folder in camelCase when it has two
words: `nestedList`, `mapShell`; files in kebab-case):

```
foo/
  index.ts           export { Foo } from './foo';  + export type {...}
  foo.ts             the class; imports './foo.css'
  foo.types.ts       types and the `...Elements extends ElemsRecord` interface
  foo.constants.ts   tagName, CSS_CLASSES, defaults, OBSERVED_ATTRIBUTES
  foo.css
  foo.<part>.ts      optional: pure logic split out (nested-list.tree.ts, toc.drop.ts)
```

- The class `extends WebComponent<FooElements>`,
  declares `static readonly tagName` and `static readonly rootClass`, builds
  its DOM in `html()`/`render()` with `data-elem="name"` markers that appear in
  `this.elems`, wires listeners in `afterRender()`, and registers with
  `customElements.define(Foo.tagName, Foo)` at the bottom of the file.
- State that the user can set is exposed as properties backed by attributes
  (see `src/ui/switch/switch.ts`, the smallest complete example).
- A listener on one of the component's own elements needs no cleanup. One on
  `document` or `window` uses an `AbortController` and its `signal`: the
  component's `abortSignal` (`cleanup()` aborts it), or a short-lived one of its
  own, as `Dropdown` and `Toc` do. Nothing uses `abortSignal` yet.
- `src/ui/index.ts` and `src/widgets/index.ts` re-export each folder as a
  namespace (`export * as Switch from './switch/index.ts'`); `src/index.ts`
  re-exports both, the base classes (`@/components`), `ToolbarBuilder` and
  `Mapping` (`src/components/mapping/index.ts`). Do not add the toolbar builder
  or the map to `src/components/index.ts`: the components import it, and it
  would make a cycle.
- Tests: `src/tests/<area>/<kebab-name>.test.ts`, header
  `// @vitest-environment jsdom`. jsdom has **no layout**: tests that need
  geometry stub `getBoundingClientRect`.
- Example: a folder `src/examples/ui/sections/<id>/` with `<id>.ts` (+ a
  `<id>.css`, a `<id>.constants.ts` and a `<id>.types.ts` when it has any, and an
  `index.ts`), registered in `sections/index.ts`, with `sourcePath` pointing at
  the component's main file. `Dropdown` has no example of its own (the user: it
  is only used inside `Select` and `Typeahead`, and those two show it).
- Widgets (`src/widgets/<name>/`) follow the same folder shape.

### The style, taken from all the code (2026-11-30)

The same thing is written the same way everywhere. When you write something
new, copy it; when you see something that differs, it is a bug of style.

- **Order inside a component class**: `static readonly tagName: string`,
  `static readonly rootClass: RootClasses`, `static get observedAttributes()`,
  private fields, accessors, public methods, the hooks (`afterRender`,
  `attributeChangedCallback`, `html`), private helpers, and at the end of the
  file the `customElements.define` and `export { Foo }`.
- **Accessors**: a `get`/`set` pair backed by an attribute, each with a one-line
  `/** */` doc. The hooks have one too.
- **Names of private members**: `#syncX` puts a state in the DOM, `#buildX`
  makes elements, `#onX` is a handler written as an arrow field (one that needs
  the id of what it was made for is a lambda that calls a method), `#dispatchXChange`
  dispatches an event. `emit` is only for `Evented`.
- **Events**: a constant for each name in `foo.constants.ts` (`X_EVENT`) and a
  `...Detail` type in `foo.types.ts`; dispatched with
  `new CustomEvent<Detail>(X_EVENT, { detail, bubbles: true })`. The names of the
  events of another component (`ITEM_SELECT_EVENT`) come from its `index.ts`.
- **Defaults**: `DEFAULT_LABEL` when there is one, a `DEFAULTS` object when there
  are several; `WARNINGS` is an object `as const` of typed functions.
- **`override`** goes on a member that changes what a base class implements
  (`addContent`, `syncAttributes`, an accessor), not on the hooks that every
  component writes (`afterRender`, `attributeChangedCallback`, `html`,
  `connectedCallback`, `disconnectedCallback`).
- **Imports**: relative ones first, then `@/`; from the folder's `index.ts`
  (`@/ui/panel`, not `@/ui/panel/panel`); without the `.ts` extension. Only the
  `index.ts` barrels use it.
- **Functions outside a class** are constants (`const f = (...): T => ...`) with
  the export at the end of the file (`export { f }`, `export type { T }`), and a
  `/** */` doc, never `/* */`.
- **The examples follow the same style**, plus: the alias imports are sorted by
  path. **Each example of `src/examples/ui` is a web component** (`ButtonExample`,
  tag `button-example`): it has `static` `tagName`, `rootClass` (an array: the
  shared `ui-example`, a block, and one named like its tag, `button-example`, which
  its CSS hangs from), `title`, `sourcePath` and `description`; its `html()`
  instantiates the library components as tags, with their attributes
  (`<${Button.tagName} text="Save" icon="..."></${Button.tagName}>`), as
  `GISApplicationExample.html()` does with the map shell; what an attribute cannot
  say (items, functions, listeners) is done in `afterRender()`, with the elements
  named by `data-elem` and typed in an `...ExampleElements` interface. The page,
  `ui-examples-app.ts`, puts one tag for each example of `SECTIONS` in its own
  `html()`.
- **An example with more than one block** (Pill, Loading indicator, Select,
  Typeahead, Nested list, Toc, Toolbar, Toolbox) is made of one web component per
  block, named `<Component><Block>Example` (`SelectKnownExample`, tag
  `select-known-example`, file `known.ts`), put by the example in its own
  `html()` with the caption of each block. A single scenario (Button, Panel,
  Popup...) is not split. A block that has its own buttons and note owns them (the
  pill's "Add a problem" is in `PillProblemsExample`).
- **No CSS and no constants in the example's code**: no `style="..."` and no
  `element.style.x`, but a class in a `.css` next to it, scoped by the root class
  of the example (`.panel-example .panel-component { --panel-width: 14rem }`).
  What several examples share is in `shared/` (`layout.css`, `pair.css`,
  `stage.css`, `map-demo.css`, `shell.css`, `demo.css` for a block's note lines and
  `.demo-detail`). The data (`ITEMS`, `PLACES`...) is in `<id>.constants.ts`, the
  types of that data in `<id>.types.ts`, and the folder has an `index.ts` that
  exports the example and its blocks. **A class is never called `slot`**: it is
  confused with the slots of the components (the drag button's area is
  `drag-area`).
- **Handlers in the examples are written as in the library**: `#onXxx` arrow
  fields, put at the end of the class and added in `afterRender()` with
  `element.addEventListener('click', this.#onXxxClick)` (the name of the event is
  a string); a callback the page gives
  (`source`, `renderItem`) is an arrow field too. No lambda in an
  `addEventListener`. (A function outside a class names its listener the same way,
  as a `const onX = ...`.) The examples set properties without `configure()` (they
  show the API). The app (`src/examples/app`) is plumbing: it may use
  `configure()`.

Cleanest references to copy from: `switch`, `pill`, `loadingIndicator`
(small); `nestedList` + `toc` (pure logic split into `.tree.ts` / `.drop.ts`
with their own unit tests).

## 6. The example app (`src/examples/app`)

`gis-application-example.ts` is the composer. It loads the layer configs,
creates the toolbars and wires everything:

- `config/config.json` (groups + layer order) and `config/layers/<id>/<id>.json`
  (one file per layer, same shape as the old app). `config/config.ts` loads
  them with `import.meta.glob`; `config.types.ts` has the types.
- `state.ts`: `State extends Evented` + singleton `AppState`: layers, which are
  visible, the order; events `layerVisibilityChanged` / `layerOrderChanged`
  only on real change; getters return clones.
- `map/layer-factory.ts` (config → OL `TileLayer`), `map/map-layers.ts`
  (`connectMapLayers(map, state)`: puts layers on the map and follows the
  state; the first layer of the order is on top via `zIndex`).
- `ui/layers-toc.ts` (`createLayersToc`): connects the `Toc` widget to the
  state, and layer load errors to `toc.setDisabled`.
- `ui/panel-stacking.ts` (`stackPanels`): the panel opened or pressed last is
  in front.
- `ui/panel-contents.ts` still has a placeholder `createLayersList` used by two
  bottom toolboxes.

## 7. State of the migration

Done (all with tests and an example section; design notes are in the memory
files listed in section 9):

`Button`, `ToggleButton`, `Switch`, `Panel` (was `Overlay`),
`Popup`, `Toolbar`, `Toolbox`, `MapUIShell`, `Pill`, `LoadingIndicator`,
`Dropdown` (the old `select`), `Select` (new), `Typeahead`, `NestedList`
(moves items with `move/locate/rowOf`), widgets `DragButton`, `HomeButton`,
`LocationSearch`, `Toc` (drag handle + up/down buttons, items move only inside
their own group, `order` getter), `ToolbarBuilder`, mapping components, utils.

Still in the legacy lib, **not migrated**: `slider` (has i18n), `table` (~1800
lines), `lib/i18n` (7 files). Legacy app widgets not migrated: coverage-circles,
table, attributes-popup, polygon_AOI, app-info, layer-load-errors, measure,
legend, filter, data-accuracy-notice (and scale-line, zoom-slider,
language-toggle, map). Migration is **not** your task now; the refactor is.

## 8. YOUR FIRST TASK: refactor what exists

### Done so far (2026-11-30)

The refactor is under way. Do not audit again what is listed here; the decisions
behind it are in the memory file `refactor-decisions` (and
`webcomponent-base-decisions`, `prefer-simple-readable-maintainable`).

**Rules the user set for it**: no renaming of files, folders or configs; no
change of behavior; when there are options, choose the simplest, most readable
and most maintainable one and say why, instead of offering a menu.

**Done** (typecheck and Prettier clean; tests were run by the user's go-ahead
after each step, not all at once):

1. **Long functions split** (batch A). `makeDraggable` (221 lines) is now pure
   helpers plus a private `ElementDragger` class; `Dropdown.#renderOptions`
   (`#buildOption`, `#groupOptions`, `#buildGroup`), `Toolbar.#onKeyDown`
   (`#indexAfterKey`), `Typeahead.#startSearch` (`#search`), `Popup.showAt`
   (`fitInside`), `Toc.#startDrag` (`#followPointer`) and
   `NestedList.#buildGroup` (`#buildDisclosure`). `WebComponent.html()` and
   `connectedCallback()` have return types, and the `attributeChangedCallback`
   guard is written the same way where it applies.
2. **Shadow DOM removed**, with everything that existed for it:
   `ShadowWebComponent`, `ShadowButton` (example section and tests too), the
   protected `root`, `childrenToPlace`, `attach()` and `place()` of
   `WebComponent`, the `delegatesFocus` case of the `Toolbar` and the
   `ShadowRoot` of the `Pill`. Every component is light DOM.
3. **The group button of `NestedList` is our `Button`**, not a native
   `<button>`, styled with the `--button-component-*` variables. A test that
   reads its text uses `.trim()` (the button's template has whitespace) and
   its focus is on `button.elems.control`.
4. **`Select` and `Typeahead` share a base**, the abstract `Combobox` in
   `src/ui/combobox/` (605 lines of code before, 536 after). `Typeahead` does
   not extend `Select` on purpose: a select knows its items and keeps the value
   among them, a typeahead does not.
5. **`configure()`**, see "Task 5" below.
6. **A second pass over ALL the code** (the first one had not read the whole
   library), to get one style: see "The style, taken from all the code" in
   section 5. Done in `ui`, `widgets`, `components` (base, toolbar builder and
   mapping) and `utils`: the statics typed everywhere, `Switch`'s
   `attributeChangedCallback` with the guard of the others, named `#onX` handlers
   in `Panel`, `Pill`, `Popup`, `Switch` and `Select`, constants for the `change`
   events and the `Dropdown` ones, docs on every accessor and hook, `DEFAULTS` in
   `Pill`, typed `WARNINGS`, imports through the `index.ts`, `.ts` removed from the
   map imports, module-level functions as constants with the export at the end,
   `/* */` turned into `/** */`, and the stale names (`AppMap`, `openlayers.ts`)
   out. In the map code: `OlLibMap`'s constructor split in `#createView` and
   `#forwardTrackerEvents`, `LayerStateTracker.track` in `#onLoadStart`, the
   flatten-and-split code that `unionGeometries` and `group` wrote twice is
   `splitPolygonal`, and `toGeoJson` was a copy of another function. The `clamp`
   that `color.ts` and `draggable.ts` wrote twice is in `utils/core.ts`.
7. **Full indexes**: `src/widgets/index.ts` and `src/components/mapping/index.ts`
   (new), `Combobox` in `src/ui/index.ts`, and `src/index.ts` with everything.
   `src/tests/index.test.ts` checks it.
8. **Checked in a browser** (Chrome, the dev server, before and after): the box of
   every element of every section of `/ui/` is the same, except `NestedList` and
   `Toc`, and there the group row is the same size (the button has no border), the
   leaves line up with the labels as before, and the colors of the button at rest
   and under the pointer match. Select and Typeahead open, pick with the mouse and
   the keyboard, and the Toc's group button expands and collapses by click and Enter.
9. **The examples, with the same pass** (`src/examples`, all of it read): imports
   in the library's order and through the `index.ts` (`@/components/mapping`,
   `@/ui/mapShell`), exports at the end, typed statics and `override` in the two
   application classes, docs on their hooks, `configure()` in the app's plumbing
   (`info-panel.ts`), the `ReturnType<typeof createSearch>` that was just
   `LocationSearch`, the CSS rule of the app that was written twice.
10. **The examples of `/ui` are web components** (the user: "para los ejemplos trata
    de usar webcomponents tambien"): every section is a component whose `html()`
    has the library components as tags, and `ui-examples-app.ts` instantiates them
    the way the example application instantiates the map shell; see the last bullet
    of the style in section 5. `shared/pair.ts` is gone (nothing used it: the
    markup has the `pair` class), `ExampleSection` is now `ExampleComponent`, the
    event log listens through its `abortSignal` and `cleanup()` (the first
    component that does), the five indicators are centered with the class
    `map-demo-middle`, and the toolbar example has one `ToolbarShellExample` for
    both orientations. Checked against the original version in Chrome: the boxes of
    every library component of every section are the same, the same actions give
    the same results (including the event log), and the screenshots match.
11. **The examples, second pass** (the user, 2026-11-30): the `Dropdown` example is
    gone; `.slot` of the drag button is `.drag-area`; every handler is a `#onX`
    arrow field; the CSS and the constants of every example are in files of their
    own (`<id>.css`, `<id>.constants.ts`, `<id>.types.ts`), with no inline styles;
    the examples with several blocks are made of one web component per block (see
    the style in section 5: 17 new components in the same folders, and the toolbar
    shell and the two toolbox blocks, which already existed, in files of their own
    with the same naming); every folder
    has an `index.ts`, and so does `shared/`; `sections/index.ts` imports from the
    folders. The three identical `select.css`, `typeahead.css` and
    `nested-list.css` are `shared/demo.css` now. Checked in Chrome against the
    state before (`HEAD`): the same boxes, the same computed styles of every
    element of every library component, the same 33 observations after the same
    actions, no page errors. The only change in the layout is on purpose: the two
    buttons of the pill example are under its second box, which is the block they
    belong to. Typecheck and Prettier are clean; the tests were not run (no test
    touches `src/examples/ui`). Not committed.

**Left alone on purpose** (the user decided, or it is not worth it; do not redo):
the utils that nothing uses yet (`buildGradient`, `downloadBlob`,
`nauticalMilesToKilometres`, `esc`, `computeZoomPadding`, `hexToRgba`,
`debounce`: the widgets still to migrate need them), `findItem` of
`nested-list.tree.ts`, the mapping code (`olLibMap`, `olLayerStateTracker`,
`gisTools`: it has no tests), `abortSignal` and `cleanup()` of `WebComponent`
(no component uses them, but widgets that listen on `document` or `window` will),
no helper to dispatch events, the guards of `Panel`, `Pill` and `Popup`
(they announce their state before rendering) and the `slot` read of `Popup`.

**The "Observations" list at the end of this section** was written before all
this: its file sizes are out of date, and the rest (barrels, naming, the empty
`state.ts`) has not been decided.

**Gotcha**: the repo mixes LF and CRLF files and git has `core.autocrlf=true`.
Keep each file as it was; check with `git ls-files --eol <file>` (the `w/`
column). The `Edit` tool keeps a file's line endings; rewriting a whole file does not.

### Objectives

For the code that is already in `src/` (not `_oldLib`):

- **Symmetry**: the same thing is done the same way everywhere, so a pattern
  can be learned once.
- **Maintainability** (*mantenibilidad*): a change in one place does not need
  the same change in three others, and a component can be understood and
  changed without reading its neighbours.
- **Readability** (*legibilidad*): the code reads easily at first sight:
  clear names, flat control flow, short functions, comments that say what and
  why.

### What to do

1. **Symmetry**: find where a component deviates from the pattern in section 5
   and align it (or, if the deviation is right, say why and make the others
   follow it).
2. **Remove redundancy**: duplicated code between components (same helper
   written twice, same listener logic, same constants), dead code, unused
   exports, stale files.
3. **Improve readability**: clearer names, flatter control flow, less nesting.
4. **Shorten long functions**: split them into well-named private methods or
   pure helper files (as done for `nested-list.tree.ts` and `toc.drop.ts`).
   Measure *functions*, not files: a long file can be mostly doc comments.
5. **Bulk property assignment** (`configure()`), the user's request: done.
   See "Task 5" below.

### Hard constraints

- **Behavior-preserving.** No new features, no API changes unless the user
  agrees (task 5 is the one change the user already asked for). Public APIs of
  components (properties, attributes, events, methods) are used by tests,
  examples and the app.
- **Plan first.** Do a read-only audit, then show the user a short list of
  findings and the order you propose, and get a go-ahead before large moves or
  renames. Small safe cleanups can go straight in.
- **Do not run the tests on your own** (section 2). Use the typecheck and
  careful reading; when you want test confidence, ask the user and name the
  files.
- **Do not commit.**
- Keep Prettier clean on the files you touch.

### Task 5: `configure()` — done (2026-11-30)

`el.configure({ icon, title, text })` sets several properties of a component at
once, instead of a line each (the user's idea, 2026-11-29). It was built and
reverted once; it was built again, with the simplest design (the user's
"simplicidad"), and it is in the code.

- **Where**: the method, and the types it uses (`ComponentProps<T>`,
  `Writable<T>`, `IfEquals`), are in `src/components/base/web-component/web-component.ts`;
  the text of the warning is in `web-component.constants.ts`; the tests are in
  `src/tests/components/base/web-component/configure.test.ts` (its
  `@ts-expect-error` lines are the type tests: `tsc` checks them).
- **How it behaves**: it assigns in the order of the object (order matters: a
  `Select` needs `items` before `value`, a `Typeahead` `itemLabel` before
  `value`), skips `undefined` but assigns `null`, runs the setters, and throws
  for a read-only property as an assignment does. A name that is not a property
  is skipped, with a `console.warn` in development (for plain JavaScript and
  for Vite's dev server, which does not check types). Named `configure`, not
  `initialize`, because the properties stay live afterwards.
- **The type** is derived from the component: its writable properties, all
  optional, plus `title`, `hidden`, `id` and `className`. Known limit: a
  method of the component is accepted as a key. Gotcha: the trick that drops
  read-only keys needs `P in keyof T` of the type it is applied to, so the
  `WebComponent` keys are removed first (`Omit`), which also avoids the type
  referring to itself (TS2615). The alternative of each component declaring its
  own props interface (a second type parameter `P` on `WebComponent`) was not
  built; if the user raises it again, show both with a short example.
- **Where it is used**, seven places, all plumbing code (none in
  `src/examples/ui`, whose sections show the API as plain property
  assignments, see `examples-must-be-explicit`): `createPanelButton` in
  `toolbar-builder.ts`; `NestedList.#buildDisclosure`; `Toc.#buildLayerRow` and
  `Toc.#buildControls` (up and down buttons); `createMapButton`
  (`map-buttons.ts`) and `createClickPopup` (popup and drag handle,
  `click-popup.ts`) in the app example.
- **To remove it**: delete the method, the three types, the warning text, the
  test file, and turn the seven `new X().configure({ a, b })` back into
  `const x = new X(); x.a = a; x.b = b;`.

### Observations from a quick look (**not verified in depth; check before acting**):

- `src/components/base/state/state.ts` is an empty file (0 bytes).
- `src/index.ts` exports only `MapUIShell`, `Button` and `Switch`, while
  `src/ui/index.ts` has 13 namespaces. `src/widgets` has no barrel at all.
- `src/ui/buttons` is the only UI folder with sub-folders (`base`, `toggle`);
  the rest are flat. The namespace is `Button`, the folder `buttons`.
- Mapping uses camelCase file names (`olLibMap.ts`, `baseLibMap.ts`,
  `gisTools.ts`) while the rest uses kebab-case; there is a `gisTools.ts` in
  two folders (`mapping/gisTools/` and `mapping/openLayers/`); there is no
  `index.ts` in `mapping`.
- `toolbar-builder` lives in `components/` although it composes UI.
- Largest non-test files: `ui/dropdown/dropdown.ts` (682 lines),
  `widgets/toc/toc.ts` (623), `ui/typeahead/typeahead.ts` (583),
  `components/mapping/openLayers/olLibMap.ts` (431), `ui/select/select.ts`
  (416), `ui/nestedList/nested-list.ts` (376), `ui/toolbox/toolbox.ts` (363),
  `utils/draggable.ts` (338). Dropdown, Select and Typeahead are related
  (Select and Typeahead are built on Dropdown): look for shared logic.
- `widgets/homeButton` has no `types` or `css` file (it has nothing to put in
  them); `widgets/locationSearch` has extra `geonames*` files. Decide whether
  the "same files in every folder" rule is strict or "only what is needed".

## 9. Memory the next session loads automatically

The project's auto-memory is at
`C:\Users\Asus\.claude\projects\c--dev-TS-GIS-LIB\memory\` (index
`MEMORY.md`, loaded at the start of each session). It holds the **design
decisions per component**: read the matching file before changing a component,
because it explains choices that look odd (for example why `Dropdown` and
`Select` are separate, or why the Toc only reorders inside a group).

Useful ones for a refactor: `widgets-must-not-know-their-container`,
`panel-component-design`, `webcomponent-base-decisions`, `dropdown-component`,
`select-component`, `typeahead-component`, `nested-list-component`,
`toc-widget`, `app-example-layers`, `examples-must-be-explicit`,
`configure-method` (task 5: built, how and why), `ui-migration-notes`, and
`seeing-the-ui-in-a-browser` (how to take screenshots with Chrome + Playwright
to check that the UI still looks the same after a refactor).

A good way to check a refactor without the test suite: screenshots of
`/ui/` sections before and after (recipe in `seeing-the-ui-in-a-browser`).
Ask the user before starting a dev server for that, too, if unsure.
