// Sidebar toggle logic with localStorage persistence
(function () {
    'use strict';

    var STORAGE_KEY = 'zheng-sidebar';
    var BREAKPOINT = 768;

    function isDesktop() { return window.innerWidth > BREAKPOINT; }

    // Apply immediately (prevent flash) - runs in <head>
    var saved = localStorage.getItem(STORAGE_KEY);
    if (isDesktop() && saved === 'collapsed') {
        document.documentElement.classList.add('sidebar-collapsed');
    }

    document.addEventListener('DOMContentLoaded', function () {
        var toggle = document.getElementById('sidebar-toggle');
        var backdrop = document.getElementById('sidebar-backdrop');

        if (toggle) {
            toggle.addEventListener('click', function () {
                if (isDesktop()) {
                    var collapsed = document.documentElement.classList.toggle('sidebar-collapsed');
                    localStorage.setItem(STORAGE_KEY, collapsed ? 'collapsed' : 'expanded');
                } else {
                    document.documentElement.classList.toggle('sidebar-mobile-open');
                }
            });
        }

        if (backdrop) {
            backdrop.addEventListener('click', function () {
                document.documentElement.classList.remove('sidebar-mobile-open');
            });
        }

        // Clean up mobile state on resize to desktop
        var resizeTimer;
        window.addEventListener('resize', function () {
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(function () {
                if (isDesktop()) {
                    document.documentElement.classList.remove('sidebar-mobile-open');
                }
            }, 150);
        });
    });
})();
