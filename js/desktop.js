import { physics, createSpringValue } from './physics.js';

const windows = new Map();
let zCounter = 20;

function focusWindow(win) {
    zCounter += 1;
    win.style.zIndex = String(zCounter);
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
        const isOpen = !entry.el.hidden && !entry.minimized;
        pill.classList.toggle('is-open', isOpen);
        pill.classList.toggle('is-focused', isOpen && entry.el.classList.contains('is-focused'));
    }
}

function setupWindow(el) {
    const id = el.id;
    const state = {
        el,
        minimized: false,
        maximized: false,
        x: 0,
        y: 0,
        scale: 1,
        opacity: 1,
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
        state.opacity = v;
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
        let samples = [];

        titlebar.addEventListener('pointerdown', (event) => {
            if (event.target.closest('button') || state.maximized || window.innerWidth <= 820) {
                return;
            }
            dragging = true;
            pointerId = event.pointerId;
            startX = event.clientX;
            startY = event.clientY;
            originX = state.x;
            originY = state.y;
            samples = [{ x: event.clientX, y: event.clientY, t: performance.now() }];
            titlebar.setPointerCapture(pointerId);
            focusWindow(el);
        });

        titlebar.addEventListener('pointermove', (event) => {
            if (!dragging || event.pointerId !== pointerId) {
                return;
            }
            const nextX = originX + (event.clientX - startX);
            const nextY = originY + (event.clientY - startY);
            state.springX.setImmediate(nextX);
            state.springY.setImmediate(nextY);
            const now = performance.now();
            samples.push({ x: event.clientX, y: event.clientY, t: now });
            while (samples.length > 5 && now - samples[0].t > 120) {
                samples.shift();
            }
        });

        function endDrag(event) {
            if (!dragging || event.pointerId !== pointerId) {
                return;
            }
            dragging = false;
            titlebar.releasePointerCapture(pointerId);

            let vx = 0;
            let vy = 0;
            if (samples.length >= 2) {
                const first = samples[0];
                const last = samples[samples.length - 1];
                const dt = Math.max((last.t - first.t) / 1000, 0.016);
                vx = (last.x - first.x) / dt;
                vy = (last.y - first.y) / dt;
            }

            const maxX = Math.max(80, window.innerWidth * 0.36);
            const maxY = Math.max(60, window.innerHeight * 0.32);
            const projectedX = Math.min(maxX, Math.max(-maxX, state.x + vx * 0.08));
            const projectedY = Math.min(maxY, Math.max(-maxY, state.y + vy * 0.08));

            state.springX.to(projectedX, { preset: physics.spatial.slow, velocity: vx * 0.4 });
            state.springY.to(projectedY, { preset: physics.spatial.slow, velocity: vy * 0.4 });
        }

        titlebar.addEventListener('pointerup', endDrag);
        titlebar.addEventListener('pointercancel', endDrag);
    }

    if (el.hidden) {
        state.springScale.setImmediate(0.94);
        state.springOpacity.setImmediate(0);
    } else {
        state.springScale.setImmediate(0.95);
        state.springOpacity.setImmediate(0);
        state.springScale.to(1, { preset: physics.spatial.default });
        state.springOpacity.to(1, { preset: physics.effects.default });
    }
}

export function openWindow(id) {
    const state = windows.get(id);
    if (!state) {
        return;
    }
    state.minimized = false;
    state.el.hidden = false;
    state.springScale.to(1, { preset: physics.spatial.default });
    state.springOpacity.to(1, { preset: physics.effects.default });
    focusWindow(state.el);
}

export function closeWindow(id) {
    const state = windows.get(id);
    if (!state) {
        return;
    }
    state.minimized = false;
    state.springScale.to(0.94, { preset: physics.spatial.fast });
    state.springOpacity.to(0, {
        preset: physics.effects.fast,
        onComplete: () => {
            state.el.hidden = true;
            updatePanelTabs();
        },
    });
}

