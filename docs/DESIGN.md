# Design System — Commercial RAG Assistant

**Theme:** Premium dark fintech. Calm navy canvas, electric blue and cyan light, violet depth, glass surfaces, restrained glow. The interface should feel like an institutional research terminal, not a neon toy.

---

## 1. Color tokens

| Token | Value | Use |
|-------|-------|-----|
| `--bg-0` | `#050816` | Page background |
| `--bg-1` | `#0B1026` | Raised sections, sidebar base |
| `--surface` | `rgba(255,255,255,0.05)` | Glass cards |
| `--surface-strong` | `rgba(255,255,255,0.08)` | Hover, popovers |
| `--border` | `rgba(255,255,255,0.10)` | Card and input borders |
| `--border-strong` | `rgba(255,255,255,0.18)` | Focus-adjacent borders, active pills |
| `--text` | `#E5E7EB` | Primary text and headings (one soft white) |
| `--text-muted` | `#94A3B8` | Secondary text, captions, axis labels (one muted grey) |
| `--blue` / primary | `#2563EB` | Primary brand, buttons, gradients |
| `--cyan` / accent | `#22D3EE` | Highlights, data accent, live status, focus ring |
| `--violet` / secondary | `#8B5CF6` | Depth, secondary chart series |
| `--success` | `#34D399` | Eligible, healthy, positive deltas, high confidence |
| `--warning` | `#FBBF24` | Review, warning, guardrail refusals |
| `--rose` | `#FB7185` | Errors and not-eligible states |

Tailwind maps `white` to `#E5E7EB` so text, glass tints and borders share one grey family. Primary buttons use pure `#FFFFFF` text on a `#2563EB → #1D4ED8` gradient so the label keeps WCAG AA contrast. There are only two grey text tokens: `text-text` (`#E5E7EB`) and `text-muted` (`#94A3B8`). Do not add `slate-*` shades.

Gradients:

- **Brand:** `linear-gradient(135deg, #2563EB 0%, #22D3EE 50%, #8B5CF6 100%)`
- **Text accent:** `linear-gradient(90deg, #93C5FD, #67E8F9 45%, #C4B5FD)`
- **Aurora mesh:** three blurred radial gradients (blue top-left, cyan center-right, violet bottom).

Contrast targets (WCAG AA): body text `#E5E7EB` on `#050816` is about 15:1; muted `#94A3B8` is about 7:1; primary button white on `#2563EB` is about 5.2:1. Never rely on opacity below 70% for text.

Soft gradients: aurora mesh uses blue/cyan/violet at 10–18% opacity with large blur radii; button gradients stay inside the blue family; no neon end-stops.

Coloured shadows: `.glass` uses a low blue shadow (`rgba(37,99,235,0.42)`), primary buttons glow blue and warm to cyan on hover, floating preview cards use cyan/violet shadows. Never pure black drop shadows.

## 2. Typography

| Role | Family | Size (desktop) | Weight | Tracking |
|------|--------|----------------|--------|----------|
| Hero display | Inter | 56–72px (`clamp(2.5rem, 6vw, 4.5rem)`) | 650–700 | -0.04em |
| Section heading | Inter | 36–44px (`clamp(2rem, 4vw, 2.75rem)`) | 600–650 | -0.03em |
| Card title | Inter | 18–20px | 600 | -0.015em |
| Body | Inter | 15–16px | 400 | 0 |
| Small / label | Inter | 12–13px | 500 | 0.02em |
| Mono label | JetBrains Mono | 12px | 500 | 0.12–0.18em uppercase |
| Eyebrow | JetBrains Mono | 12px | 500 | 0.18em uppercase |
| Metric | JetBrains Mono | 28–44px | 500 | -0.02em |
| Code / doc id | JetBrains Mono | 12–13px | 400 | 0 |

Fonts load from Fontsource npm packages (`@fontsource-variable/inter`, `@fontsource/jetbrains-mono`) so the build has no external font request. `font-display: swap` and system fallbacks prevent layout shift.

**Readability rules:** no text below 12px in the interface (chart ticks 11.5px). Dense mono labels are 12px, table values 12.5px, body copy 14–16px. Avoid thin weights; use 400–600 only.

## 3. Spacing, layout, radius

