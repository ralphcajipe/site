(function () {
    const STORAGE_KEY = 'kali-theme';
    const THEMES = ['kali-dark', 'kali-light'];
    const root = document.documentElement;
    const themeButtons = document.querySelectorAll('[data-theme-choice]');
    const clockEl = document.getElementById('tray-clock');
    const menuBtn = document.getElementById('apps-trigger');
    const appMenu = document.getElementById('app-menu');

    function preferredTheme() {
        try {
            const saved = window.localStorage.getItem(STORAGE_KEY);
            if (saved && THEMES.includes(saved)) {
                return saved;
            }
        } catch (err) {
            return 'kali-light';
        }
        return 'kali-light';
    }

    function syncThemeButtons(activeTheme) {
        for (const btn of themeButtons) {
            btn.setAttribute('aria-pressed', String(btn.getAttribute('data-theme-choice') === activeTheme));
        }
    }

    function applyTheme(theme, persist) {
        const next = THEMES.includes(theme) ? theme : 'kali-light';
        root.setAttribute('data-theme', next);
        syncThemeButtons(next);
        if (persist) {
            try {
                window.localStorage.setItem(STORAGE_KEY, next);
            } catch (err) {
                return;
            }
        }
    }

    applyTheme(preferredTheme(), false);

    window.addEventListener('kali:theme-change', function (event) {
        const next = event.detail && event.detail.theme;
        if (THEMES.includes(next)) {
            applyTheme(next, true);
        }
    });

    for (const btn of themeButtons) {
        btn.addEventListener('click', function () {
            applyTheme(btn.getAttribute('data-theme-choice'), true);
        });
    }

    function formatFallbackUtc(now) {
        const h = String(now.getUTCHours()).padStart(2, '0');
        const m = String(now.getUTCMinutes()).padStart(2, '0');
        return `${h}:${m} UTC`;
    }

    function updateClock() {
        if (!clockEl) {
            return;
        }
        const now = new Date();
        try {
            const formatter = new Intl.DateTimeFormat('en-GB', {
                timeZone: 'UTC',
                hour: '2-digit',
                minute: '2-digit',
                hour12: false,
            });
            clockEl.textContent = `${formatter.format(now)} UTC`;
        } catch (err) {
            clockEl.textContent = formatFallbackUtc(now);
        }
    }

    updateClock();
    window.setInterval(updateClock, 30000);

    if (menuBtn && appMenu) {
        const supportsInvoker = 'commandForElement' in HTMLButtonElement.prototype;

        appMenu.addEventListener('toggle', function (event) {
            const isOpen = event.newState === 'open';
            menuBtn.setAttribute('aria-expanded', String(isOpen));
        });

        if (!supportsInvoker) {
            menuBtn.addEventListener('click', function () {
                const isOpen = appMenu.matches(':popover-open') || appMenu.classList.contains(':popover-open');
                if (typeof appMenu.togglePopover === 'function') {
                    appMenu.togglePopover();
                } else {
                    appMenu.classList.toggle(':popover-open', !isOpen);
                    menuBtn.setAttribute('aria-expanded', String(!isOpen));
                }
            });
        }

        function closeMenu() {
            if (typeof appMenu.hidePopover === 'function') {
                try {
                    if (appMenu.matches(':popover-open')) {
                        appMenu.hidePopover();
                    }
                } catch (err) {
                    appMenu.classList.remove(':popover-open');
                }
            } else {
                appMenu.classList.remove(':popover-open');
                menuBtn.setAttribute('aria-expanded', 'false');
            }
        }

        appMenu.addEventListener(
            'click',
            function (event) {
                const action = event.target.closest('[data-open-window], [data-theme-choice], a[href^="#"]');
                if (action) {
                    closeMenu();
                }
            },
            true
        );
    }
})();
