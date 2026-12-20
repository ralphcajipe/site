import { physics, createSpringValue } from './physics.js';

const windows = new Map();
let zCounter = 20;
let activeWindowId = null;

function getShellMode() {
    if (window.innerWidth <= 640) {
        return 'mobile';
    }
    if (window.innerWidth <= 1024) {
        return 'tablet';
    }
    return 'desktop';
}

function isSingleAppShell() {
    return getShellMode() !== 'desktop';
}

function syncShellAttribute() {
    document.documentElement.setAttribute('data-shell', getShellMode());
}

function isMobileViewport() {
    return isSingleAppShell();
}

syncShellAttribute();

const TOP_BAR_HEIGHT = 28;
const DOCK_WIDTH = 68;
const EDGE_MARGIN = 12;
const SNAP_EDGE_LEFT = DOCK_WIDTH + 28;
const SNAP_EDGE_RIGHT = 28;
const SNAP_EDGE_TOP = TOP_BAR_HEIGHT + 18;
const MIN_WIN_WIDTH = 360;
const MIN_WIN_HEIGHT = 240;

const snapPreview = document.getElementById('snap-preview');

function setSnapPreview(zone) {
    if (!snapPreview) {
        return;
    }
    snapPreview.classList.remove('is-snap-left', 'is-snap-right', 'is-snap-top');
    if (!zone) {
        snapPreview.hidden = true;
        return;
    }
    snapPreview.classList.add(`is-snap-${zone}`);
    snapPreview.hidden = false;
}

function detectSnapZone(clientX, clientY) {
    if (isMobileViewport()) {
        return null;
    }
    if (clientY <= SNAP_EDGE_TOP) {
        return 'top';
    }
    if (clientX <= SNAP_EDGE_LEFT) {
        return 'left';
    }
    if (clientX >= window.innerWidth - SNAP_EDGE_RIGHT) {
        return 'right';
    }
    return null;
}

function clearSnapClasses(state) {
    state.snap = null;
    state.maximized = false;
    state.el.classList.remove('is-maximized', 'is-snapped-left', 'is-snapped-right');
    const maxBtn = state.el.querySelector('[data-max-window]');
    if (maxBtn) {
        maxBtn.setAttribute('aria-label', 'Maximize');
    }
}

function applySnapState(state, zone) {
    clearSnapClasses(state);
    state.springX.setImmediate(0);
    state.springY.setImmediate(0);
    state.el.style.width = '';
    state.el.style.height = '';
    if (zone === 'top') {
        state.maximized = true;
        state.snap = 'top';
        state.el.classList.add('is-maximized');
        const maxBtn = state.el.querySelector('[data-max-window]');
        if (maxBtn) {
            maxBtn.setAttribute('aria-label', 'Restore');
        }
    } else if (zone === 'left') {
        state.snap = 'left';
        state.el.classList.add('is-snapped-left');
    } else if (zone === 'right') {
        state.snap = 'right';
        state.el.classList.add('is-snapped-right');
    }
    state.springScale.setImmediate(0.97);
    state.springScale.to(1, { preset: physics.spatial.default });
    focusWindow(state.el);
}

function getBounds(el) {
    const winW = el ? el.offsetWidth : 0;
    const winH = el ? el.offsetHeight : 0;
    const stageCenterX = DOCK_WIDTH + (window.innerWidth - DOCK_WIDTH) / 2;
    const stageCenterY = TOP_BAR_HEIGHT + (window.innerHeight - TOP_BAR_HEIGHT) / 2;
    const halfW = winW / 2;
    const halfH = winH / 2;
    const minX = DOCK_WIDTH + EDGE_MARGIN + halfW - stageCenterX;
    const maxX = window.innerWidth - EDGE_MARGIN - halfW - stageCenterX;
    const minY = TOP_BAR_HEIGHT + EDGE_MARGIN + halfH - stageCenterY;
    const maxY = window.innerHeight - EDGE_MARGIN - halfH - stageCenterY;
    return {
        minX: Math.min(minX, 0),
        maxX: Math.max(maxX, 0),
        minY: Math.min(minY, 0),
        maxY: Math.max(maxY, 0),
    };
}

function rubberBand(value, min, max) {
    if (value < min) {
        return min - (min - value) * 0.22;
    }
    if (value > max) {
        return max + (value - max) * 0.22;
    }
    return value;
}