- **Grid:** 8px base. Use 4px only for icon gaps.
- **Alignment:** one container (`container-x`, max-width 1280px) for navbar, hero, sections, CTA and footer. Dashboard content aligns to the same left edge as the topbar title.
- **Section rhythm:** 96px mobile, 128px desktop vertical padding. Sections use `scroll-margin-top: 96px` so anchors never hide under the glass navbar.
- **Container:** max-width 1280px, 24px side padding mobile, 32px+ desktop.
- **No side scroll:** `overflow-x: clip` on landing and dashboard shells; tables scroll inside their own labelled region.
- **No layout jump:** `scrollbar-gutter: stable` on `html`, reserved chart/skeleton heights, tabular numerals for metrics, no infinite floating badges in the hero preview.
- **Card padding:** 20px compact, 28px standard, 36px hero cards.
- **Radius:** 12px inputs/buttons, 16px cards, 24px hero panels, 999px pills.
- **Borders:** 1px `--border`; glow via layered box-shadow, not thick strokes.
- **Background texture:** fixed 1px grid at 3–4% white opacity, SVG noise overlay at 2.5–3.5% opacity, aurora blobs behind hero and CTA.

## 4. Components

### 4.1 Buttons

| Variant | Look | Motion |
|---------|------|--------|
| Primary | Brand gradient, white text, soft blue shadow | Shimmer sweep on hover; magnetic pull up to 6px; active scale 0.98 |
| Secondary | Glass `white/5`, 1px border | Border brightens; subtle lift |
| Ghost | Transparent, muted text | Background `white/5` |
| Danger-ghost | Rose text | Rose tint background on hover |

All buttons: 40px minimum height (44px on mobile), 12px radius, `white-space: nowrap` so labels stay on one line, focus-visible ring `0 0 0 2px #050816, 0 0 0 4px #22D3EE`.

**Errors and validation:** say what is wrong and how to fix it. Invalid forms show an inline `role="alert"` message next to the field or submit button (for example: “Add a monthly spend above $0 in at least one category so the match score has something to rank.”). Failed API calls show a toast with the reason and fall back to a clearly labelled demo result.

### 4.2 Cards

- **Glass card:** `bg-white/[0.045] border border-white/10 backdrop-blur-xl rounded-2xl`, inner top highlight (`inset 0 1px 0 rgba(255,255,255,0.06)`).
- **Glowing card:** gradient border wrapper + low-opacity radial glow that follows the pointer (`--mx`, `--my` CSS variables updated on pointer move).
- **KPI card:** label + mono value + delta chip + sparkline; React Spring entrance, GSAP counter.
- **Spotlight feature card:** pointer-tracked radial highlight and border glow; icon in gradient tile.
- **Offer card:** rank badge, match score bar, eligibility badge, reasons list, pitch block, citation chips.
- **Citation chip:** mono doc id, cyan dot on hover, expands inline or opens the morphing dialog.

### 4.3 Navigation

- **Landing navbar:** sticky glass bar, shrinks from 72px to 60px after 24px scroll, Rive logo mark, section anchors, shimmer CTA.
- **Dashboard sidebar:** 248px fixed on desktop, Motion slide-in drawer on mobile with backdrop, active route pill animated with `layoutId`.
- **Topbar:** breadcrumb/title, live/demo status chip, docs link, mobile menu button.

### 4.4 Data display

- **Tables:** sticky header inside rounded glass container, 12px mono uppercase column labels, row hover `white/[0.04]`, numeric columns right-aligned in JetBrains Mono.
- **Filter pills:** 32px height, wrap on mobile, selected = cyan/blue tint + bright border, `aria-pressed`.
- **Badges:** `eligible` emerald, `review` amber, `not_eligible` rose, `info` cyan, `neutral` slate, `violet` violet; 11px uppercase mono with dot.
- **Charts:** Recharts with transparent background, `#94A3B8` axes, dashed `white/10` grid, cyan/blue/violet series, rounded bars, tooltip styled as a glass popover.
- **Chat bubbles:** user = blue-tinted glass aligned right; assistant = neutral glass aligned left with avatar mark; refusal = amber-bordered panel with shield icon.
- **Pitch block:** subtle gradient border, mono label, copy button with success toast.

### 4.5 Feedback

- **Skeleton:** shimmering `white/5` blocks matching final dimensions to avoid layout shift.
- **Empty state:** Open Peeps illustration, clear title, one-line recovery action.
- **Error state:** rose-tinted panel with retry button.
- **Toast:** bottom-right stack, glass, icon per variant, AutoAnimate enter/exit, 4s auto-dismiss, `aria-live="polite"`.

