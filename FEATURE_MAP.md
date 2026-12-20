# Feature Map

Shared vocabulary for humans and AI agents describing `https://ralphcajipe.github.io/site/` (Mr. Robot Kali Linux desktop with spring physics and classified dossier folders).

## Pages

| Workspace | Path | Purpose |
| :--- | :--- | :--- |
| `1` (home) | `index.html` | `100vh` Kali desktop with **only `QTerminal` open on load**, custom hand-drawn cartoon avatar, exact role line, left dock, and toggleable windows (`shipped/`, `log.txt`, `notes.md`) |
| `2` (systems) | `cpp-rust-projects.html` | Companion `systems/` classified dossier archive for C++, Rust, Node.js, and AI systems work |
| Fallback | `404.html` | Branded Kali `QTerminal` 404 page linking back to `~` and `~/systems` |

## Interactive Flows & Guardrails

- **Classified Dossier Folders (`shipped/` & `systems/`)**: Minimal pitch-black monochrome SVG emblem folder grid inspired by the *Batman v Superman* LexCorp folder interface. Clicking any folder morphs smoothly (via `js/physics.js`) into an inline dossier viewer showing the **full uncropped image**, `FILE_ID`, `STATUS`, tags, 1-line brief, and verified link. `Escape` steps back to the grid before closing the window.
- **3-Tier Adaptive OS Shell (`data-shell="mobile|tablet|desktop"`)**:
  - **Phone (`<= 640px`)**: `100dvh` single-app shell with fixed bottom thumb dock (`safe-area-inset-bottom`), 2-column dossiers, `16px` iOS-safe input, zero desktop `_ □ ×` / drag / resize chrome.
  - **Tablet (`641px - 1024px`)**: `100dvh` single-app full-stage pane with `74px` left touch rail (`>= 48px` targets), 3-column dossiers, zero cramped floating drag/resize.
  - **Desktop (`>= 1025px` to 4K)**: Full multi-window drag, rubber-band bounds, left/right/top edge snapping, corner resize, and Kali controls.
- **Window Physics, Snap & Resize (`js/desktop.js` + `js/physics.js`)**: Pure `requestAnimationFrame` harmonic oscillator (zero CSS `ease`/`cubic-bezier` via `no-fixed-easing`).
- **Interactive `QTerminal`**: Supports chained `&&` commands, `Tab` autocomplete, `ArrowUp`/`ArrowDown` history, `Ctrl+L` clear, `neofetch`, `whoami`, `cat about.txt`, `ls`, `shipped`, `systems`, `log`, `notes`, `theme dark|light`, `github`, `linkedin`, `email` (`[REDACTED]`), and `clear`.
- **Privacy**: `UTC` clock (no timezone leak), location and email `[REDACTED]`, enforced by `no-pii-leak` in `scripts/check.mjs`.

## Proof That a Change Works

1. `node scripts/check.mjs` exits `0` (`no-fixed-easing`, `no-pii-leak`, `no-comments`, balanced `<div>`, local asset checks).
2. `node scripts/verify-server.mjs --smoke` exits `0`.
3. Browser check at `http://127.0.0.1:8080`:
   - `shipped/` and `systems/` render clean pitch-black emblem folder grids.
   - Clicking **ROAMER**, **Video Lens**, or **Colorizer** shows the full uncropped image inside the dossier viewer.
   - Clicking **MoreInLaw** opens `https://moreinlaw.net/get`.
   - `Escape` steps back from dossier to grid, then closes the window.