function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
}

function focusWindow(win) {
    zCounter += 1;
    win.style.zIndex = String(zCounter);
    activeWindowId = win.id;
    for (const entry of windows.values()) {
        entry.el.classList.toggle('is-focused', entry.el === win);
    }
    updatePanelTabs();
}

function updatePanelTabs() {
    const pills = document.querySelectorAll('[data-panel-window]');
    for (const pill of pills) {
        const id = pill.getAttribute('data-panel-window');
        const entry = windows.get(id);
        if (!entry) {
            continue;
        }
        const visible = entry.isOpen && !entry.minimized;
        pill.classList.toggle('is-open', visible);
        pill.classList.toggle('is-focused', visible && entry.el.classList.contains('is-focused'));
    }

    document.querySelectorAll('[data-dock-window]').forEach((item) => {
        const id = item.getAttribute('data-dock-window');
        const isCurrent = id === activeWindowId;
        item.classList.toggle('is-active', isCurrent);
        if (isCurrent) {
            item.setAttribute('aria-current', 'page');
        } else {
            item.removeAttribute('aria-current');
        }
    });

    document.querySelectorAll('.desktop-icon[data-open-window]').forEach((icon) => {
        const id = icon.getAttribute('data-open-window');
        icon.classList.toggle('is-active', id === activeWindowId);
    });
}

function restoreFocusAfterClose(closedId) {
    const trigger = document.querySelector(`.desktop-icon[data-open-window="${closedId}"]`)
        || document.querySelector(`.panel-task[data-panel-window="${closedId}"]`)
        || document.getElementById('apps-trigger');
    if (trigger && typeof trigger.focus === 'function') {
        trigger.focus();
    }
}

