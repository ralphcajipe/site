# Feature Map

Shared vocabulary for humans and AI agents describing what exists in `https://ralphcajipe.github.io/site/` and how to prove it works.

## Pages

| Page | Path | Purpose |
| :--- | :--- | :--- |
| Home | `index.html` | Profile, social links, career timeline, useful projects grid, featured writing, research |
| C++ & Rust Projects | `cpp-rust-projects.html` | Detailed cards for C++, Rust, Node.js, Python, and AI/ML projects with back navigation to Home |

## User Flows & Expected States

- **Profile & Social Links (`index.html`)**: Avatar, name, tagline, LinkedIn, GitHub, and Email links open cleanly with `rel="noopener noreferrer"`.
- **Career Timeline (`index.html`)**: Chronological entries from 2018 to present with visible logos and readable copy in both light and dark modes.
- **Useful Projects Grid (`index.html`)**: Six `.project-card` entries in a responsive `.projects-grid` with GitHub links and legible `useful projects` heading in both light and dark modes.
- **Page Navigation**: `C++ & Rust Projects ->` button navigates to `cpp-rust-projects.html`; breadcrumb navigates back to `index.html`.
- **Projects Detail Grid (`cpp-rust-projects.html`)**: Five `.project-card` entries with CSS gradient banners (`.card-banner-*`), language badges, pointer icons, and external links.
- **Featured Writing & Research (`index.html`)**: Medium blog links and 2023 ResearchGate publication entry.
- **Theme Adaptation**: `js/theme.js` toggles `body.dark-mode` automatically from `prefers-color-scheme: dark`.

## Proof That a Change Works

1. `node scripts/check.mjs` exits `0`.
2. `node scripts/verify-server.mjs --smoke` exits `0` (all pages and local assets return HTTP `200` with expected MIME types).
3. In a browser against `node scripts/verify-server.mjs`:
   - Zero console errors and zero 404 network requests.
   - Light mode and dark mode both have legible text and icons (especially `useful projects` heading and Email icon).
   - Desktop and mobile viewports render without horizontal overflow or broken images.
