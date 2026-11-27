---
name: "VeloCall Design System"
description: "A crisp, light-mode CRM Dialer & Call Recording design system inspired by Linear and Stripe clarity, featuring vibrant violet accents, soft lavender highlights, and high-contrast slate typography."
---

## Overview

VeloCall is a modern, light-mode mobile and tablet CRM Dialer & Call Recording application built for high-velocity sales and support teams. Inspired by the precision of Linear and Stripe, the interface prioritizes scannability, thumb-friendly ergonomics, and calm visual hierarchy. Pure white cards sit on a cool gray canvas separated by crisp hairline borders, with Vibrant Violet reserved strictly for primary actions, active navigation states, and selected disposition chips.

## Colors

The palette anchors on **Vibrant Violet** (`#7C3AED`) for primary actions and **Soft Lavender** (`#F3E8FF`) for selected states and active highlights. Surfaces use pure white (`#FFFFFF`) for elevated cards and modals over a soft cool gray (`#F9FAFB`) canvas, framed by subtle `#E5E7EB` borders. Typography relies on high-contrast dark slate (`#111827`) for headings and primary content, paired with muted gray (`#6B7280`) for metadata and timestamps.

- **Primary & Secondary:** Vibrant Violet (`#7C3AED`) drives primary CTAs, active tabs, and call triggers. Soft Lavender (`#F3E8FF`) provides calm active backgrounds paired with deep violet text (`#5A00C6`).
- **Surfaces & Borders:** Pure white (`#FFFFFF`) cards and bottom sheets float cleanly over `#F9FAFB` backgrounds, using `#E5E7EB` hairline borders instead of heavy shadows.
- **Semantic Status:** Emerald green (`#059669`), warm amber (`#F59E0B`), and crimson red (`#DC2626`) are reserved strictly for call connection states, callback reminders, recording indicators, and destructive/end-call actions.

```yaml
colors:
  vibrant-violet: "#7C3AED"
  soft-lavender: "#F3E8FF"
  success: "#059669"
  on-success: "#1C1C1C"
  success-container: "#ECFDF5"
  on-success-container: "#065F46"
  warning: "#F59E0B"
  on-warning: "#111827"
  warning-container: "#FEF3C7"
  on-warning-container: "#78350F"
  error: "#DC2626"
  on-error: "#FFFFFF"
  error-container: "#FEE2E2"
  on-error-container: "#991B1B"
  light:
    primary: "#7C3AED"
    on-primary: "#FFFFFF"
    primary-container: "#F3E8FF"
    on-primary-container: "#5A00C6"
    secondary: "#F3E8FF"
    on-secondary: "#5A00C6"
    surface: "#FFFFFF"
    surface-dim: "#F9FAFB"
    surface-container-low: "#F9FAFB"
    surface-container: "#F3F4F6"
    surface-container-high: "#E5E7EB"
    on-surface: "#111827"
    on-surface-variant: "#6B7280"
    outline: "#6B7280"
    outline-variant: "#E5E7EB"
  dark:
    primary: "#A476FF"
    on-primary: "#25005A"
    primary-container: "#3F008E"
    on-primary-container: "#F3E8FF"
    secondary: "#342E3E"
    on-secondary: "#E9DEF5"
    surface: "#111827"
    surface-dim: "#0B0F19"
    surface-container-low: "#1F2937"
    surface-container: "#374151"
    surface-container-high: "#4B5563"
    on-surface: "#F9FAFB"
    on-surface-variant: "#9CA3AF"
    outline: "#9CA3AF"
    outline-variant: "#374151"
```

## Typography

The system pairs **Plus Jakarta Sans** for crisp, geometric display and section headings with **Instrument Sans** for highly legible body copy, form labels, and metadata. **Source Code Pro** is used for call timers, phone numbers when monospaced alignment aids scanning, and audio scrubber timestamps, paired with `tabular-nums` on all numeric metrics.

```yaml
typography:
  display-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 44px
    letterSpacing: -0.75px
  display-lg-mobile:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 36px
    letterSpacing: -0.5px
  headline-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 32px
    letterSpacing: -0.3px
  headline-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: -0.2px
  title-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: -0.1px
  title-md:
    fontFamily: "Instrument Sans"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  title-sm:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Instrument Sans"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0.1px
  label-lg:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "Instrument Sans"
    fontSize: 11px
    fontWeight: 600
    lineHeight: 14px
    letterSpacing: 0.3px
  mono-md:
    fontFamily: "Source Code Pro"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "Source Code Pro"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

Mobile screens (`390px` viewport) use a single-column fluid grid with `16px` horizontal page margins, `12px`–`16px` vertical rhythm between cards, and a fixed `44px` minimum touch target on all interactive controls, buttons, and keypad keys. Tablet and large devices (`768px+`) switch to an adaptive shell featuring a collapsible left navigation rail, multi-column KPI grids, and a `40% / 60%` Master-Detail split view for Call Logs and Contact History.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  section: 32px
  page-margin: 16px
```

## Elevation & Depth

Depth is achieved through **frosted glassmorphism**—translucent surfaces (`bg-light-surface/75 backdrop-blur-md` for cards and `bg-light-surface/80 backdrop-blur-lg` for sticky headers, bottom navigation bars, and modal sheets) layered over a soft ambient lavender-to-cool-gray gradient canvas. Cards pair luminous hairline borders (`border-light-outline-variant/60`) with subtle ambient shadows (`shadow-sm` / `shadow-md`) so text remains crisp and high-contrast while preserving airy depth.

## Shapes

Cards, form inputs, and disposition containers use a consistent `12px` (`md`) corner radius. Pills, filter chips, outcome badges, and circular action buttons use `9999px` (`full`) for unmistakable tactile affordance.

```yaml
rounded:
  sm: 6px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  xl: 20px
  full: 9999px
```

## Motion & Micro-interaction

Interactions feel immediate and crisp like a native dialer. Button presses and chip selections respond within `100ms`, while bottom sheet modals and drawer transitions decelerate smoothly over `220ms`. Only the active call recording indicator uses a subtle pulse animation; all other UI elements remain calm and static until interacted with.

```yaml
motion:
  state-change:
    duration: 100ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

Copy is direct, concise, and action-oriented. Sentence case is used across headings, buttons, and outcome pills (e.g., "Upcoming callbacks", "Save disposition", "Tag this call"). Timestamps use clean 12-hour format (`6:00 PM`, `10:00 AM`) and call durations use `MM:SS` (`04:12`) with `tabular-nums` alignment.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Chip** → `@components/chip.html` — `chip-action`, `chip-input`, `chip-with-icon`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
