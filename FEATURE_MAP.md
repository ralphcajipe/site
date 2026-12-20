# Feature Map

Shared vocabulary for humans and AI agents describing `https://ralphcajipe.github.io/site/` (authentic `100vh` Kali Linux Xfce desktop with spring physics).

## Pages

| Workspace | Path | Purpose |
| :--- | :--- | :--- |
| `1` (home) | `index.html` | `100vh` Kali desktop with **only `QTerminal` open on load**, left desktop icons, and toggleable windows (`shipped/`, `log.txt`, `notes.md`) |
| `2` (systems) | `cpp-rust-projects.html` | Companion `Thunar` window for C++, Rust, Node.js, and AI systems work |

## Interactive Flows

- **Top `xfce4-panel`**: `Applications` popover (`commandfor="app-menu" command="toggle-popover"`), workspace switcher (`1` / `2`), active window tabs, `eth0: up`, live 24-hour `PHT` clock.
- **Spring Physics (`js/physics.js`)**: Pure `requestAnimationFrame` harmonic oscillator driving Spatial (`fast`, `default`, `slow`) and critically damped Effects (`fast`, `default`, `slow`) springs with zero CSS `ease`/`cubic-bezier` curves (`no-fixed-easing` rule in `scripts/check.mjs`).
- **Window Controls (`xfwm4`)**: Flat `_` (minimize), `□` (maximize/restore FLIP), `×` (close), plus title-bar pointer dragging with release velocity conservation.
- **Tactile Press & Neighbor Nudge**: Desktop icons and panel tabs compress via `spatial.fast` and nudge adjacent siblings on press.
- **Interactive `QTerminal`**: Supports `help`, `whoami`, `ls`, `shipped`, `systems`, `log`, `notes`, `theme dark`, `theme light`, `github`, `linkedin`, `email`, and `clear`.
- **Reduced Motion**: `prefers-reduced-motion: reduce` switches spatial springs to critically damped / instant transitions.

## Proof That a Change Works

1. `node scripts/check.mjs` exits `0` (including `no-fixed-easing`).
2. `node scripts/verify-server.mjs --smoke` exits `0`.
3. Browser check at `http://127.0.0.1:8080`:
   - Landing screen shows clean Kali desktop + icons + **only 1 focused `QTerminal` window**.
   - Dragging a window title bar conserves momentum smoothly on release.
   - Clicking `shipped`, `log.txt`, `notes.md`, or typing commands in `QTerminal` opens windows smoothly; `_`, `□`, `×` work cleanly.
   - Zero console errors, zero 404s, crisp desktop (`1440x900`) and mobile (`390x844`) layouts.