### 4.6 Open Peeps usage

| Location | Illustration |
|----------|--------------|
| Landing use-case / testimonial cards | `peep5`, `peep9`, `peep12` |
| Dashboard overview welcome strip | `peep18` |
| Empty chat, offers, prospects, corpus states | `peep24`, `peep30` |
| Demo-mode banner accent | `peep1` |

Illustrations sit inside soft radial masks so the black line art reads on the dark theme. They are decorative (`alt=""`) with text alternatives in adjacent copy.

## 5. Motion principles

1. **Purposeful:** motion shows hierarchy, state change or causality. No idle animation in data-dense views.
2. **Fast:** UI transitions 160–320ms, scroll reveals 500–700ms, counters 1.2–1.8s. Nothing blocks reading; content is visible without animation.
3. **Easing:** entrances `cubic-bezier(0.16, 1, 0.3, 1)`; exits `ease-in`; interactive hover 150ms; spring for draggable/tilt/list elements (`stiffness 170–260`, `damping 18–26`).
4. **Scroll reveals once:** `ScrollTrigger` with `once: true`; final state is the CSS default, animation only interpolates from a hidden offset.
5. **60 fps:** animate `transform` and `opacity`; pointer glow uses CSS variables and `requestAnimationFrame`; SVG beams animate stroke-dashoffset; `will-change` only on active elements.
6. **No layout shift:** reserve image/chart heights, use `tabular-nums` and fixed-width counters, never animate width/height except explicit progress bars.
7. **Reduced motion:** `prefers-reduced-motion: reduce` disables Lenis, GSAP timelines, marquee, parallax, decrypt effects and typing simulation; content renders in final state. A `MotionConfig reducedMotion="user"` wraps the app.
8. **Scroll pinning:** only the “How it works” section pins; on mobile it switches to a normal vertical stack to avoid scroll traps.
9. **Library ownership:** see `docs/TECH_STACK.md` §2.1 for which library powers which effect.

## 6. Accessibility

- Semantic landmarks: `header`, `nav`, `main`, `section` with `aria-labelledby`, `footer`.
- One `h1` per page; heading order is sequential.
- Skip-to-content link on both routes.
- All interactive elements are real `button`, `a`, `input` or `select`; no clickable `div`s without role/keyboard handlers.
- Focus-visible ring on every interactive element; dialogs trap focus, close on Escape and restore focus.
- Tabs use `role="tablist"`, `aria-selected`; tables use `<th scope="col">`; filter pills use `aria-pressed`.
- Charts include text summaries or adjacent tables; color is never the only signal (eligibility badge includes text).
- Live regions: chat responses and toasts announce via `aria-live="polite"`.
- Touch targets ≥ 40px; tables scroll horizontally on small screens with a labelled scroll region.

## 7. Responsive breakpoints

| Breakpoint | Width | Behaviour |
|------------|-------|-----------|
| `sm` | 640px | Two-column KPI grid, stacked hero CTAs become row |
| `md` | 768px | Bento grid 2 columns, sidebar still drawer |
| `lg` | 1024px | Persistent dashboard sidebar, 3-column bento, pinned How-it-works |
| `xl` | 1280px | Max container width, full 12-column bento |

## 8. Typographic polish

- **Hanging quotes:** `hanging-punctuation: first last` on headings, `h4` and blockquotes; `text-wrap: balance` for headings and `text-wrap: pretty` for paragraphs.
- **Tabular numbers:** `.font-mono` uses `font-variant-numeric: tabular-nums` so counters and tables do not shift.
- **Slash the zeros:** show `100%`, `$0` and `579 ms`; keep decimals only where they carry meaning (for example MRR `0.968`, ROC-AUC `0.777`, propensity `0.314`).
- **One-line buttons:** button labels never wrap; use icons plus a short label.
- **Fade transitions:** route changes fade over 220ms with `cubic-bezier(0.16, 1, 0.3, 1)`; hero preview badges fade in once instead of looping; all motion respects `prefers-reduced-motion`.

## 9. Content and tone

- Direct, specific, evidence-first. No hype adjectives in product UI.
- Every quantitative claim shows its source (`backend/results/metrics.json`) or label (`synthetic benchmark`).
- Never use “guaranteed”, “approved” or real issuer names.
- Footer disclaimer: “Synthetic data. Not affiliated with American Express.”
- Open Peeps illustration credit: “Illustrations: Open Peeps by Pablo Stanley (CC0).”
