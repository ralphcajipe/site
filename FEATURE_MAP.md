# Feature Map

Shared vocabulary for humans and AI agents describing `https://ralphcajipe.github.io/site/` (Kali Linux Xfce desktop interface) and how to prove it works.

## Pages

| Page | Path | Kali Desktop Metaphor |
| :--- | :--- | :--- |
| Home (`1: home`) | `index.html` | `QTerminal` (`whoami && cat about.txt`), `journalctl --unit=career.service`, `Thunar` (`~/projects/featured`), `ls ~/certifications`, `writing.md` (Mousepad), `research_2023.pdf` (Atril) |
| Systems (`2: systems`) | `cpp-rust-projects.html` | `Thunar` (`~/projects/systems`) with `Back` / `Up` toolbar navigation and 5 systems & AI project cards |

## User Flows & Expected States

- **Top `xfce4-panel` (both pages)**: Fixed top bar with `Applications` popover menu (`commandfor="app-menu" command="toggle-popover"`), workspace switcher (`1: home`, `2: systems`), section jump links, `eth0: up`, and live `PHT` (`Asia/Manila`) 24-hour clock.
- **Theme Switcher (`Kali-Dark` / `Kali-Light`)**: Inside `Applications` menu; defaults to `Kali-Dark`, persists in `localStorage`, updates `aria-pressed`.
- **QTerminal (`index.html#terminal-whoami`)**: Monochrome portrait (`images/profile-bw.png`), two-line Kali Zsh prompt, verbatim About statement, role/stack/location specs, and external links.
- **Career Log (`index.html#experience-log`)**: All 7 verified LinkedIn roles (`MoreInLaw`, `Paynamics`, `DOST-ASTI` + ROAMER gallery, `Invisible Hand Inc.`, `GDSC FEU Tech`, `Omdena`, `AIA Philippines`) plus 2 degrees (`FEU Tech`, `WUP`).
- **Thunar Featured Projects (`index.html#thunar-projects`)**: Places sidebar + 7 project cards (including `Ginhawa AI`).
- **Certifications (`index.html#certifications`)**: 10 verified credentials linked directly to certificate URLs.
- **Mousepad & Atril (`index.html#writing-research`)**: Dual windows for Medium writing and 2023 ResearchGate paper.

## Proof That a Change Works

1. `node scripts/check.mjs` exits `0`.
2. `node scripts/verify-server.mjs --smoke` exits `0` (all pages and local assets return HTTP `200` with expected MIME types).
3. Browser check against `node scripts/verify-server.mjs`:
   - Zero console errors and zero 404 network requests.
   - `Applications` menu opens/closes cleanly via click, Escape, and outside click.
   - Both `Kali-Dark` and `Kali-Light` render legibly on desktop (`1440x900`) and mobile (`390x844`).
