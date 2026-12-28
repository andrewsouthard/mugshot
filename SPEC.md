# Mugshot — spec

A public, installable PWA of home bartending and barista recipes. There is no backend: the recipes are JSON files in the repo, search runs on the device with FlexSearch, and any user data stays on the device.

## Goals

- Find a recipe fast: search as you type, plus filters.
- Make it without fuss: a guided, step-by-step mode with a timer per step.
- Works fully offline once installed.
- Static hosting on Cloudflare Pages.

## Out of scope (for now)

- "What can I make?" and bar inventory
- Accounts and cross-device sync
- Accessibility extras: text-to-speech and voice control (basic semantic HTML still applies)
- Custom visual design. We use stock shadcn/ui until the design pass.

## Architecture

- **Next.js 16 static export** (`output: 'export'`) deployed to Cloudflare Pages.
  - `next.config.ts` `headers()` isn't supported in a static export, so caching headers go in `public/_headers`. `sw.js` must be served `no-cache`.
  - The default `next/image` loader doesn't work in a static export. Illustrations are SVGs served as-is.
- **Content**
  - One file per recipe in `content/recipes/*.json`, plus the ingredient catalog in `content/ingredients.json`.
  - A zod schema checks everything at build time, and the build fails on errors:
    - every ingredient ID exists in the catalog;
    - every `{placeholder}` in step text resolves;
    - recipe IDs are unique and match their file names.
- **Build output**
  - One static page per recipe at `/recipes/[id]`, with JSON-LD `Recipe` data and Open Graph tags.
  - `recipes.json`: every recipe in one bundle, with the ingredient catalog already resolved and a content hash for versioning.
- **Search:** a FlexSearch `Document` index built on the device from `recipes.json`. Field weights: name > ingredient names > tags > description. FlexSearch only matches prefixes, so when it returns nothing we fall back to a small fuzzy matcher over recipe and ingredient names: edit distance ≤ 1 for words of 4–7 letters, ≤ 2 for 8 or more.
- **Offline:** a hand-written service worker pre-caches the app shell, `recipes.json`, every recipe page and the illustrations. When the content hash changes, it shows an "update available" prompt.
- **Local data** (preferred units, guided sessions in progress): IndexedDB, with localStorage for small preferences.
- **UI:** stock shadcn/ui on Tailwind 4, dark mode following the system setting.

## Data model

### Ingredient (`content/ingredients.json`)

| field      | type   | notes                                                           |
| ---------- | ------ | --------------------------------------------------------------- |
| `id`       | string | kebab-case, referenced by recipes                               |
| `name`     | string | display name, lowercase unless it's a proper noun               |
| `category` | string | spirit, liqueur, juice, sweetener, garnish, coffee, water, etc. |

### Recipe (`content/recipes/<id>.json`)

| field         | type                       | notes                                                   |
| ------------- | -------------------------- | ------------------------------------------------------- |
| `id`          | string                     | must match the file name                                |
| `name`        | string                     |                                                         |
| `type`        | `"cocktail"` \| `"coffee"` \| `"mixer"` | `mixer` is a house-made component to keep on the shelf: liqueur, syrup, shrub |
| `description` | string                     | one or two sentences                                    |
| `tags`        | string[]                   |                                                         |
| `serves`      | number                     | the base yield that amounts are written for             |
| `method`      | string                     | shake, stir, build, immersion, pour-over, espresso…     |
| `glass`       | string?                    | cocktails and mixers; mixers default to a mason jar    |
| `equipment`   | string[]                   | shown on the prep checklist                             |
| `brew`        | object?                    | coffee: `waterTempC`, `grind`                           |
| `brewClock`   | object?                    | pour-over clock: `finishSeconds` target or `[min, max]` |
| `ingredients` | Ingredient line[]          | see below                                               |
| `steps`       | Step[]                     | see below                                               |
| `illustration`| string \| null             | path under `public/illustrations/`                      |
| `source`      | `{ name, url? }`           | credit the source. The step text must be our own words. |

**Ingredient line:** `{ ingredient, amount?, unit, note?, optional? }`
- `unit` is one of `oz`, `ml`, `g`, `dash`, `barspoon`, `piece`, `to-taste`.
- `amount` is left out for `to-taste`.

**Step:** `{ text, timer?, target?, startsClock?, atSeconds? }`
- `text` can contain `{ingredient-id}` placeholders. They render as the scaled, unit-converted amount and name, e.g. `{cognac}` becomes "1½ oz cognac".
- `timer`: `{ kind: "countdown" | "stopwatch", seconds, autoStart }`
  - `countdown` counts down from `seconds`.
  - `stopwatch` counts up, with `seconds` as the target.
  - Timers **don't** scale with servings.
  - Used for rests and shakes, not pour-over pours.
- `target`: `{ ingredient, amount, unit }`, a weight or volume to reach during the step, e.g. "pour to 450 g". Targets **do** scale with servings.
- `startsClock`: `true` on the single step that starts the recipe's brew clock. Requires `brewClock`.
- `atSeconds`: seconds after the brew clock starts when the step should be reached. Requires `brewClock`, must come after `startsClock`, and must increase from step to step. Doesn't scale with servings, and can't be combined with `timer`.

### Scaling and units

