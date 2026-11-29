---
name: Time Contour
description: A restrained personal workspace with graphite surfaces, cobalt actions, and tabular time.
colors:
  dark-bg: '#101216'
  dark-shell: '#14171c'
  dark-surface: '#1a1e25'
  dark-surface-raised: '#20252d'
  dark-surface-inset: '#11151a'
  dark-text: '#eef0f4'
  dark-secondary: '#b4bdca'
  dark-muted: '#9aa6b7'
  dark-line: '#303640'
  dark-control-border: '#67758a'
  dark-accent: '#7aabff'
  accent-solid: '#326be1'
  dark-accent-hover: '#2b62da'
  dark-accent-soft: '#202f49'
  dark-danger: '#f5a297'
  dark-danger-bg: '#33201f'
  dark-warning: '#e7c18a'
  dark-warning-bg: '#31291f'
  dark-brand-green: '#58bb8b'
  brand-light: '#b8e28b'
  dark-brand-dark: '#379f75'
  light-bg: '#eaeef3'
  light-shell: '#f7f8fa'
  light-surface: '#ffffff'
  light-surface-raised: '#f0f3f7'
  light-surface-inset: '#f7f9fc'
  light-text: '#202731'
  light-secondary: '#465365'
  light-muted: '#5e6b7e'
  light-line: '#d9e0e9'
  light-control-border: '#909cab'
  light-accent: '#285dc7'
  light-accent-hover: '#2557bc'
  light-accent-soft: '#e9effd'
  light-danger: '#a63f32'
  light-danger-bg: '#fff1ee'
  light-warning: '#805e27'
  light-warning-bg: '#fff6e6'
  light-brand-green: '#13704d'
  light-brand-dark: '#07543a'
  white: 'white'
  clock-face: '#253d6c'
  clock-text: '#f2f6ff'
  auth-dark-panel: 'rgb(26 30 39 / 80%)'
  auth-dark-input: 'rgb(14 18 26 / 64%)'
  auth-dark-muted: '#b0bbca'
  auth-dark-line: 'rgb(187 204 235 / 19%)'
  auth-dark-control: '#697b96'
  auth-dark-accent: '#91baff'
  auth-primary: '#326ce6'
  auth-dark-danger: '#ffb4a8'
  auth-dark-danger-bg: '#382326'
  auth-light-bg: '#e8edf5'
  auth-light-panel: 'rgb(255 255 255 / 77%)'
  auth-light-input: 'rgb(255 255 255 / 72%)'
  auth-light-muted: '#536174'
  auth-light-line: 'rgb(60 80 115 / 20%)'
  auth-light-control: '#8c9bb0'
  auth-light-danger: '#a23930'
  auth-light-danger-bg: '#fff0ed'
typography:
  headline:
    fontFamily: 'Inter, Segoe UI, sans-serif'
    fontSize: 'clamp(25px, 2.4vw, 32px)'
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: '-0.035em'
  title:
    fontFamily: 'Inter, Segoe UI, sans-serif'
    fontSize: '15px'
    fontWeight: 600
    letterSpacing: '-0.02em'
  body:
    fontFamily: 'Inter, Segoe UI, sans-serif'
    fontSize: '13px'
    lineHeight: 1.65
  label:
    fontFamily: 'Inter, Segoe UI, sans-serif'
    fontSize: '12px'
    fontWeight: 500
  clock:
    fontFamily: 'SFMono-Regular, Consolas, Liberation Mono, monospace'
    fontSize: 'clamp(40px, 4.5vw, 58px)'
    lineHeight: 1.3
    letterSpacing: '-0.04em'
  auth-headline:
    fontFamily: 'Segoe UI, sans-serif'
    fontSize: '26px'
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: '-0.025em'
rounded:
  segmented-option: '4px'
  input: '6px'
  control: '7px'
  notice: '8px'
  avatar: '9px'
  toast: '10px'
  panel: '12px'
  shell: '14px'
  auth-panel: '18px'
spacing:
  icon: '8px'
  field-inline: '12px'
  notice-inline: '16px'
  mobile-gutter: '20px'
  panel-gap: '22px'
  panel: '24px'
  profile: '27px'
  desktop-gutter: '30px'
  page-top: '32px'
components:
  button-primary:
    backgroundColor: '{colors.accent-solid}'
    textColor: '{colors.white}'
    rounded: '{rounded.control}'
    padding: '10px 15px'
  button-primary-hover-dark:
    backgroundColor: '{colors.dark-accent-hover}'
  button-primary-hover-light:
    backgroundColor: '{colors.light-accent-hover}'
  button-secondary-dark:
    backgroundColor: '{colors.dark-surface-raised}'
    textColor: '{colors.dark-text}'
    rounded: '{rounded.control}'
    padding: '10px 15px'
  button-secondary-light:
    backgroundColor: '{colors.light-surface-raised}'
    textColor: '{colors.light-text}'
    rounded: '{rounded.control}'
    padding: '10px 15px'
  input-dark:
    backgroundColor: '{colors.dark-surface-inset}'
    textColor: '{colors.dark-text}'
    rounded: '{rounded.input}'
    padding: '0 12px'
    height: '43px'
  panel-dark:
    backgroundColor: '{colors.dark-surface}'
    textColor: '{colors.dark-text}'
    rounded: '{rounded.panel}'
  auth-panel-dark:
    backgroundColor: '{colors.auth-dark-panel}'
    textColor: '{colors.dark-text}'
    rounded: '{rounded.auth-panel}'
