# DESIGN.md — Project: Mark-Series Tactical Interface (STARK-OS)

**Version:** 1.0.0  
**Target Platforms:** Web, Desktop, Mobile  
**Theme:** Dark Mode Only (Warm-Dark Tactical Editorial)  
**Inspiration:** Claude Dark Mode (Surface & Ergonomics) × J.A.R.V.I.S. / F.R.I.D.A.Y. / E.D.I.T.H. (Spatial Clarity, Micro-Telemetry, & Cognitive Speed)

---

## 1. Design Philosophy: "Quiet Intelligence"

If Tony Stark built a multi-platform operating system meant to be stared at for 14 hours straight inside a dimly lit workshop, it would **not** look like a flashy movie prop covered in blinding `#00FFFF` neon. It would prioritize **cognitive endurance, instantaneous scannability, and mechanical precision**.

This design system merges two worlds:
1. **Ergonomic Warm-Dark Foundation:** Inspired by Claude's dark mode, surfaces use low-glare warm charcoal (`#262624`–`#1D1D1B`) and soft off-white text (`#F0EEE6`) to eliminate halation and eye fatigue.
2. **Tactical Telemetry & Precision:** Inspired by Stark AI HUDs, information is structured using crisp `1px` hairlines, tabular monospace readouts, micro-labels, and deliberate blue/crimson semantic accents.

### Core Principles
* **Signal Over Noise:** Everything on screen must serve a functional purpose. Decorations are replaced by structural alignment and subtle telemetry (status dots, timestamps, latency, version tags).
* **Calm by Default, Urgent by Exception:** The interface rests in quiet charcoal and soft cream. Arc Blue indicates intelligence and active state; Crimson Alert is strictly reserved for critical overrides, destructive actions, or high-priority armor/system warnings.
* **Fluid Modularity:** Components snap together like Mark armor plating—scaling seamlessly from a compact mobile viewport to an ultrawide desktop command center.

---

## 2. Color System

All colors are calibrated for Dark Mode only. Pure black (`#000000`) and pure white (`#FFFFFF`) are strictly prohibited for primary UI surfaces and body copy.

### 2.1 Surface Hierarchy (Warm Charcoal)
Layers are separated by subtle luminance shifts and crisp `1px` borders rather than heavy drop shadows.

| Token | Hex | Usage |
| :--- | :--- | :--- |
| `--bg-void` | `#161614` | Deepest recess, terminal backgrounds, media backdrops |
| `--bg-sidebar` | `#1D1D1B` | Sidebars, navigation rails, secondary docks |
| `--bg-canvas` | `#262624` | Primary workspace / application background |
| `--bg-elevated` | `#2E2E2B` | Cards, panels, floating command palettes, modals |
| `--bg-interactive` | `#383834` | Hover states, active list items, secondary button fills |

### 2.2 Borders & Structural Hairlines
Used to create the signature schematic/blueprint feel of a Stark interface.

| Token | Hex / Value | Usage |
| :--- | :--- | :--- |
| `--border-subtle` | `rgba(240, 238, 230, 0.08)` | Panel dividers, subtle card outlines, table rows |
| `--border-default` | `rgba(240, 238, 230, 0.14)` | Input fields, default buttons, inactive containers |
| `--border-strong` | `rgba(240, 238, 230, 0.28)` | Active containers, focused cards, modal frames |

### 2.3 Typography Colors

| Token | Hex | Usage |
| :--- | :--- | :--- |
| `--text-primary` | `#F0EEE6` | Headings, body copy, primary values |
| `--text-secondary` | `#A8A59D` | Descriptions, labels, secondary navigation |
| `--text-muted` | `#75726A` | Placeholders, disabled text, micro-telemetry metadata |

### 2.4 Tactical Accents (Arc Blue & Crimson Mark)

#### Primary Accent: Arc Blue (Intelligence, Focus, Active Telemetry)
*Evokes the Arc Reactor core and J.A.R.V.I.S./F.R.I.D.A.Y. holographic projections, desaturated slightly for comfortable long-term viewing on warm charcoal.*

