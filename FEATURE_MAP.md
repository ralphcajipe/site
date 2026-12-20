# Feature Map

Shared vocabulary for humans and AI agents describing `https://ralphcajipe.github.io/site/` (authentic `100vh` Kali Linux Xfce desktop with spring physics).

## Pages

| Workspace | Path | Purpose |
| :--- | :--- | :--- |
| `1` (home) | `index.html` | `100vh` Kali desktop with **only `QTerminal` open on load**, 3-line `neofetch` strip, left desktop icons, and toggleable windows (`shipped/`, `log.txt`, `notes.md`) |
| `2` (systems) | `cpp-rust-projects.html` | Companion `Thunar` window for C++, Rust, Node.js, and AI systems work |
| Fallback | `404.html` | Branded Kali `QTerminal` 404 page linking back to `~` and `~/systems` |

## Interactive Flows & Hardening

- **Top `xfce4-panel`**: `Applications` popover (`commandfor="app-menu" command="toggle-popover"`), workspace switcher (`1` / `2`), active window tabs, `eth0: up`, live 24-hour `PHT` clock (with UTC+8 fallback if `Intl.DateTimeFormat` fails).
- **Theme Sync**: `kali:theme-change` event keeps `Applications` menu `aria-pressed` and `QTerminal` `theme light|dark` commands synchronized.
- **Popover ARIA**: Native `toggle` event on `#app-menu` keeps `aria-expanded` accurate on Escape, click, or outside-click dismissal.
- **Spring Physics (`js/physics.js`)**: Pure `requestAnimationFrame` harmonic oscillator driving Spatial (`fast`, `default`, `slow`) and critically damped Effects (`fast`, `default`, `slow`) springs with zero CSS `ease`/`cubic-bezier` curves (`no-fixed-easing` rule in `scripts/check.mjs`).
- **Window Controls (`xfwm4`)**: Flat `_` (minimize), `□` (maximize/restore), `×` (close), `Escape` closes focused secondary window, focus restores to trigger button on close, explicit `state.isOpen` guard prevents close/reopen races, `hasPointerCapture` guards pointer release, and `window.resize` clamps windows inside the viewport.
- **Interactive `QTerminal`**: Supports `help`, `whoami`, `neofetch`, `ls`, `cat about.txt`, `cat log.txt`, `cat notes.md`, `shipped`, `systems`, `log`, `notes`, `theme dark`, `theme light`, `github`, `linkedin`, `email` (redacted), `clear`, **`Tab` autocomplete**, **`ArrowUp`/`ArrowDown` history**, and **`Ctrl+L` clear**.
- **Sound**: Intentionally disabled by default (zero autoplay audio).
- **Reduced Motion**: `prefers-reduced-motion: reduce` switches spatial springs to critically damped / instant transitions.

## Proof That a Change Works

1. `node scripts/check.mjs` exits `0` (checks `index.html`, `cpp-rust-projects.html`, `404.html`, including `no-fixed-easing`).
2. `node scripts/verify-server.mjs --smoke` exits `0`.
3. Browser check at `http://127.0.0.1:8080`:
   - Rapid open/close on `shipped/` never leaves a window stuck hidden.
   - Dragging near edge + resizing narrower clamps window inside viewport.
   - `theme light` in `QTerminal` updates `Kali-Light` `aria-pressed="true"` in `Applications`.
   - `404.html` renders cleanly and links back to `index.html`.
