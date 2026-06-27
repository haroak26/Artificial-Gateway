# Artificial Gateway — Design Language

A single, strict design system so every page reads as the same product. The
look is **flat, sharp, and engineered**: visible 1px hairline borders, square
corners, a monochrome neutral base, and **one accent color (orange)** reserved
for action, focus, and active state only.

Source of truth: `src/index.css` (tokens) and `src/components/system/`
(reusable primitives).

---

## 1. Principles

1. **Square corners.** Default radius is `0`. The only exception is inline
   chips/badges/kbd, which use `2px` (`rounded-xs`). Never `rounded-lg`,
   `rounded-full`, or arbitrary `rounded-[Npx]`.
2. **Lines, not shadows.** Surfaces are separated by `1px` hairline borders
   (`border-border`). Shadows are reserved for floating layers only
   (`shadow-overlay` on popovers, dialogs, toasts). Cards and buttons are flat.
3. **One accent.** Orange (`--primary`) is used **only** for: primary buttons,
   focus rings, the active nav indicator, the "selected" filter state, the hero
   gradient, code keywords, and the single "popular" tier. Everything else is
   neutral. Red (`--destructive`) is a semantic state color for errors only —
   not decoration.
4. **Mono carries the data.** Numbers, IDs, model names, prices, labels,
   endpoints, and all code render in JetBrains Mono (`font-mono`). Body copy
   and headings render in Inter (`font-sans`).
5. **One spacing rhythm.** All spacing is Tailwind's 4px scale. Sections use the
   `Section` component's three sizes; containers use `Container`. No magic
   `py-28`, `gap-2.5`, `min-h-[85vh]`.
6. **Compose, don't hand-roll.** Build pages from `system` primitives. Do not
   reinvent cards, headers, chips, or code blocks per page.

---

## 2. Color tokens

Defined as HSL channels in `:root` / `.dark` and mapped to Tailwind colors in
`@theme inline`. Use the Tailwind color name (`bg-card`, `text-muted-foreground`,
`border-border-strong`), never raw hex.

| Token | Light | Dark | Used for |
|---|---|---|---|
| `--background` | `0 0% 100%` | `240 6% 5%` | Page background |
| `--foreground` | `240 10% 3.5%` | `0 0% 96%` | Primary text |
| `--card` | `0 0% 100%` | `240 6% 7%` | Panel / card surfaces |
| `--popover` | `0 0% 100%` | `240 6% 7%` | Floating layers |
| `--muted` | `240 5% 96%` | `240 5% 14%` | Inset backgrounds, hover |
| `--muted-foreground` | `240 4% 44%` | `240 5% 52%` | Secondary text, labels |
| `--accent` | `240 5% 94%` | `240 5% 16%` | Outline-button hover |
| `--secondary` | `240 5% 96%` | `240 5% 14%` | Secondary buttons |
| `--border` | `240 5% 88%` | `240 4% 15%` | Default 1px hairline |
| `--border-strong` | `240 6% 78%` | `240 4% 26%` | Emphasized rules, grid |
| `--input` | `240 5% 88%` | `240 4% 16%` | Input borders |
| `--primary` | `16 90% 50%` | `16 95% 58%` | **The accent (orange)** |
| `--primary-foreground` | `0 0% 100%` | `0 0% 100%` | Text on primary |
| `--destructive` | `0 72% 42%` | `0 62% 40%` | Errors / destructive only |
| `--ring` | `16 90% 50%` | `16 95% 58%` | Focus ring (= primary) |

---

## 3. Radius tokens

```
--radius-none: 0px   /* default — panels, buttons, inputs, cards, code */
--radius-xs:   2px   /* chips, badges, kbd, status pills */
--radius-sm:   0px
--radius-md:   0px
--radius-lg:   0px
--radius-xl:   2px
--radius-2xl:  4px
```

---

## 4. Layout rhythm

- **`--container-width: 80rem`** — the page gutter. Use `<Container />`.
- **Section vertical rhythm** via `<Section size=…>`:
  - `tight` → `py-0` (list pages, dashboard)
  - `default` → `py-12 md:py-16`
  - `lg` → `py-20 md:py-24` (hero-adjacent marketing)
- **Separate sections with borders, not whitespace alone**: `<Section divider="top|bottom|both">`.

---

## 5. Typography

