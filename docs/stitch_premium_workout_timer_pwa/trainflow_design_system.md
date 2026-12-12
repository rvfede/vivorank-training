---
name: "TrainFlow — Obsidian & Electric Volt"
description: "Dark-first, high-contrast athletic design system for the TrainFlow mobile-first workout timer PWA."
---

## Overview

TrainFlow is a disciplined, distraction-free workout timer PWA built for use during active physical exercise. Its visual personality is **Obsidian & Electric Volt**: deep charcoal surfaces eliminate glare in gym and home environments, while razor-sharp electric volt accents and state-coded telemetry allow an athlete to recognize the current workout phase—preparation, active work, rest between sets, rest between exercises, pause, or completion—at a single glance from arm's length.

The design follows a **High-Contrast Athletic Minimalism** approach:
- **Zero visual clutter:** No SaaS dashboards, decorative gradients, or secondary metrics.
- **State-first hierarchy:** The countdown timer is always the largest element on screen during an active session, paired with distinct color, iconography, and Spanish text labels so color is never the sole indicator.
- **Large touch targets:** Every primary playback and navigation control meets or exceeds 48px–64px touch targets for reliable interaction with sweaty hands or mid-set fatigue.
- **Spanish-first copy:** All user-facing labels, states, and actions are authored in natural, concise Spanish.

## Colors

TrainFlow uses a dark-first palette anchored on deep obsidian charcoal (`#0D0F12`)—never pure `#000000`, preventing light-text halation—paired with stepped slate containers (`#15181E` → `#1B1F27` → `#252A34`).

- **Primary (`#C8FF00`):** Electric Volt. Reserved exclusively for active exercise states, primary calls to action (Iniciar rutina, Reanudar, Guardar), and active progress indicators.
- **Preparation (`#FFB800`):** Solar Amber. Signals the initial countdown before the first exercise begins.
- **Rest Between Sets (`#38BDF8`):** Signal Cyan. Signals recovery between sets of the same exercise.
- **Rest Between Exercises (`#2DD4BF`):** Recovery Teal. Signals transition and preview of the upcoming exercise.
- **Success (`#22C55E`):** Emerald. Reserved for completed workout summaries and saved-state confirmations.
- **Error (`#FF5C5C`):** Alert Coral. Reserved for validation errors, destructive confirmations (Eliminar rutina, Cancelar entrenamiento), and storage warnings.

```yaml
colors:
  primary: "#C8FF00"
  on-primary: "#161F00"
  primary-container: "#263300"
  on-primary-container: "#D9FF75"
  secondary: "#38BDF8"
  on-secondary: "#001E2C"
  secondary-container: "#0A3042"
  on-secondary-container: "#C4E7FF"
  tertiary: "#FFB800"
  on-tertiary: "#271900"
  tertiary-container: "#3D2900"
  on-tertiary-container: "#FFDEA8"
  rest-exercise: "#2DD4BF"
  on-rest-exercise: "#00201C"
  rest-exercise-container: "#09342F"
  on-rest-exercise-container: "#B2F5EA"
  success: "#22C55E"
  on-success: "#042611"
  success-container: "#0D3B1E"
  on-success-container: "#BBF7D0"
  error: "#FF5C5C"
  on-error: "#2D0002"
  error-container: "#4A0B0E"
  on-error-container: "#FFDAD7"
  surface: "#0D0F12"
  surface-dim: "#090B0E"
  surface-container-lowest: "#080A0C"
  surface-container-low: "#15181E"
  surface-container: "#1B1F27"
  surface-container-high: "#252A34"
  surface-container-highest: "#303642"
  on-surface: "#F1F3F7"
  on-surface-variant: "#A1A7B5"
  outline: "#757B88"
  outline-variant: "#2C323E"
  inverse-surface: "#F1F3F7"
  inverse-on-surface: "#15181E"
  scrim: "#000000"
```

## Typography

TrainFlow pairs three Google Fonts tuned for athletic clarity and tabular timer precision:
- **Red Hat Display** (`headline` / `display` / `timer`): Geometric sans-serif with strong, open numerals for screen titles and oversized countdowns.
- **Radio Canada Big** (`body` / `label`): Neo-grotesque sans-serif engineered for high legibility on small mobile viewports.
- **Red Hat Mono** (`mono`): Monospace family used for tabular durations, set counters, and phase telemetry (`tabular-nums`).

All timer and numeric readouts must apply `tabular-nums` so digits never jitter during 1-second ticks. Material Symbols Outlined is used for all icons (`24px` standard, `28px`–`32px` on primary workout controls).

