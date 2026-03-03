// Theme toggle logic with localStorage persistence
(function () {
    'use strict';

    var STORAGE_KEY = 'zheng-theme';

    function getPreferred() {
        var saved = localStorage.getItem(STORAGE_KEY);
        if (saved) return saved;
        return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }

    function apply(theme) {
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem(STORAGE_KEY, theme);
        var meta = document.querySelector('meta[name="theme-color"]');
        if (meta) meta.setAttribute('content', theme === 'dark' ? '#1E1E1E' : '#F8F9FA');
    }

    // Apply immediately to avoid flash
    apply(getPreferred());

    document.addEventListener('DOMContentLoaded', function () {
        var toggles = document.querySelectorAll('.theme-toggle');
        toggles.forEach(function (btn) {
            btn.addEventListener('click', function () {
                var current = document.documentElement.getAttribute('data-theme');
                apply(current === 'dark' ? 'light' : 'dark');
            });
        });
    });
})();