function setupWindow(el) {
    const id = el.id;
    const state = {
        el,
        isOpen: !el.hidden,
        minimized: false,
        maximized: false,
        snap: null,
        customW: null,
        customH: null,
        x: 0,
        y: 0,
        scale: 1,
        springX: null,
        springY: null,
        springScale: null,
        springOpacity: null,
    };

    function applyTransform() {
        el.style.transform = `translate3d(${state.x.toFixed(2)}px, ${state.y.toFixed(2)}px, 0) scale(${state.scale.toFixed(4)})`;
    }

    state.springX = createSpringValue(0, physics.spatial.slow, true, (v) => {
        state.x = v;
        applyTransform();
    });
    state.springY = createSpringValue(0, physics.spatial.slow, true, (v) => {
        state.y = v;
        applyTransform();
    });
    state.springScale = createSpringValue(1, physics.spatial.default, true, (v) => {
        state.scale = v;
        applyTransform();
    });
    state.springOpacity = createSpringValue(1, physics.effects.default, false, (v) => {
        el.style.opacity = v.toFixed(4);
    });

    windows.set(id, state);

    el.addEventListener('pointerdown', () => focusWindow(el));

    const titlebar = el.querySelector('.xfwm-titlebar');
    if (titlebar) {
        let dragging = false;
        let pointerId = null;
        let startX = 0;
        let startY = 0;
        let originX = 0;
        let originY = 0;
        let activeZone = null;
        let samples = [];

        titlebar.addEventListener('dblclick', (event) => {
            if (event.target.closest('button') || isMobileViewport()) {
                return;
            }
            toggleMaximizeWindow(id);
        });

        titlebar.addEventListener('pointerdown', (event) => {
            if (event.target.closest('button') || isMobileViewport()) {
                return;
            }
            if (state.maximized || state.snap) {
                clearSnapClasses(state);
                if (state.customW) {
                    state.el.style.width = `${state.customW}px`;
                }
                if (state.customH) {
                    state.el.style.height = `${state.customH}px`;
                }
                state.springX.setImmediate(0);
                state.springY.setImmediate(0);
            }
            dragging = true;
            activeZone = null;
            pointerId = event.pointerId;
            startX = event.clientX;
            startY = event.clientY;
            originX = state.x;
            originY = state.y;
            samples = [{ x: event.clientX, y: event.clientY, t: performance.now() }];
            try {
                titlebar.setPointerCapture(pointerId);
            } catch (err) {
                pointerId = null;
            }
            focusWindow(el);
        });

        titlebar.addEventListener('pointermove', (event) => {
            if (!dragging || (pointerId !== null && event.pointerId !== pointerId)) {
                return;
            }
            const rawX = originX + (event.clientX - startX);
            const rawY = originY + (event.clientY - startY);
            activeZone = detectSnapZone(event.clientX, event.clientY);
            setSnapPreview(activeZone);
            const bounds = getBounds(el);
            const nextX = rubberBand(rawX, bounds.minX, bounds.maxX);
            const nextY = rubberBand(rawY, bounds.minY, bounds.maxY);
            state.springX.setImmediate(nextX);
            state.springY.setImmediate(nextY);
            const now = performance.now();
            samples.push({ x: event.clientX, y: event.clientY, t: now });
            while (samples.length > 5 && now - samples[0].t > 120) {
                samples.shift();
            }
        });

        function endDrag(event) {
            if (!dragging) {
                return;
            }
            if (pointerId !== null && event.pointerId !== pointerId) {
                return;
            }
            dragging = false;
            if (pointerId !== null) {
                try {
                    if (titlebar.hasPointerCapture(pointerId)) {
                        titlebar.releasePointerCapture(pointerId);
                    }
                } catch (err) {
                    pointerId = null;
                }
            }
            pointerId = null;
            const zone = activeZone;
            activeZone = null;
            setSnapPreview(null);
            if (zone) {
                applySnapState(state, zone);
                return;
            }

            let vx = 0;
            let vy = 0;
            if (samples.length >= 2) {
                const first = samples[0];
                const last = samples[samples.length - 1];
                const dt = Math.max((last.t - first.t) / 1000, 0.016);
                vx = (last.x - first.x) / dt;
                vy = (last.y - first.y) / dt;
            }

            const bounds = getBounds(el);
            const projectedX = clamp(state.x + vx * 0.08, bounds.minX, bounds.maxX);
            const projectedY = clamp(state.y + vy * 0.08, bounds.minY, bounds.maxY);

            state.springX.to(projectedX, { preset: physics.spatial.slow, velocity: vx * 0.4 });
            state.springY.to(projectedY, { preset: physics.spatial.slow, velocity: vy * 0.4 });
        }

        titlebar.addEventListener('pointerup', endDrag);
        titlebar.addEventListener('pointercancel', endDrag);
    }

    const resizeHandle = el.querySelector('.xfwm-resize-handle');
    if (resizeHandle) {
        let resizing = false;
        let rPointerId = null;
        let rStartX = 0;
        let rStartY = 0;
        let rStartW = 0;
        let rStartH = 0;

        resizeHandle.addEventListener('pointerdown', (event) => {
            if (isMobileViewport() || state.maximized) {
                return;
            }
            event.stopPropagation();
            if (state.snap) {
                clearSnapClasses(state);
            }
            resizing = true;
            rPointerId = event.pointerId;
            rStartX = event.clientX;
            rStartY = event.clientY;
            rStartW = el.offsetWidth;
            rStartH = el.offsetHeight;
            try {
                resizeHandle.setPointerCapture(rPointerId);
            } catch (err) {
                rPointerId = null;
            }
            focusWindow(el);
        });

        resizeHandle.addEventListener('pointermove', (event) => {
            if (!resizing || (rPointerId !== null && event.pointerId !== rPointerId)) {
                return;
            }
            const maxW = Math.max(MIN_WIN_WIDTH, window.innerWidth - DOCK_WIDTH - EDGE_MARGIN * 2);
            const maxH = Math.max(MIN_WIN_HEIGHT, window.innerHeight - TOP_BAR_HEIGHT - EDGE_MARGIN * 2);
            const nextW = clamp(rStartW + (event.clientX - rStartX) * 1.15, MIN_WIN_WIDTH, maxW);
            const nextH = clamp(rStartH + (event.clientY - rStartY) * 1.15, MIN_WIN_HEIGHT, maxH);
            state.customW = Math.round(nextW);
            state.customH = Math.round(nextH);
            el.style.width = `${state.customW}px`;
            el.style.height = `${state.customH}px`;
        });

        function endResize(event) {
            if (!resizing) {
                return;
            }
            if (rPointerId !== null && event.pointerId !== rPointerId) {
                return;
            }
            resizing = false;
            if (rPointerId !== null) {
                try {
                    if (resizeHandle.hasPointerCapture(rPointerId)) {
                        resizeHandle.releasePointerCapture(rPointerId);
                    }
                } catch (err) {
                    rPointerId = null;
                }
            }
            rPointerId = null;
            const bounds = getBounds(el);
            state.springX.to(clamp(state.x, bounds.minX, bounds.maxX), { preset: physics.spatial.default });
            state.springY.to(clamp(state.y, bounds.minY, bounds.maxY), { preset: physics.spatial.default });
        }

        resizeHandle.addEventListener('pointerup', endResize);
        resizeHandle.addEventListener('pointercancel', endResize);
    }

    if (el.hidden) {
        state.springScale.setImmediate(0.96);
        state.springOpacity.setImmediate(0);
    } else {
        state.springScale.setImmediate(1);
        state.springOpacity.setImmediate(1);
    }
}

