# Feature Map

Shared vocabulary for humans and AI agents describing what exists in `https://ralphcajipe.github.io/site/` (Workstation XP shell) and how to prove it works.

## Pages

| Page | Path | XP Metaphor & Purpose |
| :--- | :--- | :--- |
| Home | `index.html` | `System Properties (ralph.sys)`, `Event Viewer` career log, `C:\Projects\Useful\` Explorer with Common Tasks pane, `writing.txt` Notepad, Research Publication Viewer |
| C++ & Rust Projects | `cpp-rust-projects.html` | `C:\Projects\Systems\` Explorer sub-window with `Back` / `Up` toolbar navigation, Common Tasks pane, `#ffffe1` notification balloon, and 5 project cards |

## User Flows & Expected States

- **System Properties (`index.html#system-properties`)**: Profile picture, name, tagline, stack specs, LinkedIn/GitHub/Email buttons (`rel="noopener noreferrer"`), and button to open `C:\Projects\Systems\`.
- **Event Viewer (`index.html#event-viewer`)**: Chronological 2018-Present log with DOST-ASTI Project ROAMER photo gallery and readable text across all 5 themes.
- **Useful Projects Explorer (`index.html#explorer-projects`)**: Left Common Tasks pane (`Project Tasks`, `Other Places`, `Details`) + 6 `.project-card` entries.
- **Notepad & Research (`index.html#notepad-writing`, `#research-help`)**: Dual XP windows for Medium links and the 2023 ResearchGate publication.
- **Taskbar & Start Menu (both pages)**: Fixed bottom taskbar with `start` button opening a two-column native popover (`commandfor="start-menu" command="toggle-popover"`), quick window pills, and live `PHT` (`Asia/Manila`) clock.
- **Display Properties Theme Switcher**: Start menu buttons switch between 5 authentic XP visual styles (`silver`, `royale`, `olive`, `zune`, `noir`), persist in `localStorage`, and update `aria-pressed`. `Log Off (Day/Night)` toggles `silver` vs `zune`. Default follows `prefers-color-scheme`.

## Proof That a Change Works

1. `node scripts/check.mjs` exits `0`.
2. `node scripts/verify-server.mjs --smoke` exits `0` (all pages and local assets return HTTP `200` with expected MIME types).
3. In a browser against `node scripts/verify-server.mjs`:
   - Zero console errors and zero 404 network requests.
   - Start Menu opens/closes cleanly via click, Escape, and outside click; theme switcher updates colors across every window.
   - Live `PHT` clock displays current Manila time.
   - Desktop (`1440x900`) and mobile (`390x844`) layouts render with zero horizontal overflow.