```yaml
typography:
  timer-xl:
    fontFamily: "Red Hat Display"
    fontSize: 96px
    fontWeight: 800
    lineHeight: 96px
    letterSpacing: -2px
  timer-xl-mobile:
    fontFamily: "Red Hat Display"
    fontSize: 32px
    fontWeight: 800
    lineHeight: 36px
    letterSpacing: -0.5px
  display-lg:
    fontFamily: "Red Hat Display"
    fontSize: 40px
    fontWeight: 700
    lineHeight: 46px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Red Hat Display"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Red Hat Display"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 42px
    letterSpacing: -0.25px
  headline-lg-mobile:
    fontFamily: "Red Hat Display"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 30px
    letterSpacing: -0.2px
  headline-md:
    fontFamily: "Red Hat Display"
    fontSize: 20px
    fontWeight: 700
    lineHeight: 26px
    letterSpacing: -0.1px
  title-lg:
    fontFamily: "Red Hat Display"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  title-md:
    fontFamily: "Radio Canada Big"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Radio Canada Big"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Radio Canada Big"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Radio Canada Big"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Radio Canada Big"
    fontSize: 13px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.25px
  label-sm:
    fontFamily: "Radio Canada Big"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.5px
  mono-lg:
    fontFamily: "Red Hat Mono"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  mono-md:
    fontFamily: "Red Hat Mono"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
```

## Layout & Spacing

TrainFlow follows a **Mobile-First Fluid Grid** built on a strict **4px / 8px spatial rhythm**:
- **Mobile (`< 640px`, primary target `390px`):** Single-column layout with `20px` horizontal page margins (`page-margin`), `16px` card gaps (`gutter-md`), and generous vertical breathing room around the active timer.
- **Tablet (`640px – 1023px`):** Centered single-column container (`max-w-xl`) for active workout execution to preserve focal-point legibility; 2-column grid for routine cards on Inicio.
- **Desktop (`>= 1024px`):** Centered execution stage (`max-w-2xl`) for timer states; up to 3-column grid (`max-w-5xl`) for saved routines.
- **Touch targets:** All interactive buttons and rows maintain a minimum height of `48px`; primary workout controls use `56px`–`72px` targets.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 40px
  page-margin: 20px
```

## Elevation & Depth

TrainFlow uses **Tonal Layering** and **Crisp 1px Hairline Outlines** (`outline-variant`) rather than heavy drop shadows or frosted-glass blurs:
- **Level 0 (`surface` `#0D0F12`):** Base application canvas.
- **Level 1 (`surface-container-low` `#15181E`):** Routine cards, exercise list rows, and preference groups.
- **Level 2 (`surface-container` `#1B1F27`):** Active input fields, stepper controls, and next-activity preview cards.
- **Level 3 (`surface-container-high` `#252A34`):** Floating bottom action docks, pause overlays, and modal dialogs.
- **State containers:** Tinted containers (`primary-container`, `secondary-container`, `tertiary-container`, `rest-exercise-container`) highlight the active workout phase without harsh borders or neon glow blobs.

## Shapes

The shape language balances **industrial precision** on inputs and cards with **tactile pill geometry** on primary playback and action controls:
- **Inputs & steppers:** `md` (`12px`)
- **Routine & exercise cards:** `lg` (`16px`)
- **Featured hero / active media frames:** `xl` (`24px`)
- **Primary CTAs, phase pills, and circular playback buttons:** `full` (`9999px`)

```yaml
rounded:
  sm: 6px
  DEFAULT: 10px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Motion is crisp, immediate, and strictly functional. Nothing loops decoratively, and `prefers-reduced-motion` is respected across all transitions:
- **Interactive press / toggle:** `100ms` ease-out scale/opacity feedback so taps feel instantaneous mid-workout.
- **Phase transition:** `220ms` decelerating curve when shifting between Preparación, Ejercicio, and Descanso.
- **Overlay / sheet enter:** `250ms` cubic-bezier entrance for Pause and Confirmation dialogs.

```yaml
motion:
  state-change:
    duration: 100ms
    delay: 0ms
    timingFunction: ease-out
  phase-shift:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-enter:
    duration: 250ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone:** Direct, calm, encouraging without hype or exclamation-mark clutter.
- **Language:** 100% Spanish across every visible label, button, state badge, and empty state.
- **Capitalisation:** Sentence case for headings, buttons, and body copy (`Iniciar rutina`, `Descanso entre series`, `Agregar ejercicio`); uppercase reserved only for compact state badges (`EJERCICIO`, `PREPARACIÓN`, `PAUSADO`).
- **Action labels:** Verb-first, outcome-specific (`Guardar rutina`, `Reanudar entrenamiento`, `Repetir rutina`, `Eliminar rutina`), never generic `Aceptar` or `OK`.
- **Units & Time:** Durations use `MM:SS` (`11:10`) for totals and countdowns, and `s` (`30 s`, `15 s`) for configuration values.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