| Token | Hex | Usage |
| :--- | :--- | :--- |
| `--accent-blue` | `#58A6FF` | Primary actions, active links, focus rings, AI cursor |
| `--accent-blue-hover` | `#79B8FF` | Hover state for primary blue elements |
| `--accent-blue-soft` | `rgba(88, 166, 255, 0.12)` | Active tab backgrounds, selected badges, subtle glows |
| `--accent-blue-border` | `rgba(88, 166, 255, 0.35)` | Active module borders, AI processing frames |

#### Secondary Accent: Stark Crimson (Override, Alert, Critical System)
*Used sparingly (less than 5% of any viewport) to echo the Mark suit armor plating and provide unmistakable urgency.*

| Token | Hex | Usage |
| :--- | :--- | :--- |
| `--accent-red` | `#D9534F` | Destructive actions, critical alerts, offline/error states |
| `--accent-red-hover` | `#E56B67` | Hover state for critical controls |
| `--accent-red-soft` | `rgba(217, 83, 79, 0.12)` | Warning banners, critical status badges |
| `--accent-red-border` | `rgba(217, 83, 79, 0.35)` | Error input borders, override confirmation frames |

#### Supporting Functional Status
| Token | Hex | Usage |
| :--- | :--- | :--- |
| `--status-optimal` | `#5CB88A` | System nominal, connected, task complete |
| `--status-caution` | `#E0A458` | Standby, degraded performance, warning |

---

## 3. Typography

A dual-font strategy separates **human reading** from **machine telemetry**.

* **Primary UI / Reading Font (`--font-sans`):** `Inter`, `Geist`, or `-apple-system, BlinkMacSystemFont`
* **Telemetry / Code / Data Font (`--font-mono`):** `JetBrains Mono`, `Geist Mono`, or `SF Mono`

### Type Scale & Rules
| Role | Font | Size | Weight | Tracking | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Display / Hero** | Sans | `28px` – `32px` | `500` | `-0.02em` | Calm, crisp, never overly bold |
| **Section Heading** | Sans | `18px` – `20px` | `500` | `-0.01em` | Clean hierarchy |
| **Body Copy** | Sans | `14px` – `15px` | `400` | `0em` | Line height `1.6` for reading comfort |
| **UI Label / Nav** | Sans | `13px` | `500` | `0em` | Crisp interactive elements |
| **HUD Micro-Label** | Mono | `10px` – `11px` | `500` | `+0.08em` | **UPPERCASE** (e.g., `SYS.STATUS`, `LATENCY: 12MS`) |
| **Data / Readout** | Mono | `12px` – `13px` | `400` | `0em` | **Always use `font-variant-numeric: tabular-nums;`** |

---

## 4. Layout, Spacing & Geometry

### 4.1 Spacing Grid
Strict **4px base grid** (`4px`, `8px`, `12px`, `16px`, `24px`, `32px`, `48px`). Dense data tables use `8px`/`12px` padding; primary conversational or canvas areas breathe with `24px`–`32px` padding.

### 4.2 Geometry & Border Radius
Unlike overly bubbly consumer apps, Mark-series interfaces feature **tight, machined corners**.
* **Buttons / Inputs / Badges:** `6px`
* **Cards / Panels / Modules:** `8px` – `10px`
* **Modals / Command Palettes:** `12px`
* **Status Dots / Avatars:** `9999px` (full circle)

### 4.3 Multi-Platform Shell Architecture
* **Desktop (Command Center):** Collapsible left navigation rail (`240px`, `--bg-sidebar`), flexible central workspace (`--bg-canvas`), and an optional right-side contextual telemetry/inspector drawer (`320px`).
* **Web (Responsive Workspace):** Transitions smoothly from 3-column desktop to 2-column tablet, with the inspector drawer converting to a slide-over sheet.
* **Mobile (Field Unit):** Single-column focus on `--bg-canvas`, pinned bottom tactical action bar (`--bg-sidebar` with top `1px` hairline), and swipeable command drawers. Thumb-friendly minimum hit target of `44px × 44px`.

---

## 5. Signature UI Components & Patterns

### 5.1 Tactical Panels (Cards)
* Background: `--bg-elevated`
* Border: `1px solid --border-subtle`
* Optional Header Bar: Compact top strip containing a **HUD Micro-Label** on the left and a status indicator or action icon on the right.

