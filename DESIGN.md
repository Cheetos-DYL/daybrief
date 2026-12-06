---
version: alpha
name: Daybrief — Quiet Editorial Operations
description: A calm, task-first workday workspace with a shared visual language for the app and its future introduction page.
colors:
  primary: "#17262E"
  secondary: "#53636B"
  tertiary: "#285A73"
  neutral: "#F6F5F0"
  surface: "#FFFFFF"
  line: "#E6E5DF"
  selected: "#E9F1F3"
  success: "#3E6A59"
  warning: "#80571F"
  danger: "#A45445"
typography:
  display:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: 3.25rem
    fontWeight: 720
    lineHeight: 1.04
    letterSpacing: "-0.045em"
  page-title:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: 2rem
    fontWeight: 700
    lineHeight: 1.12
    letterSpacing: "-0.04em"
  section-title:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: 1.125rem
    fontWeight: 680
    lineHeight: 1.3
  body:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: 0.875rem
    fontWeight: 400
    lineHeight: 1.55
  caption:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: 0.75rem
    fontWeight: 450
    lineHeight: 1.4
rounded:
  sm: 4px
  md: 8px
  lg: 10px
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  base: 16px
  lg: 24px
  xl: 32px
  section: 56px
components:
  button-primary:
    backgroundColor: "{colors.tertiary}"
    textColor: "#FFFFFF"
    rounded: "{rounded.sm}"
    padding: 10px
  button-primary-hover:
    backgroundColor: "#214A60"
    textColor: "#FFFFFF"
    rounded: "{rounded.sm}"
    padding: 10px
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    rounded: "{rounded.sm}"
    padding: 10px
  selected-nav-item:
    backgroundColor: "{colors.selected}"
    textColor: "{colors.tertiary}"
    rounded: "{rounded.sm}"
    padding: 10px
  content-surface:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    rounded: "{rounded.md}"
    padding: 16px
  app-canvas:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.primary}"
    rounded: "0px"
    padding: 16px
  hairline-separator:
    backgroundColor: "{colors.line}"
    textColor: "{colors.primary}"
    rounded: "0px"
    padding: 1px
  status-success:
    backgroundColor: "#EDF4EF"
    textColor: "{colors.success}"
    rounded: "{rounded.sm}"
    padding: 8px
  status-warning:
    backgroundColor: "#F7F0E2"
    textColor: "{colors.warning}"
    rounded: "{rounded.sm}"
    padding: 8px
  status-danger:
    backgroundColor: "#F8EEEB"
    textColor: "{colors.danger}"
    rounded: "{rounded.sm}"
    padding: 8px
---

## Overview

**First visual pass applied to the operational app.** The product is an operational workspace, not a marketing dashboard: the screen should help someone decide what to do next. Use an editorial level of hierarchy and restraint, but keep app content compact and scan-friendly. The future public introduction page will share these tokens and brand elements while using a different composition suited to explaining the product.

## Colors

- **Primary (`#17262E`):** ink for headings, body text, and high-contrast controls.
- **Secondary (`#53636B`):** supporting text, never the only signal for a control state.
- **Tertiary (`#285A73`):** the single brand/action accent for primary actions, links, focus, and active navigation.
- **Neutral (`#F6F5F0`) and surface (`#FFFFFF`):** warm canvas and content surfaces.
- **Line (`#E6E5DF`):** hairlines and separators; prefer these over shadows for grouping.
- **Semantic colors:** success, warning, and danger are reserved for actual status, not decoration.

## Typography

Use one sans-serif family throughout the operational app. Create hierarchy through size, weight, and spacing rather than adding a second font just to look editorial. The introduction page may use the same display token at a larger size, but do not copy Gestalt AI’s exact font pairing or wordmark. Avoid repeated letter-spaced uppercase labels; keep a small label only when it provides necessary context not already stated by the heading.

## Layout

