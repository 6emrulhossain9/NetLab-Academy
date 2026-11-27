# Reference Analysis: `designed-to-scale.vercel.app` → NETLAB ACADEMY

## 1. Visual Identity & Design Language
Inspected live at `https://designed-to-scale.vercel.app/` (1440×900 desktop & 390×844 mobile, light and dark themes).

- **Aesthetic**: Warm tactile paper-and-ink engineering workbench ("technical sketchbook meets precision manual").
- **Typography**: `JetBrains Mono` (weights 400, 500, 600, 700, 800) used globally across headings, UI labels, diagrams, and explanatory prose, giving a unified, unmistakable technical-manual texture with tabular numbers.
- **Light Theme Tokens**:
  - Desk / Outer Canvas (`--paper`): `#f4ebe0`
  - Elevated Sheet (`--sheet`): `#f9f2e8`
  - Isometric Stage (`--stage`): `#faf3e9`
  - Cards (`--card`): `#f8f0e6`
  - Hairline Dividers (`--line`): `#ddd3c5`, Strong (`--line-strong`): `#c6bbac`
  - Primary Ink (`--ink`): `#1d1b18`, Secondary (`--ink-2`): `#34302b`
  - Muted Ink (`--muted`): `#6f6961`, Subtle (`--muted-2`): `#8b847a`
  - Active Sage Accent (`--green`): `#cfe3b2`, Hover (`--green-2`): `#b2d491`, Signal (`--green-3`): `#7fc278`
  - Key Idea Callout (`--violet`): `#e7ddf5`
  - Warm Amber Tag (`--amber`): `#f6e6c9`, Coral Problem Tag (`--coral`): `#f8d5cf`
  - Signature Tactile Pop Shadow (`--pop-shadow`): `1.5px 2.5px 0 var(--drop)` with `1.5px solid var(--ink)` border on active tabs, active lessons, and primary buttons.
- **Dark Theme Tokens** (`data-theme="dark"`):
  - Outer Canvas (`--paper`): `#211e1a`
  - Sheet (`--sheet`): `#28241f`, Stage: `#292520`, Cards: `#26231e`
  - Ink (`--ink`): `#efe6d6`, Muted: `#a3998b`
  - Active Sage (`--green`): `#3f4c2b`, Violet: `#493563`, Drop shadow: `#050403`

## 2. Layout Architecture (1440×900 Desktop)
A full-viewport (`100dvh`) 3-column workbench under a fixed-height top bar:
1. **Top Bar (`56px`)**:
   - Left: Custom node-link brand mark + wordmark with sage-green highlighter swatch behind the second word (`NetLab` + highlighted `Academy`).
   - Center-left: 4 primary mode buttons (`Learn`, `Practice`, `Net Lab`, `Toolkit`). Active mode gets sage fill + crisp ink outline + tactile offset shadow. (Note: On the reference site, Practice / Design Lab / Cheatsheets showed "coming soon" toasts; NetLab Academy implements all four as complete interactive workspaces.)
   - Right: Global command search bar (`Search lessons & protocols… [Ctrl K]`), AI Tutor toggle, and Theme switcher (Moon/Sun).
2. **Left Sidebar (`248px`)**:
   - Header: `Course` + total lesson count.
   - Collapsible module tree with distinct colored folder icons (`00. Fundamentals` through `10. Troubleshooting`) and `completed/total` counters.
   - Active lesson button highlighted with sage green + ink border + offset shadow.
   - Pinned bottom `PROGRESS X / Y >` accordion that expands to show per-module completion bars.
3. **Center Main Sheet (`1fr`, rounded `14px` paper sheet)**:
   - **Lesson Header**: Module breadcrumb (`00. Fundamentals / Lesson 1 of 3`), bold H1 title, right-aligned metadata badges (`duration`, `level`, `steps`), and concise subtitle.
   - **Interactive Isometric Stage (`flex: 1`)**:
     - Soft isometric diamond grid background fading cleanly toward edges.
     - Top-left live telemetry metric strip (5 compact stat cards updating per step).
     - Top-right stage toolbar (`Replay`, `Pause`, Speed, Packet Inspector).
     - Animated isometric SVG scene with crisp dark ink outlines, 3D isometric bases, floating capsule labels, and animated packet travel paths.
     - Bottom-left color-coded legend (`request`, `response`, `handshake`).
   - **Lesson Timeline (`IN THIS LESSON` / `Step X of N`)**:
     - Horizontal numbered stepper nodes joined by a subtle hairline rule, clickable for instant step navigation.
4. **Right Guide Rail (`340px`)**:
   - **Step Guide Card (`flex: 1`)**:
     - Header: `STEP X / N` + semantic category tag (`PROBLEM`, `CONCEPT`, `PROTOCOL`, `LAB`, `QUIZ`).
     - Step heading, concise prose with inline code chips, `KEY IDEA` lavender box, `WHAT CHANGED` diff list, and interactive Knowledge Check on recap steps.
     - Bottom navigation: `← Back` + tactile sage `Next: <Step> →` + keyboard shortcut hint (`← → step · R replay · Space pause`).
   - **Objectives Card (`YOU'LL LEARN`)**:
     - Checkable learning objectives, prerequisites, and RFC/IEEE references.

## 3. Interaction & Responsive Behavior
- Keyboard shortcuts: `ArrowLeft` / `ArrowRight` step navigation, `R` replay animation, `Space` pause/resume, `Ctrl/Cmd + K` global search modal, `Escape` close dialogs.
- Hash / state routing so direct lesson URLs and reload persistence work seamlessly.
- Responsive breakpoints:
  - Desktop (`>= 1180px`): Full 3-column `100dvh` workbench.
  - Tablet (`860px–1179px`): Collapsible sidebar drawer + 2-column sheet & right rail.
  - Mobile (`< 860px`): Sticky topbar with menu toggle, vertical stack (sheet → guide → objectives) with fixed bottom step navigation bar.
