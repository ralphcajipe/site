(function () {
    const body = document.getElementById('body');
    if (!body || !window.matchMedia) {
        return;
    }
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    function applyTheme() {
        body.classList.toggle('dark-mode', mediaQuery.matches);
    }
    applyTheme();
    mediaQuery.addEventListener('change', applyTheme);
})();
