# Spec Delta

## Purpose

Define un contrato transversal para que la interfaz web de RATIO sea legible, operable y consistente en teclado, móvil, zoom, temas claro/oscuro y preferencias de movimiento reducido.

## ADDED Requirements

### Requirement: Interactive controls expose visible keyboard focus

All interactive controls SHALL expose a visible focus indicator when reached by keyboard, with sufficient contrast against the surrounding surface, and SHALL remain visible when overlays or sticky regions are present.

#### Scenario: User tabs through a form
- **WHEN** a user moves through links, buttons, inputs, selects or textareas using Tab or Shift+Tab
- **THEN** the currently focused control has a visible indicator and the focus order follows the visual reading order

#### Scenario: User focuses a control near an overlay
- **WHEN** keyboard focus moves to a control near a modal, autocomplete, sticky header or sticky footer
- **THEN** the focused control remains at least partially visible and the overlay does not hide its focus indicator

### Requirement: Functional text and states meet contrast targets

Functional text SHALL meet a minimum contrast ratio of 4.5:1 against its active surface, large text SHALL meet 3:1, and non-text controls or state indicators SHALL meet 3:1 when they convey meaning.

#### Scenario: User reads secondary content in light theme
- **WHEN** a user views helper text, metadata, navigation, badges, errors or success messages on a light surface
- **THEN** the text and state indicator remain distinguishable without relying on color alone

#### Scenario: User switches to dark theme
- **WHEN** a user switches the interface to dark theme
- **THEN** content, borders, focus indicators and functional states remain distinguishable and satisfy the same applicable contrast thresholds

### Requirement: Content remains readable across viewport and zoom sizes

The interface SHALL preserve readable hierarchy, wrapping and operability at 375 px viewport width, tablet and desktop widths, landscape orientation, and 200% zoom without clipping essential content or introducing accidental horizontal scrolling.

#### Scenario: User opens the dashboard on a small phone
- **WHEN** the viewport is 375 px wide
- **THEN** primary content fits the viewport, controls remain operable, body text remains readable, and dense data has a usable mobile presentation

#### Scenario: User zooms the page
- **WHEN** the user zooms the page to 200%
- **THEN** headings, forms, tables, dialogs and actions reflow or scroll intentionally without hiding essential labels or actions

### Requirement: Mobile navigation avoids duplicate and overlapping controls

The mobile dashboard header SHALL not render duplicate destination links that are already available in the navigation drawer, and SHALL preserve a compact current-location context without overlapping the page content.

#### Scenario: User opens the dashboard on mobile
- **WHEN** the viewport is below the mobile navigation breakpoint
- **THEN** the header contains the menu trigger and essential global actions without duplicate institution links or overlapping navigation elements

#### Scenario: User navigates to a nested institution page on mobile
- **WHEN** the user is on an institution or catalog detail route
- **THEN** the full breadcrumb is replaced by a compact return/context treatment and the current page heading remains available

### Requirement: Dense institution data has a mobile card representation

Institution associations SHALL provide a card or disclosure representation on narrow viewports that preserves selection, active context, identity, location, SNIES and actions without requiring accidental horizontal scrolling.

#### Scenario: User views associated institutions on a phone
- **WHEN** the viewport is 375 px or another narrow mobile width
- **THEN** each institution remains inside the viewport, its essential fields are readable, and selection/actions remain operable with touch and keyboard

### Requirement: Collapsed navigation remains discoverable

The collapsed sidebar SHALL use a consistent semantic icon family, preserve a visible brand anchor, and provide a tooltip or equivalent accessible name for every icon-only destination.

#### Scenario: User collapses the sidebar
- **WHEN** the user activates the collapse control
- **THEN** the sidebar shows the RATIO brand mark, semantic icons, visible focus states and discoverable labels on hover or keyboard focus without clipped menu text

### Requirement: Forms communicate labels, errors and recovery

Form controls SHALL have persistent labels, loading and disabled states SHALL be distinguishable, and validation feedback SHALL be associated with the relevant field and include a recovery action or instruction when an operation fails.

#### Scenario: Form submission has validation errors
- **WHEN** a user submits a form with one or more invalid fields
- **THEN** each invalid field exposes a specific message associated with it, and a multi-error form provides a focusable summary or focuses the first invalid field

#### Scenario: Async operation fails or times out
- **WHEN** a save, sync, connection or submit operation fails or times out
- **THEN** the interface announces the failure without stealing focus and exposes a clear retry, edit or recovery action

### Requirement: Composite controls support keyboard semantics

Autocomplete, listbox, dialogs, expandable navigation and other composite controls SHALL expose their selected, expanded, active and modal states to assistive technology and SHALL provide keyboard alternatives for pointer interactions.

#### Scenario: User searches institutions with keyboard
- **WHEN** a user focuses the institution autocomplete and presses ArrowDown, ArrowUp, Enter or Escape
- **THEN** options can be navigated, the active option is announced, selection is applied predictably, and the list can be dismissed without a pointer

#### Scenario: User opens a dialog or expandable navigation item
- **WHEN** a user opens a dialog or toggles expandable navigation by keyboard
- **THEN** the control exposes its state, focus moves into the relevant context when appropriate, and a documented close or escape route is available

### Requirement: Motion respects user preferences and does not obscure state

Non-essential motion SHALL be reduced or disabled when the user prefers reduced motion, and interaction feedback SHALL not depend on animation completion or cause layout shifts that obscure content.

#### Scenario: User enables reduced motion
- **WHEN** `prefers-reduced-motion: reduce` is active or the application reduced-motion preference is enabled
- **THEN** flip cards, tooltips, spinners, hover transitions and route effects use a reduced or non-animated presentation while the state remains understandable

### Requirement: OpenSpec UI changes include UI/UX review

Any OpenSpec change that affects interface structure, styling, interaction, accessibility or responsive behavior SHALL run the `ui-ux-pro-max` review before proposal, implementation and verification are considered complete.

#### Scenario: Agent proposes a UI-affecting change
- **WHEN** an OpenSpec proposal touches a UI component, page, style token, interaction or accessibility behavior
- **THEN** the proposal records the relevant `ui-ux-pro-max` guidance and includes UI/UX acceptance criteria and validation tasks

#### Scenario: Agent verifies a UI-affecting change
- **WHEN** an OpenSpec change affecting UI is verified or archived
- **THEN** verification includes the applicable `ui-ux-pro-max` checklist, contrast/focus checks and responsive or reduced-motion evidence