- Scale factor = chosen servings ÷ `serves`. It applies to ingredient amounts and step targets.
- Cocktails: toggle between oz and ml (1 oz = 30 ml). Converted ml amounts round to the nearest 5 ml, or to the nearest 2.5 ml below 15 ml (¾ oz → 25 ml, ¼ oz → 7.5 ml). Oz amounts display as fractions (¼, ½, ¾).
- Mixers (liqueurs, syrups, shrubs): toggle between oz and ml, like cocktails,
  but no parts/jigger display.
- Cocktails also have a parts display for a jigger or any consistent measure.
  The first required spirit is 1 part, falling back to the first required
  volume for spirit-free recipes. Parts use the original oz/ml proportions
  before rounding and scale with servings. Dashes, barspoons, pieces and grams
  keep their units. The choice is remembered and applies to guided mode too.
- Dashes round to whole dashes (at least 1). Barspoons round to the nearest ½.
- Coffee: always grams. Water temperature has a °C/°F toggle. The brew ratio isn't stored; it's derived from the coffee and water amounts (30 g : 450 g shows as 1:15).

### Placeholder rendering

| unit                  | example                         |
| --------------------- | ------------------------------- |
| `oz`, `ml`, `g`       | "1½ oz cognac", "450 g water"   |
| `dash`, `barspoon`    | "2 dashes Angostura bitters"    |
| `piece`               | "1 orange peel"                 |
| `to-taste`            | "superfine sugar, to taste"     |

`note` and `optional` show only in the ingredient list, never in step text.

## Features

### Browse and search
- Home: a search box and a type filter (cocktail / coffee / mixer), with recipes shown as a card grid.
- Results update as you type. Matching is by prefix and tolerates typos.
- The query and filters live in the URL so a search can be shared.

### Recipe page
- Illustration, name, description and method
- A servings stepper and a unit toggle
- Ingredient list, equipment and steps, with placeholders rendered
- A **Make it** button that opens guided mode

### Guided mode ("Make it")

Route: `/recipes/[id]/make`. It's full screen, and the screen stays on (Wake Lock) for the whole session.

1. **Prep:** a checklist of scaled ingredients and equipment and a Manual/Auto advance toggle (remembered on the device). A Start button begins the steps.
2. **Steps:** one step per screen, except that timed pour-over pours share one Pour screen.
   - Large text, with the ingredients the step references shown with their amounts.
   - Next/back buttons, swipe, and a progress indicator.
   - In Auto mode, untimed steps continue after a short reading delay; steps with timers wait for Next.
   - If the step has a timer, it gets a big start/pause/reset control. `autoStart` timers begin when you arrive on the step.
   - When a recipe has a `brewClock`, the timed stages from the `startsClock` bloom through the last `atSeconds` pour share a live Pour screen:
     - The bloom screen has a **Start bloom timer** button. Tapping it as the bloom pour begins starts the continuous brew clock, so the clock starts with the bloom rather than on a later step.
     - A bar at the top shows elapsed brew time and the finish target or window, including when the window opens or is passed. The same bar stays on the post-pour drain/remove steps.
     - The current pour shows its scaled target, step text, scheduled time, and whether it is running late. The next pour shows its target and a countdown; the timeline lists every scheduled stage with Done, Now, and Next states and an overall progress bar.
     - The active pour follows elapsed brew time on its own in both Manual and Auto. Each scheduled timed pour beeps and flashes once when its `atSeconds` arrives; the bloom itself doesn't alert.
     - In Manual, **Continue** becomes available once the final pour is due and waits for a tap. In Auto, the screen hands off after the same short reading delay once the final pour is due. The handoff goes to the first post-pour step (drain, remove, or done), where normal Auto timing resumes; the brew clock keeps running in the bar.
   - When a countdown finishes: a beep (Web Audio), vibration where supported (iOS Safari has none), and a visual flash. It doesn't move to the next step on its own.
   - Timers and brew clocks are computed from the time they started, not from counting ticks, so they stay accurate when the phone sleeps or you switch apps.
3. **Done:** a serve/garnish reminder, then make it again or finish.

The session (recipe, servings, current step, timer start times and brew clock) is saved locally, so a refresh or app switch picks up where you left off.

## Build order

1. **Foundation:**
   - static export config and Cloudflare `_headers`
   - shadcn init
   - zod schema, content loader and build-time checks
   - `recipes.json` generation
2. **Recipe pages:** static `/recipes/[id]` with scaling, units, JSON-LD and OG tags.
3. **Search:** home page with the FlexSearch index and filters.
4. **Guided mode:** prep checklist, step screens, timers, wake lock, saving and resuming the session.
5. **Offline:** service worker pre-caching, update prompt, manifest and icons, then an install test on iOS and Android.
6. **Local data:** guided sessions and preferences.
7. **Content:** grow from 2 recipes to about 10, with illustrations.

## Starter content

- `content/recipes/sidecar.json`: shaken cocktail, optional ingredient, garnish, a 12-second countdown that you start by hand.
- `content/recipes/french-press.json`: coffee, brew settings, a pour target, two countdowns that start automatically.

Between them they exercise every schema feature except `stopwatch`. The Chemex and Kalita Wave recipes use the persistent `brewClock` for staged pours.
