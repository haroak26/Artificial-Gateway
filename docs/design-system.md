# Design System

Flat, sharp, engineered UI with square corners, 1px hairline borders, and orange accent.

## Principles

1. **Square corners** — Default radius `0`. Exceptions: chips/badges use `2px` (`rounded-xs`). Never `rounded-lg`, `rounded-full`.
2. **Lines, not shadows** — Surfaces separated by `border-border` (1px). Shadows reserved for floating layers only (`shadow-overlay`).
3. **One accent** — Orange (`--primary`) for primary buttons, focus rings, active nav. Everything else neutral.
4. **Mono carries data** — Numbers, IDs, model names, code in JetBrains Mono (`font-mono`). Body text in Inter (`font-sans`).
5. **4px rhythm** — All spacing on Tailwind's 4px scale. Use `Section` and `Container` components.

## Color Tokens

| Token | Light | Dark | Usage |
|---|---|---|---|
| `--background` | `0 0% 100%` | `240 6% 5%` | Page background |
| `--foreground` | `240 10% 3.5%` | `0 0% 96%` | Primary text |
| `--card` | `0 0% 100%` | `240 6% 7%` | Panel / card surfaces |
| `--primary` | `16 90% 50%` | `16 95% 58%` | Accent (orange) |
| `--border` | `240 5% 88%` | `240 4% 15%` | Hairline borders |
| `--border-strong` | `240 6% 78%` | `240 4% 26%` | Emphasized rules |
| `--muted` | `240 5% 96%` | `240 5% 14%` | Inset backgrounds |
| `--muted-foreground` | `240 4% 44%` | `240 5% 52%` | Secondary text |
| `--destructive` | `0 72% 42%` | `0 62% 40%` | Errors only |

## Components

Source: `client/src/components/system/`

### `Container`

Page gutter + centering:
- `default` — max-w-5xl
- `narrow` — max-w-3xl  
- `wide` — max-w-7xl

### `Section`

Vertical rhythm with optional dividers:
- `size`: `tight` | `sm` | `default` | `lg`
- `divider`: `top` | `bottom` | `both`

### `PageHeader`

Bordered top banner for interior pages. Props: `eyebrow`, `title`, `subtitle`, `back`, `actions`.

### `Panel` / `PanelBody`

Square bordered card (replaces hand-rolled cards).

### `Tag`

Mono chip, 2px radius. Variants: `default`, `outline`, `solid`.

### `CodeWindow`

Syntax-highlighted code display with title bar and copy action.

### `Dot`

Square status indicator. Tones: `primary`, `neutral`, `muted`, `destructive`.
