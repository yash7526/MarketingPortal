# Design reference

This documents the visual system as it's actually implemented in `frontend/src` today — colors, type, spacing, components, breakpoints. It exists so a designer can build a proper design file (Figma or otherwise) from ground truth instead of reverse-engineering it from screenshots. Every value below is pulled directly from the code (mainly `frontend/src/index.css` and the inline style objects in each page/component); nothing here is aspirational.

There is no design tool source file yet (no Figma/Sketch) — the browser is currently the only source of truth.

---

## 1. Brand & positioning

Product: **Inverted Energy Marketing Portal** — an internal tool. Admins manage an asset catalogue (upload, organize into folders, manage users); everyone else browses and downloads approved marketing assets.

Tone: clean, editorial, slightly technical (monospace-style eyebrow labels, an italic serif accent) — not playful, not corporate-generic.

## 2. Color

### Brand

| Token | Hex | Usage |
|---|---|---|
| `--brand-primary` (navy) | `#1b3a62` | Primary buttons, active nav states, links, focus, brand color throughout |
| `--brand-primary-dark` | `#102b4c` | Hover state for navy buttons |
| `--brand-primary-soft` | `#eaf0f7` | Active/hover background tint (e.g. active sidebar row) |
| `--brand-accent` (gold) | `#f0c363` | **Deliberately minor accent only** — small avatar backgrounds, folder icon tints. Never used for primary actions or large surfaces. |
| `--brand-accent-soft` | `#fff8e6` | Accent background tint (default/pending status pill) |

Navy is primary; gold is intentionally restrained to avoid the app reading as "yellow-branded." This was a deliberate rebrand decision — if a design file inherits an older mock with yellow as the primary color, it's out of date.

### Neutrals

| Token | Hex | Usage |
|---|---|---|
| `--bg` / `--paper` | `#f7f9fb` | Page background |
| `--ink` | `#24303a` | Primary text |
| `--muted` | `#74808b` | Secondary/muted text |
| `--border` / `--line` | `#e5e9ed` | Borders, dividers, table lines |
| `--dark` | `#0a0a0a` | Rarely used, deep black |
| white | `#ffffff` | Cards, sidebar, topbar background |

Additional grays seen in inline styles (not tokenized, but consistent by convention): `#9198a2` / `#9198a6` (eyebrow-label gray, placeholder text), `#8a929d` (icon gray), `#4c5660` (form label gray).

### Semantic

| Token | Hex | Usage |
|---|---|---|
| `--green` | `#277451` | Success text; paired bg `#e6f3ec` / text `#26704d` for "Active" / "Approved" / "Healthy" status pills |
| `--red` | `#ba3737` | Errors, destructive actions; paired bg `#fdf0f0` for "Suspended" status pills |

### Category color-coding (Home page bento grid only)

The homepage's category tiles use one-off decorative colors per category — this is the one place color deviates from the navy/gold/neutral system on purpose, to make the grid visually distinct:

| Category | Background | Text |
|---|---|---|
| Videos | `#f5c453` | `#1f2937` |
| Photos | `#e3e8e8` | `#1f2937` |
| Brand assets | `#28323a` | `#ffffff` |
| Collaterals | `#eee8db` | `#1f2937` |
| Social media | `#e7d2d1` | `#1f2937` |

(The full category list — used everywhere else, e.g. Folders/Assets admin pages, library filters — is 8 categories: Videos, Photos, Collaterals, Brand assets, Presentations, Social media, Factory & events, Product assets. Only 5 get a dedicated bento tile on the homepage.)

## 3. Typography

**Primary typeface: Satoshi** (weights 400/500/600/700), loaded from Fontshare. Fallback: `Arial, sans-serif`. Applied globally to `body` and `button`.

**One deliberate exception:** the tagline "*All in one place.*" (login page hero and homepage welcome) is set in `Georgia, serif`, italic, weight 400. This is the single serif/italic accent in the whole product — don't propagate it elsewhere.

Monospace (`Courier New`) was previously used for small uppercase "eyebrow" labels but has since been unified to Satoshi everywhere — the whole product is Satoshi except that one Georgia line.

### Type scale (as actually used, not a formal named scale)

