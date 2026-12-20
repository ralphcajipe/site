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
            return 'kali-dark';
        }
        return 'kali-dark';
    }

    function applyTheme(theme, persist) {
        const next = THEMES.includes(theme) ? theme : 'kali-dark';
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

    function updateClock() {
        if (!clockEl) {
            return;
        }
        const now = new Date();
        const formatter = new Intl.DateTimeFormat('en-PH', {
            timeZone: 'Asia/Manila',
            hour: '2-digit',
            minute: '2-digit',
            hour12: false,
        });
        clockEl.textContent = formatter.format(now) + ' PHT';
    }

    updateClock();
    window.setInterval(updateClock, 30000);

    if (menuBtn && appMenu) {
        const supportsInvoker = 'commandForElement' in HTMLButtonElement.prototype;
        if (!supportsInvoker) {
            menuBtn.addEventListener('click', function () {
                const isOpen = appMenu.matches(':popover-open') || appMenu.classList.contains(':popover-open');
                if (typeof appMenu.togglePopover === 'function') {
                    appMenu.togglePopover();
                } else {
                    appMenu.classList.toggle(':popover-open', !isOpen);
                }
                menuBtn.setAttribute('aria-expanded', String(!isOpen));
            });
        }

        appMenu.addEventListener('click', function (event) {
            const action = event.target.closest('[data-open-window], a[href^="#"]');
            if (action) {
                if (typeof appMenu.hidePopover === 'function') {
                    appMenu.hidePopover();
                } else {
                    appMenu.classList.remove(':popover-open');
                }
                menuBtn.setAttribute('aria-expanded', 'false');
            }
        });
    }
})();