export function openWindow(id) {
    const state = windows.get(id);
    if (!state) {
        return;
    }
    const activeEl = document.activeElement;
    if (activeEl && activeEl.id === 'terminal-input' && id !== 'win-terminal') {
        activeEl.blur();
    }
    const wasHidden = !state.isOpen || state.minimized || state.el.hidden;
    if (isSingleAppShell()) {
        for (const other of windows.values()) {
            if (other !== state) {
                other.isOpen = false;
                other.minimized = false;
                other.el.hidden = true;
                other.springScale.setImmediate(1);
                other.springOpacity.setImmediate(1);
            }
        }
        state.springX.setImmediate(0);
        state.springY.setImmediate(0);
        clearSnapClasses(state);
        state.el.style.width = '';
        state.el.style.height = '';
        state.isOpen = true;
        state.minimized = false;
        state.el.hidden = false;
        state.springScale.setImmediate(1);
        state.springOpacity.setImmediate(1);
        const scroller = state.el.querySelector('.window-scroll, .terminal-body');
        if (scroller) {
            scroller.scrollTop = 0;
        }
        focusWindow(state.el);
        return;
    }
    state.isOpen = true;
    state.minimized = false;
    state.el.hidden = false;
    const maxBtn = state.el.querySelector('[data-max-window]');
    if (maxBtn) {
        maxBtn.setAttribute('aria-label', state.maximized ? 'Restore' : 'Maximize');
    }
    if (wasHidden) {
        state.springScale.setImmediate(isSingleAppShell() ? 0.985 : 0.95);
        state.springOpacity.setImmediate(0);
    }
    state.springScale.to(1, { preset: physics.spatial.default });
    state.springOpacity.to(1, { preset: physics.effects.fast });
    focusWindow(state.el);
}

export function closeWindow(id) {
    const state = windows.get(id);
    if (!state || !state.isOpen) {
        return;
    }
    const wasFocused = activeWindowId === id;
    state.isOpen = false;
    state.minimized = false;
    state.springScale.to(0.94, { preset: physics.spatial.fast });
    state.springOpacity.to(0, {
        preset: physics.effects.fast,
        onComplete: () => {
            if (!state.isOpen) {
                state.el.hidden = true;
                updatePanelTabs();
                if (wasFocused) {
                    restoreFocusAfterClose(id);
                }
            }
        },
    });
    updatePanelTabs();
}

export function minimizeWindow(id) {
    const state = windows.get(id);
    if (!state || !state.isOpen) {
        return;
    }
    const wasFocused = activeWindowId === id;
    state.minimized = true;
    state.springScale.to(0.86, { preset: physics.spatial.fast });
    state.springOpacity.to(0, {
        preset: physics.effects.fast,
        onComplete: () => {
            if (state.minimized) {
                state.el.hidden = true;
                updatePanelTabs();
                if (wasFocused) {
                    restoreFocusAfterClose(id);
                }
            }
        },
    });
    updatePanelTabs();
}

export function toggleMaximizeWindow(id) {
    const state = windows.get(id);
    if (!state || isMobileViewport()) {
        return;
    }
    if (state.maximized) {
        clearSnapClasses(state);
        if (state.customW) {
            state.el.style.width = `${state.customW}px`;
        }
        if (state.customH) {
            state.el.style.height = `${state.customH}px`;
        }
        state.springX.to(0, { preset: physics.spatial.slow });
        state.springY.to(0, { preset: physics.spatial.slow });
        state.springScale.setImmediate(0.97);
        state.springScale.to(1, { preset: physics.spatial.slow });
        focusWindow(state.el);
        return;
    }
    applySnapState(state, 'top');
}

let lastShellMode = getShellMode();