| Role | Size | Weight | Notes |
|---|---|---|---|
| Hero H1 (login/home) | `clamp(34px, 4.1vw, 57px)` | 400 (700 for non-italic portion via bold markup) | `letter-spacing: -3px`, `line-height: 1.05` |
| Page H1 | 22–25px | 600 | `letter-spacing: -0.7px` to `-1px` |
| Section H2 | 22–23px | 400–600 | `letter-spacing: -1.1px` |
| Card H3 | 22px (30px on featured/large cards) | 600 | `letter-spacing: -1px` |
| Body | 13–14px | 400 | Default UI text |
| Small / meta | 11–12px | 400–500 | Secondary copy, timestamps |
| Eyebrow label | 9.5–10px | 600 | `letter-spacing: 0.1em`, `text-transform: uppercase`, color `#8a98a6`/`#9198a2` |
| Micro / badge | 10px | 600–700 | Status pills, tags |

## 4. Layout & spacing

No formal spacing token scale exists (values are ad-hoc per component), but in practice spacing clusters around: **4, 6, 8, 10, 12, 16, 20, 24, 32, 40px**. Use that as the de facto scale when building a design file.

### Structure

**Admin shell**
- Sidebar: fixed, white, `1px solid #e5e9ed` right border, collapsible (full width vs. icon-only collapsed)
- Topbar: white, `1px solid #e5e9ed` bottom border, `min-height: 72px`, padding `14px 28px` (→ `12px 16px` on mobile)
- Content area padding: `20px 16px` on mobile, more generous on desktop

**User shell**
- Sidebar: fixed, white, 228px wide on desktop; off-canvas (slides in via transform) below 900px, with a hamburger trigger and a dim overlay
- Topbar: white, `1px solid #eaecef` bottom border, blurred (`backdrop-filter: blur(12px)`), `height: 76px`
- Page content: `max-width: 1440px`, centered, generous padding (48px/44px desktop → 28px/20px mobile)

### Radius scale

| Radius | Used for |
|---|---|
| 5–6px | Small tags, small buttons |
| 8–9px | Buttons, inputs |
| 10–12px | Cards, table wraps |
| 16–17px | Large cards, modals, category tiles |
| 999px (pill) | Status badges, filter chips |

### Shadow scale

| Shadow | Used for |
|---|---|
| `0 8px 30px rgba(31,41,55,0.04)` | Subtle card lift (hero search bar) |
| `0 16px 45px #17212a0b` | Login card |
| `0 10px 28px #18212b33` | Toast notifications |
| `16px 0 40px rgba(15,23,42,0.16)` | Off-canvas sidebar (mobile) |

## 5. Components

### Buttons
- **Primary**: solid navy (`#1b3a62`) background, white text, 8px radius, `10px 16px` padding, 13px/600 weight. Hover → `#102b4c`.
- **Secondary**: white background, navy border + text, same shape as primary.
- **Small/ghost buttons**: `1px solid #e5e9ed` border, white background, navy text on hover-tint.
- **Destructive action**: red text, red-tinted hover background (`#fdf0f0`).
- All buttons use `display: inline-flex; align-items: center; gap: 7–8px` to pair an icon with a label.

### Inputs
- White background, `1px solid #e5e9ed` border, 8–10px radius, `11–13px` padding, no default focus ring styled (uses browser default).
- Search inputs pair a leading icon (16–17px, stroke `#9198a2`) with the text field, often with a `⌘K` kbd hint on desktop.

### Cards
- White background, `1px solid #e5e9ed` (or `#e7e9ed`) border, 12–17px radius, subtle shadow (see above).

### Status pills / badges
- Pill shape (999px radius), `4px 9px` padding, 10px/700 text.
- Active/Approved/Healthy: green (`#e6f3ec` bg / `#26704d` text).
- Suspended: red (`#fdf0f0` bg / `#ba3737` text).
- Default/pending: gold-tinted (`#fff8e6` bg / `#9b6b0e` text).

### Tags (category/folder tags on asset rows)
- Small rounded rectangle (5–6px radius), muted background (`#f1f4f7`), `#4c5660` text, 11px/500.