export function minimizeWindow(id) {
    const state = windows.get(id);
    if (!state) {
        return;
    }
    state.minimized = true;
    state.springScale.to(0.86, { preset: physics.spatial.fast });
    state.springOpacity.to(0, {
        preset: physics.effects.fast,
        onComplete: () => {
            state.el.hidden = true;
            updatePanelTabs();
        },
    });
}

export function toggleMaximizeWindow(id) {
    const state = windows.get(id);
    if (!state) {
        return;
    }
    state.maximized = !state.maximized;
    state.el.classList.toggle('is-maximized', state.maximized);
    state.springX.to(0, { preset: physics.spatial.slow });
    state.springY.to(0, { preset: physics.spatial.slow });
    state.springScale.setImmediate(0.97);
    state.springScale.to(1, { preset: physics.spatial.slow });
    focusWindow(state.el);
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

    function printLine(text, className) {
        const line = document.createElement('div');
        line.className = className ? `term-line ${className}` : 'term-line';
        line.textContent = text;
        output.appendChild(line);
        output.scrollTop = output.scrollHeight;
    }

    function runCommand(raw) {
        const cmd = raw.trim().toLowerCase();
        if (!cmd) {
            return;
        }
        printLine(`└─$ ${raw.trim()}`, 'term-line-cmd');

        if (cmd === 'help') {
            printLine('commands: whoami, ls, shipped, systems, log, notes, theme dark, theme light, github, linkedin, email, clear', 'term-line-muted');
            return;
        }
        if (cmd === 'clear') {
            output.textContent = '';
            return;
        }
        if (cmd === 'ls') {
            printLine('shipped/  systems/  log.txt  notes.md  about.txt', 'term-line-path');
            return;
        }
        if (cmd === 'whoami' || cmd === 'cat about.txt') {
            printLine('ralph cajipe - full-stack AI/ML, web & mobile engineer. 100% production track record.', 'term-line-ok');
            return;
        }
        if (cmd === 'shipped' || cmd === 'cd shipped') {
            openWindow('win-shipped');
            printLine('opened ~/shipped/', 'term-line-muted');
            return;
        }
        if (cmd === 'systems' || cmd === 'cd systems') {
            window.location.href = 'cpp-rust-projects.html';
            return;
        }
        if (cmd === 'log' || cmd === 'cat log.txt') {
            openWindow('win-log');
            printLine('opened log.txt', 'term-line-muted');
            return;
        }
        if (cmd === 'notes' || cmd === 'cat notes.md') {
            openWindow('win-notes');
            printLine('opened notes.md', 'term-line-muted');
            return;
        }
        if (cmd === 'theme dark' || cmd === 'theme kali-dark') {
            document.documentElement.setAttribute('data-theme', 'kali-dark');
            try {
                window.localStorage.setItem('kali-theme', 'kali-dark');
            } catch (err) {
                return;
            }
            printLine('switched to kali-dark', 'term-line-ok');
            return;
        }
        if (cmd === 'theme light' || cmd === 'theme kali-light') {
            document.documentElement.setAttribute('data-theme', 'kali-light');
            try {
                window.localStorage.setItem('kali-theme', 'kali-light');
            } catch (err) {
                return;
            }
            printLine('switched to kali-light', 'term-line-ok');
            return;
        }
        if (cmd === 'github') {
            window.open('https://github.com/ralphcajipe', '_blank', 'noopener,noreferrer');
            return;
        }
        if (cmd === 'linkedin') {
            window.open('https://www.linkedin.com/in/ralphcajipe/', '_blank', 'noopener,noreferrer');
            return;
        }
        if (cmd === 'email') {
            window.open('mailto:ralphcajipe@gmail.com', '_blank', 'noopener,noreferrer');
            return;
        }
        printLine(`zsh: command not found: ${cmd}. try "help"`, 'term-line-err');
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

wireTactileGroup('.desktop-icon');
wireTactileGroup('.panel-task');
wireTerminal();
updatePanelTabs();
