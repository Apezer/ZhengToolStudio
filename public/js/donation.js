// Donation modal open/close logic
(function () {
    'use strict';

    document.addEventListener('DOMContentLoaded', function () {
        var btn = document.getElementById('donate-btn');
        var backdrop = document.getElementById('donate-modal-backdrop');
        var closeBtn = document.getElementById('donate-modal-close');
        var modal = document.getElementById('donate-modal');

        if (!btn || !backdrop) return;

        function open() {
            backdrop.classList.add('open');
        }

        function close() {
            backdrop.classList.remove('open');
        }

        btn.addEventListener('click', open);

        if (closeBtn) {
            closeBtn.addEventListener('click', close);
        }

        // Close on backdrop click (not modal itself)
        backdrop.addEventListener('click', function (e) {
            if (e.target === backdrop) {
                close();
            }
        });

        // Close on Escape key
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && backdrop.classList.contains('open')) {
                close();
            }
        });
    });
})();