### Tables → cards (responsive pattern)
Admin tables (Assets, Users) collapse at ≤560px from a `<table>` into stacked cards: each `<tr>` becomes a bordered, rounded card; each `<td>` becomes a labeled row (`data-label` attribute rendered via `::before` as an uppercase 10px caption). This is a deliberate, reusable pattern — extend it to any new admin table rather than inventing a new mobile treatment.

### Modals
- Centered card, white, 17px radius, `padding: 35px` (→ 20px on ≤480px), backdrop dims the page. Close via `×` icon top-right.

### Toasts
- Bottom-right, dark background (`#26313a`, or `#3a1a1a` for errors with a red left border), white text, slide-up entrance animation.

### Folder/asset browsing (Google-Drive style)
The user Library page and admin Folders page use a **tile-and-breadcrumb** pattern, not filter pills: folders render as clickable tiles; opening one drills in and shows a breadcrumb trail back out. This was an explicit design correction from an earlier filter-pill approach — keep this pattern for any new nested-content browsing.

### Full-screen asset preview (lightbox)
Clicking any asset opens a full-screen overlay (not a small modal) with: prev/next navigation, keyboard support, a download action, and for images — pinch/drag-to-pan zoom (1×–5×) plus a rotate/landscape-portrait toggle. Controls float in a pill-shaped bar over the media.

### Upload progress
Any file-upload form (single asset, edit, bulk) shows a live progress bar (navy fill, 6px height, pill-rounded track) driven by actual upload-progress events, with a label that switches from "Uploading… N%" to "Finishing up…" once the transfer completes and the server is still processing.

## 6. Iconography

All icons are hand-drawn inline SVGs (no icon font/library) — simple line icons: `stroke="currentColor"`, `strokeWidth` 1.8–2.2, `strokeLinecap="round"`, no fill. Common sizes: 14–17px (inline/button icons), 20–28px (feature icons, empty states). Keep any new icons consistent with this stroke-only, rounded-cap style rather than mixing in filled/duotone icons.

## 7. Breakpoints

There's no single named breakpoint scale — thresholds are chosen per-component based on where that component's content actually breaks — but these are the values in active use:

| Breakpoint | Used for |
|---|---|
| 1100px | Home assets grid 4→3 columns; admin layout tablet threshold |
| 900px | User sidebar goes off-canvas; bento grid 3→2 columns |
| 860px | Login page collapses to single column (intro panel hidden) |
| 780px | Home assets grid 3→2 columns |
| 768px | **Admin layout mobile threshold** (sidebar hidden, hamburger shown) — this must stay in sync between the JS breakpoint in `AdminLayout.jsx` (`isMobile()`) and the CSS media queries; a mismatch here previously caused a broken "dead zone" |
| 700px | Home welcome/quick-search/suggestions wrap; dashboard stats 3→2 columns |
| 560px | Bento grid → 1 column; admin tables collapse to stacked cards |
| 540px | Two-column modal form fields → 1 column |
| 480px | Modal padding tightens; topbar `⌘K` hint hidden |
| 460px | Home assets grid → 1 column |
| 420px | Dashboard stats → 1 column; login form panel padding tightens |

**Design at three reference widths minimum**: 390px (phone), 820px (tablet), 1440px (desktop) — these are the exact widths used to QA the live product and catch overflow bugs.

## 8. Motion

Minimal, functional only: `background`/`transform` transitions on hover (~0.12–0.25s ease), a toast slide-up entrance, a spinner rotation for loading states, and a sidebar slide (translateX) for the mobile off-canvas menu. No decorative/scroll-triggered animation anywhere.

## 9. What's *not* standardized yet (flag for the design doc)

Being honest about the gaps, since a design doc should probably resolve these rather than inherit them:

- **No formal spacing/type token scale** — values are consistent by convention, not by a shared constant (each page has its own inline style object).
- **Two slightly different sidebar widths**: admin sidebar uses a `--sidebar-w: 236px` CSS variable, the user sidebar hardcodes `228px`. Worth reconciling.
- **No documented focus/keyboard-accessibility states** beyond browser defaults — accessibility hasn't been a design pass yet.
- **No dark mode.**