- **App — Operate:** preserve the existing sidebar and mobile bottom navigation. Make the day timeline and the messages requiring attention the dominant content. Show secondary counts inline or as a compact summary, not four equally weighted KPI cards. Use alignment and thin rules to group schedule rows and inbox items; use a filled surface only when it represents a genuinely separate working area.
- **Introduction page — Explain:** build later, after the app is restyled. Use one clear product statement, one real screenshot of the current app, a short explanation of schedule/inbox/meeting prep, and one primary route into the product. Do not invent testimonials, outcome metrics, or integrations that are not live.
- **Shared frame:** reuse the same wordmark, accent, type scale, button treatment, radii, and spacing. Keep navigation appropriate to the task: app navigation for operating; a small public-site menu for learning about the tool.
- **Responsive tests:** at 1440px, keep a readable content measure and a clear main/secondary relationship. At 375px, use the existing bottom navigation, stack content in priority order, and keep `scrollWidth <= clientWidth`.

## Elevation & Depth

Use surface contrast, whitespace, and hairline rules as the default. Shadows are reserved for transient overlays such as dialogs; do not add ambient glow, blurred gradients, or decorative depth behind the hero.

## Shapes

Use 4px for controls, 8px for grouped surfaces, and 10px only for the largest container. Do not put every item in its own rounded card. Keep controls rectangular enough to feel like a practical tool, not a stack of floating tiles.

## Components

- **Primary action:** one filled blue action per main view. Secondary actions are quiet or outlined.
- **Navigation:** selected state uses the pale blue surface plus the accent; do not rely on color alone.
- **Schedule:** use a timeline/rule and clear time, title, and attendee hierarchy. Avoid decorative icon tiles on every row.
- **Inbox:** sender, subject, and reply status form one compact row; keep previews readable rather than compressing them into an undersized column.
- **Briefing:** use a readable document layout with visible provenance. Label generated versus template/demo content honestly.
- **Cards/panels:** use only when the content has a distinct task or state; otherwise separate with spacing and rules.

## Do's and Don'ts

- Do give each view one primary task and a visible next action.
- Do make schedule and inbox priority follow the user's real work, not a generic set of equal widgets.
- Do keep demo/sample content and unsupported capability claims explicit.
- Do verify keyboard focus, readable contrast, touch targets, and reduced motion.
- Don't repeat a tiny all-caps eyebrow above every heading.
- Don't put every content group in a card or repeat four equal metric cards by default.
- Don't italicize one headline word, number sections decoratively, add glow behind the hero, or put an arrow on every link.
- Don't copy Gestalt AI's exact logo, text, illustration, or proprietary assets.

## Reference findings

The supplied site presents itself as an independent reference page about Gestalt AI and summarizes benchmark claims; it is not the design model's public API or an implementation guide.[1] Its own desktop homepage uses an asymmetric text/metrics-and-illustration hero, a large heading, a restrained warm background, deep ink, and a single vivid blue action color. These are observations from the rendered page, not instructions to copy its brand.[1]

The more actionable anti-slop rules come from Contra Labs' published benchmark material.[2]

The review rubric covers hierarchy, composition, spacing, whitespace, typography, color discipline, grouping, restraint, usability, credibility, and accessibility; the research write-up specifically calls out repeated micro-labels, decorative italic headline words, numbered sections, glow, arrows on every control, and card-everything layouts as recurring AI-looking patterns.[2][3]

The gallery exposes human and model outputs for real briefs.[4]

The NovaraAI case is a human designer reference, not a Gestalt output, and is only a separate example of a restrained editorial hero.[5]

## Evidence and limits

- Live Gestalt AI page capture: REA evidence `ev_a5abe2ee2494455cb3973ea0cf9e58556c6a584a51cc36cc9505308b3c4a43d2`.
- Capture included rendered screenshot, DOM, accessibility, URL, and history at 1440×960; completeness was reported as complete. Network bodies were not captured, and the evidence notes that event receipt order does not prove causal order. The visual analysis is limited to the public page and benchmark materials inspected; it does not establish how the model itself is trained or perform an independent benchmark.

## Sources

[1] https://gestaltai.org — Gestalt AI homepage
[2] https://contralabs.com/research/frontier-design-benchmark — Frontier Design benchmark report
[3] https://contralabs.com/frontierdesign/rubric — Frontier Design rubric and Slop Detector
[4] https://contralabs.com/frontierdesign/gallery — Frontier Design gallery
[5] https://contralabs.com/frontierdesign/jobs/novaraai — NovaraAI benchmark case