---

# Design System: Time Contour

## Overview

The visual direction is the user's selected Nightdesk reference: graphite slabs, fine borders, cobalt actions, and tabular numbers, with equivalent light and dark themes. The workspace is compact and practical: navigation, profile data, a real local clock, and clearly marked unfinished work areas. The existing green logo remains the identity anchor; it is not replaced by a new symbol or illustration.

This document records the implemented system by reading source. Its normative frontend values come from `src/styles/_tokens.scss`, with component geometry in the adjacent SCSS partials. The related Keycloak theme lives in `../time-contour-backend/docker/keycloak/themes/time-contour/login/resources/scss/time-contour.scss`. Its frosted form treatment is intentionally distinct from the opaque application panels.

Key characteristics:

- Opaque, bordered application surfaces with restrained corner rounding.
- Cobalt action and selection states; green remains in the existing logo and the explicitly chosen loader.
- Compact sans-serif interface copy and monospaced time/date details.
- A responsive sidebar that becomes a native modal navigation drawer.
- Source-based documentation; browser visual signoff remains outstanding. Browser automation was unavailable and a sandboxed Chrome attempt failed, so this document makes no screenshot or rendered-layout verification claim.

## Colors

### Primary

Use `accent-solid` for primary button fills with white text in both application themes. The theme-specific accent is brighter for dark-mode links, focus outlines, and selected navigation; use the light-mode accent on pale surfaces. Do not substitute the bright dark-mode link accent for the primary button fill.

The clock keeps its fixed blue face and pale text across both themes. This is a component-specific emphasis, not an additional global accent.

### Neutral

The palette follows background, shell, surface, raised surface, and inset surface roles. Hairline separators use the line role; editable controls use the stronger control-border role. Primary text, secondary text, and muted text have distinct tokens in both themes. Switch roles together via the root `data-theme` attribute rather than overriding individual component colors.

Danger and warning pairs support inline notices. The logo uses the brand-green, brand-light, and brand-dark roles; the light theme deliberately darkens two green fills. Brand-light retains its value.

The Keycloak theme has its own `--auth-*` token namespace. Its dark background/text match the corresponding application values, while its light background, translucent panels, input fills, borders, and primary button differ. Preserve those actual distinctions instead of assuming the two origins share one token file.

**The Role Pair Rule.** Use each text role with its intended theme surface. A light-mode value is not a substitute for a missing dark-mode token.

## Typography

The application requests Inter, then Segoe UI, then the generic sans-serif fallback. The source declares a stack; it does not guarantee that Inter is installed or downloaded. Keycloak uses Segoe UI and sans-serif. Time and small date metadata use the system monospace stack stored in `--mono`, with tabular numerals where implemented.

- Page headings use the headline role; mobile page headings become (27px).
- Section headings use the title role; smaller subsection headings are (13px).
- Body and field copy commonly use (12–14px); muted metadata and navigation details use (10–12px).
- Labels are mixed case. Do not introduce an uppercase display-label system.
- The clock is the large numeric element; preserve tabular spacing and the clock role's negative tracking.
- Names and emails wrap where presented as page content; narrow sidebar account text uses ellipsis.

## Layout

The desktop shell is centered, capped at (1800px), inset (16px) from each viewport edge, and uses a (232px) sidebar with a flexible `minmax(0, 1fr)` content column. The topbar is (66px) high; default content padding is (32px 30px 0). Above (1500px), horizontal padding becomes (42px) and top padding (40px).

At or below (1050px), the sidebar narrows to (212px), content gutters become (24px), and the home overview stacks. The clock then places its face and date strip in two equal columns. At or below (760px), the shell fills the viewport, its outer border and radius disappear, the sidebar is hidden, and the topbar becomes (62px). Navigation uses a (280px), maximum (88vw), native dialog drawer. Content uses (27px 20px 0) padding. The drawer is modal on mobile; leaving the exact `max-width: 760px` media query closes it, including fractional widths above that boundary.

The home overview uses two columns with a (22px) gap. The profile uses a fluid main column and (255px) aside; the aside disappears at or below (1200px). At or below (560px), paired fields become one column, the clock becomes vertical again, and panel footers stack. At or below (380px), horizontal content padding is (16px) and topbar date metadata is hidden. The base document minimum width is (300px).

Compact density reduces navigation height from (43px) to (37px), page top padding, and selected profile-panel vertical padding. It is a deliberate preference, not a separate visual theme. Preserve flexible columns, overflow wrapping, and the horizontal tab strip to accommodate long Russian text.

## Elevation & Depth

Application panels are flat. Depth comes from opaque tonal layering and (1px) borders, not shadows or blur. The mobile dialog uses a dark backdrop; the fixed toast uses a raised surface and border. Do not introduce floating-card shadows across the workspace.

