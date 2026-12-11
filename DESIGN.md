---
name: ringcalc
description: A precise, multilingual calculator for Indian agri lending and land.
colors:
  primary: "#6756f5"
  neutral-background: "#0b0d1a"
  surface: "#10132a"
  ink: "#eef0ff"
  muted-ink: "#9aa0c7"
  field-fill: "color-mix(in srgb, #eef0ff 7%, transparent)"
  key-surface: "#22254a"
  function-surface: "#3b4078"
  answer-accent: "#42e2b8"
typography:
  display:
    fontFamily: '-apple-system, BlinkMacSystemFont, "Inter", "Noto Sans", "Noto Sans Devanagari", "Noto Sans Bengali", "Noto Sans Gurmukhi", "Noto Sans Gujarati", "Noto Sans Telugu", "Noto Sans Tamil", "Noto Sans Kannada", "Noto Sans Malayalam", "Noto Sans Oriya", "Noto Sans Arabic", "Noto Nastaliq Urdu", "Nirmala UI", "Segoe UI", "Mangal", "Vrinda", "Raavi", "Shruti", "Gautami", "Latha", "Tunga", "Kartika", system-ui, sans-serif'
    fontSize: "76px"
    fontWeight: 300
    lineHeight: normal
  body:
    fontFamily: '-apple-system, BlinkMacSystemFont, "Inter", "Noto Sans", "Noto Sans Devanagari", "Noto Sans Bengali", "Noto Sans Gurmukhi", "Noto Sans Gujarati", "Noto Sans Telugu", "Noto Sans Tamil", "Noto Sans Kannada", "Noto Sans Malayalam", "Noto Sans Oriya", "Noto Sans Arabic", "Noto Nastaliq Urdu", "Nirmala UI", "Segoe UI", "Mangal", "Vrinda", "Raavi", "Shruti", "Gautami", "Latha", "Tunga", "Kartika", system-ui, sans-serif'
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.4
  field-label:
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.3
  field-value:
    fontSize: "19px"
    fontWeight: 500
    lineHeight: 1.3
rounded:
  control: "12px"
  action: "14px"
  key: "999px"
  frame: "52px"
  sheet: "18px"
spacing:
  compact: "8px"
  field: "10px"
  section: "14px"
  page: "16px"
components:
  primary-button:
    backgroundColor: "{colors.primary}"
    textColor: "#ffffff"
    rounded: "{rounded.action}"
    height: "48px"
  number-input:
    backgroundColor: "{colors.field-fill}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    height: "48px"
  calculator-key:
    backgroundColor: "{colors.key-surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.key}"
    size: "1:1"
---

# Design System: ringcalc

## Overview

**Creative North Star: "Native Precision"**

The calculator feels familiar and tactile: a sculpted device surface, soft ambient light, rounded controls, and an uncluttered reading order. Its depth comes from theme-colored illumination and layered materials rather than decorative cards. The interface remains an operational tool: arithmetic and measurements lead, ornament stays quiet.

Use the platform's native sans where available, with bundled Inter and script-specific fallbacks so every language shares one typographic system. Keep the calculator's established rounded keypad and metallic number wheels as recognizable signatures.

**Key Characteristics:**
- Soft radial light, layered surfaces, and a theme-matched edge around the desktop calculator.
- Native-first shared font stack with offline fallbacks for Indian scripts.
- Pill-shaped keypad, softly rounded form controls, and consistent paired fields.
- Seven selectable themes; Midnight is the first-run default.

## Colors

The Midnight theme pairs deep indigo surfaces with violet operations and a mint result accent; the other themes carry their own coordinated palette.

### Primary
- **Indigo action** (#6756f5): Primary actions and the Midnight theme's operation controls.
- **Mint result** (#42e2b8): Equals and result emphasis.

### Neutral
- **Midnight ground** (#0b0d1a): Page background.
- **Indigo shell** (#10132a): Calculator face.
- **Soft white** (#eef0ff): Primary text and key labels.
- **Muted lavender** (#9aa0c7): Secondary labels.
- **Numeric key** (#22254a): Main keypad surface.
- **Function key** (#3b4078): Secondary keypad surface.

### Named Rules
**The Theme Family Rule.** Keep all seven themes available and preserve clear foreground contrast within each palette.

## Typography

**Display Font:** Native system sans, bundled Inter, and script-aware fallbacks.
**Body Font:** The same shared stack, preserving a consistent voice across languages and themes.
**Label Font:** The shared stack with smaller size and lighter weight; figures use tabular numerals.

### Hierarchy
- **Display** (300, 76px): Right-aligned calculation and result.
- **Body** (400, 16px, 1.4): Explanations and general interface text.
- **Field label** (400, 13px, 1.3): Form labels with room to wrap.
- **Field value** (500, 19px, 1.3): Entered amounts and measurements.

### Named Rules
**The One Stack Rule.** Use the same native-first, script-aware sans stack throughout the app; do not assign a separate face to a theme.

## Layout

The calculator sits in a centered, 440px-wide desktop frame and uses the full available width on phones, with safe-area padding. Its toolbar, right-aligned display, and four-column keypad keep the familiar calculator hierarchy.

Finance, Agri, and Appraise use equal paired fields with consistent labels and 48px controls. Three-value rows reflow to two columns on narrow screens, then one column below 350px. Results remain visually distinct from editable inputs.

## Elevation & Depth

Soft gradients, an ambient theme-colored shadow, and a light-catching bezel make the desktop surface feel dimensional. Key highlights and themed shadows add restrained tactile feedback. Sheets use a translucent theme surface with a soft lift; focus outlines remain crisp and visible.

### Named Rules
**The Soft Depth Rule.** Use light and shadow to distinguish the calculator, controls, and overlays; avoid harsh, flat separations.

## Shapes

The desktop frame has 52px corners, keypad keys are capsules, and form controls use 12px corners. Appraise actions and result panels use slightly larger rounded corners. Keep touch targets generous and shapes consistent within each component family.

## Components

### Buttons and Keypad
- **Keypad:** Capsule keys in a regular grid, with subtle top sheen; operators use the theme accent and equals uses the result accent.
- **Primary actions:** Theme-colored fill, rounded corners, and at least 48px height.
- **Secondary actions:** Soft themed fill, subtle edge, and the same control height.
- **Focus:** Visible operation-color outline.

### Inputs and Fields
- **Style:** Soft theme fill, light outline, 12px radius, and at least 48px height.
- **Pairing:** Equal-width fields with a consistent inter-field gap and aligned label rows.
- **Wheel:** The metallic number wheel remains an interactive control inside the field, not a decorative layer.

### Navigation
- **Toolbar:** Mode and digit settings share one capsule between history and settings controls.
- **Tabs:** Segmented, rounded controls with a clearly filled selected state.
- **Mobile:** Use the screen as the device; remove only the decorative outer bezel.

## Do's and Don'ts

### Do:
- **Do** keep the same script-aware font stack across themes and support the documented languages.
- **Do** preserve the seven themes, RTL layout, offline use, and metallic number wheels.
- **Do** align paired fields and keep form controls large enough for touch.
- **Do** use the display and keypad as the visual focus of Basic mode.

### Don't:
- **Don't** load fonts over the network or use a different font family for each theme.
- **Don't** let gradients, glow, or shadows reduce text or control contrast.
- **Don't** reintroduce a device frame around the phone interface.
- **Don't** turn each field or section into a separate card.
