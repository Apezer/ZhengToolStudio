// Real-time online user counter via Socket.IO
(function () {
    'use strict';

    var currentCount = 0;

    function updateDot(connected) {
        var dot = document.getElementById('online-dot');
        if (!dot) return;
        if (connected) {
            dot.classList.add('connected');
            dot.classList.remove('connecting');
        } else {
            dot.classList.remove('connected');
            dot.classList.add('connecting');
        }
    }

    function animateCount(newCount) {
        var el = document.getElementById('online-count');
        if (!el) return;

        if (newCount === currentCount) return;

        var direction = newCount > currentCount ? 'up' : 'down';
        currentCount = newCount;

        // Remove previous animation class, force reflow, then add new one
        el.classList.remove('scroll-up', 'scroll-down');
        void el.offsetWidth;
        el.classList.add('scroll-' + direction);

        el.textContent = newCount;
    }

    document.addEventListener('DOMContentLoaded', function () {
        var socket = io({
            path: '/online-socket',
            transports: ['websocket', 'polling'],
            reconnection: true,
            reconnectionDelay: 2000,
            reconnectionDelayMax: 10000
        });

        socket.on('connect', function () {
            updateDot(true);
        });

        socket.on('disconnect', function () {
            updateDot(false);
        });

        socket.on('online-count', function (count) {
            animateCount(count);
        });
    });
})();