Keycloak is the exception: its centered form uses a translucent panel, (24px) backdrop blur, a broad shadow (`0 24px 80px rgb(0 0 0 / 14%)`), and a subtle inset highlight (`inset 0 1px 0 rgb(255 255 255 / 6%)`). Two restrained blue/purple radial background washes support the frosted treatment. Keep this material scoped to authentication.

## Shapes

Panels use the panel radius, controls the smaller control radius, and editable fields the input radius. The desktop shell is slightly softer than its child panels. Avatars are rounded squares, not circular portraits. Keycloak uses the larger auth-panel radius. Thin borders provide structure; avoid heavy outlines around every nested region. The existing logo geometry remains intact.

## Components

### Buttons

Primary buttons are compact, solid cobalt controls with white text, (40px) minimum height, (8px) icon gap, and the padding in the token frontmatter. At or below (560px), their minimum height is (43px). Secondary buttons use raised surfaces and line borders. Icon buttons are (38px) square with transparent rest backgrounds. Text buttons use the accent and an underline on supported fine-pointer hover.

State changes are quiet: primary backgrounds transition over (140ms ease); fine-pointer hover uses the theme's accent-hover. Disabled controls use (0.55) opacity and a waiting cursor. The shared focus-visible treatment is a (2px) accent outline offset by (4px). Preserve visible focus for keyboard operation.

### Inputs and profile fields

Application fields use visible labels, a (9px) label gap, inset fill, and (43px) height. Editable input borders are stronger than panel borders; read-only fields use the line role. Icon inputs reserve left space. Profile fields represent the existing read-only API contract; changing their visual treatment does not authorize adding a save action.

Displayed names, email, initials, and registration dates come from the backend profile endpoint on port 8080. Missing values retain explicit empty states. Never make a populated-looking design by introducing sample personal data or reading identity claims into the UI. Keycloak owns credential forms and account actions; the application uses its SDK and the project's explicit localStorage persistence policy.

### Navigation and preferences

Navigation uses muted text at rest and accent text, accent-soft fill, and a softly tinted border when active. Fine-pointer hover raises the surface. Mobile navigation uses native `dialog.showModal()`, closes on navigation and desktop resize, and restores focus to the visible menu button on close. Retain native Escape behavior and the skip link.

Profile tabs use a (2px) accent underline, not filled pills. The preference selector uses a bordered inset track with (3px) internal padding; its selected option uses a raised surface and primary text. Keep selection state separate from hover state.

### Panels, rows, and notices

Panels use the common surface, line border, and panel radius. Interior padding depends on purpose: overview (24px), profile (26px 27px), and workspace heading (23px 25px). Workspace rows use separators and restrained hover, with no fabricated activity metrics. Notices combine icon, text, and semantic surface pairs. The toast is fixed at the lower right, capped at (460px), with a border and no shadow.

### Nine-cell loader

The selected loader is the actual three-by-three ripple-cell pattern credited to [alexruix / fluffy-starfish-52](https://uiverse.io/alexruix/fluffy-starfish-52), not a spinner substitution. Full-size cells are (18px), spaced with (1px) margins and (3px) corners; the small form uses (5px) cells. A green-to-cyan nine-color sequence pulses over (1.5s ease), with delay classes in (100ms) steps. Under reduced motion the cells remain statically colored at (0.7) opacity. Preserve the accessible status wrapper and visually hidden loading label.

### Local clock

The implemented two-part clock combines a blue face with static orbital rings and a neutral date/timezone footer. The composition is inspired by [KSAplay / mean-dolphin-87](https://uiverse.io/KSAplay/mean-dolphin-87). It displays real browser-local time, not a product metric or an external data feed. Preserve the responsive horizontal/vertical rearrangement and tabular numeric typography.

### Keycloak forms

The form container is capped at (460px); desktop horizontal padding is (32px), reduced to (22px) at or below (560px). Inputs are at least (46px) and primary actions at least (44px) high. Keep field labels, required markers, errors, password visibility controls, and native Keycloak form semantics. Both wrapped login controls and direct user-profile inputs are styled. The frosted direction draws from [santhosh_2608 / evil-robin-98](https://uiverse.io/santhosh_2608/evil-robin-98), while the application shell follows the user's [Nightdesk public reference](https://uiverse.io/design/systems/nightdesk). Authentication theme preference is separate because Keycloak and the application use different origins.

## Do's and Don'ts

- **Do** use semantic theme roles and retain both light and dark mode.
- **Do** preserve the existing logo, honest missing-data states, visible keyboard focus, and reduced-motion behavior.
- **Do** keep the local clock's numerals tabular and label unfinished workspace sections plainly.
- **Do** keep source attribution and licensing details in `THIRD_PARTY_NOTICES.md` when extending a borrowed component.
- **Don't** copy gated design-kit assets or introduce new images for this direction.
- **Don't** spread authentication blur and shadows into opaque workspace panels.
- **Don't** use the dark link accent as a primary button background; it has a distinct role from the solid action token.
- **Don't** invent analytics, projects, tasks, activity, roles, or populated personal data to fill space.
- **Don't** treat build, lint, unit tests, or source review as browser visual approval.