function clampAllWindowsOnResize() {
    const nextMode = getShellMode();
    const modeChanged = nextMode !== lastShellMode;
    lastShellMode = nextMode;
    syncShellAttribute();
    const singleApp = nextMode !== 'desktop';
    if (singleApp && !modeChanged) {
        return;
    }
    setSnapPreview(null);
    for (const state of windows.values()) {
        if (singleApp) {
            clearSnapClasses(state);
            state.el.style.width = '';
            state.el.style.height = '';
            state.springX.setImmediate(0);
            state.springY.setImmediate(0);
            if (activeWindowId && state.el.id !== activeWindowId) {
                state.isOpen = false;
                state.el.hidden = true;
            }
            continue;
        }
        if (state.maximized || state.snap) {
            continue;
        }
        const bounds = getBounds(state.el);
        const nextX = clamp(state.x, bounds.minX, bounds.maxX);
        const nextY = clamp(state.y, bounds.minY, bounds.maxY);
        if (nextX !== state.x || nextY !== state.y) {
            state.springX.to(nextX, { preset: physics.spatial.default });
            state.springY.to(nextY, { preset: physics.spatial.default });
        }
    }
}

function wireTactileGroup(selector) {
    const items = [...document.querySelectorAll(selector)];
    items.forEach((item, index) => {
        const scaleSpring = createSpringValue(1, physics.spatial.fast, true, (s) => {
            const x = item.dataset.nudgeX || '0';
            item.style.transform = `translate3d(${x}px, 0, 0) scale(${s.toFixed(4)})`;
        });
        const nudgeSpring = createSpringValue(0, physics.spatial.fast, true, (x) => {
            item.dataset.nudgeX = x.toFixed(2);
            const s = scaleSpring.get().toFixed(4);
            item.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0) scale(${s})`;
        });
        item._nudgeSpring = nudgeSpring;

        item.addEventListener('pointerdown', () => {
            scaleSpring.to(0.92, { preset: physics.spatial.fast });
            if (items[index - 1] && items[index - 1]._nudgeSpring) {
                items[index - 1]._nudgeSpring.to(-2.5, { preset: physics.spatial.fast });
            }
            if (items[index + 1] && items[index + 1]._nudgeSpring) {
                items[index + 1]._nudgeSpring.to(2.5, { preset: physics.spatial.fast });
            }
        });

        function release() {
            scaleSpring.to(1, { preset: physics.spatial.fast });
            if (items[index - 1] && items[index - 1]._nudgeSpring) {
                items[index - 1]._nudgeSpring.to(0, { preset: physics.spatial.fast });
            }
            if (items[index + 1] && items[index + 1]._nudgeSpring) {
                items[index + 1]._nudgeSpring.to(0, { preset: physics.spatial.fast });
            }
        }

        item.addEventListener('pointerup', release);
        item.addEventListener('pointercancel', release);
        item.addEventListener('pointerleave', release);
    });
}

function wireTerminal() {
    const form = document.getElementById('terminal-form');
    const input = document.getElementById('terminal-input');
    const output = document.getElementById('terminal-output');
    if (!form || !input || !output) {
        return;
    }

    const COMMANDS = [
        'help',
        'whoami',
        'neofetch',
        'ls',
        'cat about.txt',
        'cat log.txt',
        'cat notes.md',
        'shipped',
        'systems',
        'log',
        'notes',
        'theme dark',
        'theme light',
        'github',
        'linkedin',
        'email',
        'clear',
    ];
    const history = [];
    let historyIndex = -1;

    function longestCommonPrefix(list) {
        if (list.length === 0) {
            return '';
        }
        let prefix = list[0];
        for (let i = 1; i < list.length; i += 1) {
            while (!list[i].startsWith(prefix) && prefix.length > 0) {
                prefix = prefix.slice(0, -1);
            }
        }
        return prefix;
    }

    const terminalBody = form.closest('.terminal-body');

    function scrollTerminalToBottom() {
        window.requestAnimationFrame(() => {
            if (isSingleAppShell()) {
                if (terminalBody) {
                    terminalBody.scrollTop = terminalBody.scrollHeight;
                }
                return;
            }
            output.scrollTop = output.scrollHeight;
            if (terminalBody) {
                terminalBody.scrollTop = terminalBody.scrollHeight;
            }
        });
    }

    function printLine(text, className) {
        const line = document.createElement('div');
        line.className = className ? `term-line ${className}` : 'term-line';
        line.textContent = text;
        output.appendChild(line);
        scrollTerminalToBottom();
    }

    function printExternalLink(label, url) {
        const line = document.createElement('div');
        line.className = 'term-line term-line-ok';
        const anchor = document.createElement('a');
        anchor.href = url;
        anchor.target = '_blank';
        anchor.rel = 'noopener noreferrer';
        anchor.textContent = `open ${label}: ${url}`;
        line.appendChild(anchor);
        output.appendChild(line);
        scrollTerminalToBottom();
    }

    function openExternal(label, url) {
        printExternalLink(label, url);
        try {
            window.open(url, '_blank', 'noopener,noreferrer');
        } catch (err) {
            return;
        }
    }

    function setTheme(theme) {
        window.dispatchEvent(new CustomEvent('kali:theme-change', { detail: { theme } }));
        printLine(`switched to ${theme}`, 'term-line-ok');
    }

    function executeSingle(cmd) {
        if (cmd === 'help') {
            printLine('commands: whoami, neofetch, ls, shipped, systems, log, notes, theme dark, theme light, github, linkedin, clear (tab to autocomplete, ctrl+l to clear)', 'term-line-muted');
            return true;
        }
        if (cmd === 'clear') {
            output.textContent = '';
            return true;
        }
        if (cmd === 'neofetch') {
            printLine('OS: Kali Linux  |  Shell: zsh  |  WM: GNOME/xfwm4', 'term-line-path');
            printLine('Role: Software Engineer | hard-core ai, machine learning & apps', 'term-line-ok');
            printLine('Location: [REDACTED]', 'term-line-muted');
            return true;
        }
        if (cmd === 'ls') {
            printLine('shipped/  systems/  log.txt  notes.md  about.txt', 'term-line-path');
            return true;
        }
        if (cmd === 'whoami') {
            printLine('ralph cajipe | Software Engineer | hard-core ai, machine learning & apps', 'term-line-ok');
            return true;
        }
        if (cmd === 'cat about.txt') {
            printLine('I engineer AI, Machine Learning, and full-stack Web/Mobile software with a 100% production track record. Across every company and organization I have joined, my projects never get stuck in R&D. They always ship to production and serve real-world users.', 'term-line-muted');
            return true;
        }
        if (cmd === 'shipped' || cmd === 'cd shipped') {
            openWindow('win-shipped');
            printLine('opened ~/shipped/', 'term-line-muted');
            return true;
        }
        if (cmd === 'systems' || cmd === 'cd systems') {
            window.location.href = 'cpp-rust-projects.html';
            return true;
        }
        if (cmd === 'log' || cmd === 'cat log.txt') {
            openWindow('win-log');
            printLine('opened log.txt', 'term-line-muted');
            return true;
        }
        if (cmd === 'notes' || cmd === 'cat notes.md') {
            openWindow('win-notes');
            printLine('opened notes.md', 'term-line-muted');
            return true;
        }
        if (cmd === 'theme dark' || cmd === 'theme kali-dark') {
            setTheme('kali-dark');
            return true;
        }
        if (cmd === 'theme light' || cmd === 'theme kali-light') {
            setTheme('kali-light');
            return true;
        }
        if (cmd === 'github') {
            openExternal('github', 'https://github.com/ralphcajipe');
            return true;
        }
        if (cmd === 'linkedin') {
            openExternal('linkedin', 'https://www.linkedin.com/in/ralphcajipe/');
            return true;
        }
        if (cmd === 'email') {
            printLine('email: [REDACTED] (reach out via linkedin or github)', 'term-line-muted');
            return true;
        }
        printLine(`zsh: command not found: ${cmd}. try "help"`, 'term-line-err');
        return false;
    }

    function runCommand(raw) {
        const trimmed = raw.trim();
        if (!trimmed) {
            return;
        }
        history.push(trimmed);
        historyIndex = history.length;
        printLine(`ralph@kali:~# ${trimmed}`, 'term-line-cmd');

        const parts = trimmed.split('&&').map((part) => part.trim().toLowerCase()).filter(Boolean);
        for (const part of parts) {
            if (!executeSingle(part)) {
                break;
            }
        }
    }

    input.addEventListener('keydown', (event) => {
        if (event.key === 'Tab') {
            event.preventDefault();
            const current = input.value.toLowerCase();
            const matches = COMMANDS.filter((item) => item.startsWith(current));
            if (matches.length === 1) {
                input.value = matches[0];
                return;
            }
            if (matches.length > 1) {
                const common = longestCommonPrefix(matches);
                if (common.length > current.length) {
                    input.value = common;
                    return;
                }
                printLine(`ralph@kali:~# ${input.value}`, 'term-line-cmd');
                printLine(matches.join('  '), 'term-line-muted');
            }
            return;
        }
        if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'l') {
            event.preventDefault();
            output.textContent = '';
            return;
        }
        if (event.key === 'ArrowUp') {
            if (history.length === 0) {
                return;
            }
            event.preventDefault();
            historyIndex = Math.max(0, historyIndex - 1);
            input.value = history[historyIndex];
            return;
        }
        if (event.key === 'ArrowDown') {
            if (history.length === 0) {
                return;
            }
            event.preventDefault();
            historyIndex = Math.min(history.length, historyIndex + 1);
            input.value = historyIndex < history.length ? history[historyIndex] : '';
        }
    });

    input.addEventListener('focus', () => {
        scrollTerminalToBottom();
    });

    if (terminalBody) {
        terminalBody.addEventListener('click', (event) => {
            if (event.target.closest('a, button, input')) {
                return;
            }
            const selection = window.getSelection ? window.getSelection() : null;
            if (selection && selection.toString().length > 0) {
                return;
            }
            input.focus();
        });
    }

    form.addEventListener('submit', (event) => {
        event.preventDefault();
        runCommand(input.value);
        input.value = '';
    });
}

document.querySelectorAll('.kali-window').forEach(setupWindow);
const initialWin = document.querySelector('.kali-window:not([hidden])');
if (initialWin) {
    focusWindow(initialWin);
}

document.querySelectorAll('[data-open-window]').forEach((trigger) => {
    trigger.addEventListener('click', (event) => {
        const targetId = trigger.getAttribute('data-open-window');
        if (targetId && windows.has(targetId)) {
            event.preventDefault();
            openWindow(targetId);
        }
    });
});

document.querySelectorAll('[data-close-window]').forEach((btn) => {
    btn.addEventListener('click', (event) => {
        event.stopPropagation();
        closeWindow(btn.getAttribute('data-close-window'));
    });
});

document.querySelectorAll('[data-min-window]').forEach((btn) => {
    btn.addEventListener('click', (event) => {
        event.stopPropagation();
        minimizeWindow(btn.getAttribute('data-min-window'));
    });
});

document.querySelectorAll('[data-max-window]').forEach((btn) => {
    btn.addEventListener('click', (event) => {
        event.stopPropagation();
        toggleMaximizeWindow(btn.getAttribute('data-max-window'));
    });
});

document.querySelectorAll('[data-panel-window]').forEach((pill) => {
    pill.addEventListener('click', (event) => {
        event.preventDefault();
        openWindow(pill.getAttribute('data-panel-window'));
    });
});

function wireDossiers() {
    const shells = document.querySelectorAll('[data-dossier-shell]');
    for (const shell of shells) {
        const grid = shell.querySelector('.dossier-grid');
        const viewer = shell.querySelector('.dossier-viewer');
        const backBtn = shell.querySelector('[data-dossier-back]');
        const imgEl = shell.querySelector('.dossier-media img');
        const emblemTarget = shell.querySelector('.dossier-media-emblem');
        const codeEl = shell.querySelector('[data-dossier-code]');
        const statusEl = shell.querySelector('[data-dossier-status]');
        const titleEl = shell.querySelector('[data-dossier-title]');
        const descEl = shell.querySelector('[data-dossier-desc]');
        const tagsEl = shell.querySelector('[data-dossier-tags]');
        const linkEl = shell.querySelector('[data-dossier-link]');
        const metaCount = shell.querySelector('[data-dossier-meta]');
        if (!grid || !viewer || !backBtn) {
            continue;
        }

        const scaleSpring = createSpringValue(1, physics.spatial.default, true, (v) => {
            viewer.style.transform = `scale(${v.toFixed(4)})`;
        });
        const opacitySpring = createSpringValue(1, physics.effects.fast, false, (v) => {
            viewer.style.opacity = v.toFixed(4);
        });

        function showGrid() {
            viewer.hidden = true;
            grid.hidden = false;
            if (metaCount) {
                metaCount.textContent = metaCount.dataset.defaultLabel || 'FILES';
            }
            const last = shell.dataset.lastCode;
            if (last) {
                const tile = shell.querySelector(`[data-code="${last}"]`);
                if (tile && typeof tile.focus === 'function') {
                    tile.focus();
                }
            }
        }

        shell._closeDossier = showGrid;
        shell._isDossierOpen = () => !viewer.hidden;

        shell.querySelectorAll('[data-dossier-open]').forEach((tile) => {
            tile.addEventListener('click', () => {
                const code = tile.dataset.code || '';
                const title = tile.dataset.title || '';
                const desc = tile.dataset.desc || '';
                const status = tile.dataset.status || 'PRODUCTION';
                const tags = tile.dataset.tags || '';
                const href = tile.dataset.href || '';
                const linkLabel = tile.dataset.linkLabel || 'open link';
                const imgSrc = tile.dataset.img || '';
                const imgAlt = tile.dataset.imgAlt || title;

                shell.dataset.lastCode = code;
                if (codeEl) {
                    codeEl.textContent = code;
                }
                if (statusEl) {
                    statusEl.textContent = `STATUS // ${status}`;
                }
                if (titleEl) {
                    titleEl.textContent = title;
                }
                if (descEl) {
                    descEl.textContent = desc;
                }
                if (tagsEl) {
                    tagsEl.textContent = tags;
                }
                if (metaCount) {
                    metaCount.textContent = `VIEWING // ${code}`;
                }

                if (imgEl && emblemTarget) {
                    const showEmblem = () => {
                        imgEl.hidden = true;
                        imgEl.onload = null;
                        imgEl.onerror = null;
                        imgEl.removeAttribute('src');
                        const svg = tile.querySelector('svg');
                        if (svg) {
                            emblemTarget.setAttribute('viewBox', svg.getAttribute('viewBox') || '0 0 64 64');
                            emblemTarget.replaceChildren(...[...svg.children].map((node) => node.cloneNode(true)));
                        }
                        emblemTarget.hidden = false;
                    };

                    if (imgSrc) {
                        showEmblem();
                        imgEl.onload = () => {
                            if (shell.dataset.lastCode === code) {
                                emblemTarget.hidden = true;
                                imgEl.hidden = false;
                            }
                        };
                        imgEl.onerror = showEmblem;
                        imgEl.alt = imgAlt;
                        imgEl.src = imgSrc;
                    } else {
                        showEmblem();
                    }
                }

                if (linkEl) {
                    if (href) {
                        linkEl.href = href;
                        linkEl.textContent = linkLabel;
                        linkEl.hidden = false;
                    } else {
                        linkEl.hidden = true;
                    }
                }

                grid.hidden = true;
                viewer.hidden = false;
                scaleSpring.setImmediate(0.96);
                opacitySpring.setImmediate(0);
                scaleSpring.to(1, { preset: physics.spatial.default });
                opacitySpring.to(1, { preset: physics.effects.fast });
                backBtn.focus();
            });
        });

        backBtn.addEventListener('click', showGrid);
    }
}

document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') {
        return;
    }
    const appMenu = document.getElementById('app-menu');
    if (appMenu && (appMenu.matches(':popover-open') || appMenu.classList.contains(':popover-open'))) {
        return;
    }
    if (activeWindowId) {
        const winEl = document.getElementById(activeWindowId);
        const dossierShell = winEl && winEl.querySelector('[data-dossier-shell]');
        if (dossierShell && typeof dossierShell._isDossierOpen === 'function' && dossierShell._isDossierOpen()) {
            dossierShell._closeDossier();
            return;
        }
    }
    if (activeWindowId && activeWindowId !== 'win-terminal' && activeWindowId !== 'win-systems') {
        closeWindow(activeWindowId);
    }
});

let resizeTimer = 0;
window.addEventListener('resize', () => {
    if (resizeTimer) {
        window.clearTimeout(resizeTimer);
    }
    resizeTimer = window.setTimeout(clampAllWindowsOnResize, 60);
});

wireDossiers();
wireTactileGroup('.desktop-icon');
wireTactileGroup('.panel-task');
wireTactileGroup('.dossier-tile');
wireTactileGroup('.mobile-dock-item');
wireTerminal();
updatePanelTabs();