### 5.2 Buttons
* **Primary (Execute):** `--accent-blue` fill (or `--accent-blue-soft` with `--accent-blue-border` and `--accent-blue` text for a sleeker HUD feel). Text is `#161614` if solid blue.
* **Secondary (Utility):** Transparent or `--bg-elevated` fill with `1px solid --border-default` and `--text-primary` text.
* **Critical (Override / Abort):** `--accent-red-soft` fill, `1px solid --accent-red-border`, `--accent-red` text. Transitions to solid `--accent-red` on hover/confirmation.

### 5.3 Input & Command Bar (The "J.A.R.V.I.S. Prompt")
* Central, high-precision input container anchored with `1px solid --border-default`.
* On focus, the border shifts smoothly to `--accent-blue-border` with a subtle ambient ring (`0 0 0 3px rgba(88, 166, 255, 0.10)`).
* Keyboard shortcut badges rendered in Monospace (`⌘K`, `ENTER`, `ESC`).

### 5.4 Live Telemetry & Status Indicators
* **Nominal Dot:** `6px` circle in `--status-optimal`.
* **AI Processing Pulse:** Subtle horizontal shimmer line or pulsing `--accent-blue` ring (calm breathing cycle: `2.4s ease-in-out`).
* **Alert Pulse:** `--accent-red` dot with a crisp opacity pulse reserved strictly for unresolved critical errors.

---

## 6. Motion & Micro-Interactions

Motion should feel like **precision servos and holographic optics**—fast, damped, and zero bounce.

* **Easing Curve:** `cubic-bezier(0.16, 1, 0.3, 1)` (swift departure, silky deceleration).
* **Durations:**
  * Hover / Micro-state: `120ms`
  * Panel / Drawer slide: `220ms`
  * Modal / Command Palette mount: `180ms`
* **Tactical Transitions:** Use subtle `opacity` + `translateY(4px)` or `scale(0.98)` entrances. Never use exaggerated elastic bounces.

---

## 7. Ready-to-Use CSS Variables

Copy and paste directly into your global stylesheet (`globals.css` / `tokens.css`) across Web, Electron, or React Native Web projects.

```css
:root {
  /* Surfaces (Warm Charcoal) */
  --bg-void: #161614;
  --bg-sidebar: #1D1D1B;
  --bg-canvas: #262624;
  --bg-elevated: #2E2E2B;
  --bg-interactive: #383834;

  /* Borders */
  --border-subtle: rgba(240, 238, 230, 0.08);
  --border-default: rgba(240, 238, 230, 0.14);
  --border-strong: rgba(240, 238, 230, 0.28);

  /* Typography */
  --text-primary: #F0EEE6;
  --text-secondary: #A8A59D;
  --text-muted: #75726A;

  /* Arc Blue (Primary Accent) */
  --accent-blue: #58A6FF;
  --accent-blue-hover: #79B8FF;
  --accent-blue-soft: rgba(88, 166, 255, 0.12);
  --accent-blue-border: rgba(88, 166, 255, 0.35);

  /* Stark Crimson (Secondary / Alert Accent) */
  --accent-red: #D9534F;
  --accent-red-hover: #E56B67;
  --accent-red-soft: rgba(217, 83, 79, 0.12);
  --accent-red-border: rgba(217, 83, 79, 0.35);

  /* Functional Status */
  --status-optimal: #5CB88A;
  --status-caution: #E0A458;

  /* Fonts */
  --font-sans: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  --font-mono: 'JetBrains Mono', 'SF Mono', 'Fira Code', monospace;

  /* Geometry */
  --radius-sm: 6px;
  --radius-md: 8px;
  --radius-lg: 12px;
  --ease-stark: cubic-bezier(0.16, 1, 0.3, 1);
}

/* Base Reset */
body {
  background-color: var(--bg-canvas);
  color: var(--text-primary);
  font-family: var(--font-sans);
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

.hud-label {
  font-family: var(--font-mono);
  font-size: 11px;
  font-weight: 500;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--text-muted);
}

.telemetry-value {
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
}
```