| Role | Font | Classes |
|---|---|---|
| Body / headings | Inter | `font-sans` (default on `body`) |
| Numbers, IDs, code, labels | JetBrains Mono | `font-mono` |
| Eyebrow / section label | Mono | `<Eyebrow>` → 11px, uppercase, `tracking-[0.12em]` |
| Display (hero) | Inter | `text-5xl … text-8xl font-bold tracking-tighter` |
| Section title | Inter | `text-2xl md:text-3xl font-bold tracking-tight` |

Wrapping utilities: `.text-balance` (headings), `.text-pretty` (body).

---

## 6. Borders, lines & grids

- Default hairline: `border border-border` (1px).
- Emphasized rule: `border border-border-strong`.
- Ruled lists/grids: `divide-y divide-border`.
- No `rounded-full` dots — status/latency indicators use the square `<Dot />`.

---

## 7. Shadows

- Surfaces: **none**. Flat.
- Floating layers (popovers, dropdowns, dialogs, toasts): `shadow-overlay`
  (`--shadow-overlay`: a low, tight shadow + a 1px ambient). Never
  `shadow-sm`/`shadow-md`/`shadow-lg` on cards or buttons.

---

## 8. Motion

Short and restrained (via framer-motion where used): `duration` 0.2–0.3s,
translate `4–12px`, `ease-out`.

---

## 9. Component library — `@/components/system`

Import from the barrel: `import { Container, Section, Panel, … } from "@/components/system"`.

### `Container`
Page gutter + centering + responsive padding.
```tsx
<Container>…</Container>                 // max-w 5xl
<Container width="narrow">…</Container>  // max-w-3xl
<Container width="wide">…</Container>    // max-w-7xl
```
Widths: `default` | `narrow` | `wide`.

### `Section`
Vertical rhythm + optional hairline dividers.
```tsx
<Section size="default" divider="both">…</Section>
```
`size`: `tight` | `sm` | `default` | `lg`. `divider`: `top` | `bottom` | `both`.

### `PageHeader`
The bordered top banner used by every interior page.
```tsx
<PageHeader
  eyebrow="Anthropic"
  title="Claude 4 Opus"
  subtitle="…"
  back={<Link href="/models">…</Link>}
  actions={<Button asChild>…</Button>}
/>
```

### `SectionHeading`
Eyebrow + title + subtitle, left- or center-aligned.
```tsx
<SectionHeading align="center" title="…" subtitle="…" />
```

### `Eyebrow`
Mono uppercase label.
```tsx
<Eyebrow>10+ Providers · One Endpoint</Eyebrow>
```

### `Panel` (+ `PanelBody`)
The sharp bordered card. Replaces every hand-rolled card.
```tsx
<Panel>
  <PanelBody>…</PanelBody>
</Panel>
```
`Panel` is square, flat, `bg-card`, `border-border`.

### `Tag`
Square mono chip (2px radius). Replaces ad-hoc `rounded-[3px] bg-muted` spans.
```tsx
<Tag>vision</Tag>
<Tag variant="outline">{model.id}</Tag>
```
Variants: `default` (muted) | `outline`.

### `Stat` / `SpecRow` / `Dot`
Data display primitives.
```tsx
<Dot tone="primary" />   // tone: primary | neutral | muted | destructive
```
`Dot` is a square — used for
latency (`fast`=primary, `medium`=neutral, `slow`=muted) and status.

---

## 10. Page-building pattern

Every interior page is the same skeleton:
```tsx
<div className="flex-1">
  <PageHeader title="…" subtitle="…" actions={…} />
  <Section size="tight">
    <Container>
      <Panel>…</Panel>
    </Container>
  </Section>
</div>
```

---

## 11. Do / Don't

**Do**
- Use `Container`, `Section`, `Panel`, `Tag`.
- Use `font-mono` for any number, ID, price, endpoint, or label.
- Separate sections with `divider` borders.
- Reach for `--primary` only for action/focus/active.

**Don't**
- Hand-roll a card (`rounded-lg border shadow-sm`) — use `Panel`.
- Use `rounded-lg`, `rounded-full`, or `rounded-[Npx]`.
- Introduce a new color (amber, green, slate…) — extend the token table instead.
- Use `shadow-sm/md/lg` on surfaces — surfaces are flat.
