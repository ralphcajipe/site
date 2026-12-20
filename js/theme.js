(function () {
    const STORAGE_KEY = 'xp-theme';
    const THEMES = ['silver', 'royale', 'olive', 'zune', 'noir'];
    const root = document.documentElement;
    const themeButtons = document.querySelectorAll('[data-theme-choice]');
    const logoffBtn = document.getElementById('logoff-toggle');
    const clockEl = document.getElementById('tray-clock');
    const startBtn = document.getElementById('start-trigger');
    const startMenu = document.getElementById('start-menu');

    function preferredTheme() {
        try {
            const saved = window.localStorage.getItem(STORAGE_KEY);
            if (saved && THEMES.includes(saved)) {
                return saved;
            }
        } catch (err) {
            return 'silver';
        }
        if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
            return 'zune';
        }
        return 'silver';
    }

    function applyTheme(theme, persist) {
        const next = THEMES.includes(theme) ? theme : 'silver';
        root.setAttribute('data-theme', next);
        for (const btn of themeButtons) {
            btn.setAttribute('aria-pressed', String(btn.getAttribute('data-theme-choice') === next));
        }
        if (persist) {
            try {
                window.localStorage.setItem(STORAGE_KEY, next);
            } catch (err) {
                return;
            }
        }
    }

    applyTheme(preferredTheme(), false);

    for (const btn of themeButtons) {
        btn.addEventListener('click', function () {
            applyTheme(btn.getAttribute('data-theme-choice'), true);
        });
    }

    if (logoffBtn) {
        logoffBtn.addEventListener('click', function () {
            const current = root.getAttribute('data-theme');
            const isDark = current === 'zune' || current === 'noir';
            applyTheme(isDark ? 'silver' : 'zune', true);
        });
    }

    function updateClock() {
        if (!clockEl) {
            return;
        }
        const now = new Date();
        const formatter = new Intl.DateTimeFormat('en-PH', {
            timeZone: 'Asia/Manila',
            hour: 'numeric',
            minute: '2-digit',
            hour12: true,
        });
        clockEl.textContent = formatter.format(now);
    }

    updateClock();
    window.setInterval(updateClock, 30000);

    if (startBtn && startMenu) {
        const supportsInvoker = 'commandForElement' in HTMLButtonElement.prototype;
        if (!supportsInvoker) {
            startBtn.addEventListener('click', function () {
                const isOpen = startMenu.matches(':popover-open') || startMenu.classList.contains(':popover-open');
                if (typeof startMenu.togglePopover === 'function') {
                    startMenu.togglePopover();
                } else {
                    startMenu.classList.toggle(':popover-open', !isOpen);
                }
                startBtn.setAttribute('aria-expanded', String(!isOpen));
            });
        }

        startMenu.addEventListener('click', function (event) {
            const link = event.target.closest('a[href^="#"]');
            if (link) {
                if (typeof startMenu.hidePopover === 'function') {
                    startMenu.hidePopover();
                } else {
                    startMenu.classList.remove(':popover-open');
                }
                startBtn.setAttribute('aria-expanded', 'false');
            }
        });
    }
})();
