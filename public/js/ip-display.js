// IP Display Module — fetch client IP and show in sidebar
(function () {
    'use strict';

    var valueEl, spinnerEl, toastEl;

    // Third-party IP API sources — IPv4-only sources first
    var IP_SOURCES = [
        {
            url: 'https://api.ipify.org?format=json',
            parse: function (data) { return data.ip; },
            ipv4Only: true
        },
        {
            url: 'https://ipv4.icanhazip.com',
            parse: null,  // plain text
            ipv4Only: true
        },
        {
            url: '/api/ip',
            parse: function (data) { return data.ip; },
            ipv4Only: false
        }
    ];

    function isIPv6(ip) {
        return ip && ip.indexOf(':') !== -1;
    }

    function tryFetchIP(index) {
        if (index >= IP_SOURCES.length) {
            // All sources exhausted
            if (spinnerEl) spinnerEl.style.display = 'none';
            if (valueEl) {
                valueEl.textContent = '获取失败';
                valueEl.style.display = '';
            }
            return;
        }

        var source = IP_SOURCES[index];
        fetch(source.url)
            .then(function (res) {
                if (!res.ok) throw new Error('HTTP ' + res.status);
                return source.parse ? res.json() : res.text();
            })
            .then(function (data) {
                var ip = source.parse ? source.parse(data) : data.trim();
                if (!ip || ip === 'unknown') throw new Error('empty');
                // If this source should return IPv4 but got IPv6, skip to next
                if (source.ipv4Only && isIPv6(ip)) throw new Error('got ipv6');
                if (spinnerEl) spinnerEl.style.display = 'none';
                if (valueEl) {
                    valueEl.textContent = ip;
                    valueEl.style.display = '';
                }
            })
            .catch(function () {
                // Try next source
                tryFetchIP(index + 1);
            });
    }

    function fetchIP() {
        tryFetchIP(0);
    }

    function copyIP() {
        if (!valueEl) return;
        var text = valueEl.textContent;
        if (!text || text === '获取失败' || text === '—') return;

        navigator.clipboard.writeText(text).then(function () {
            showToast();
        }).catch(function () {
            // Fallback for older browsers
            var ta = document.createElement('textarea');
            ta.value = text;
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            document.body.removeChild(ta);
            showToast();
        });
    }

    function showToast() {
        if (!toastEl) return;
        toastEl.classList.add('show');
        setTimeout(function () {
            toastEl.classList.remove('show');
        }, 1200);
    }

    document.addEventListener('DOMContentLoaded', function () {
        var container = document.getElementById('ip-display');
        if (!container) return;

        valueEl = document.getElementById('ip-value');
        spinnerEl = document.getElementById('ip-spinner');
        toastEl = document.getElementById('ip-copy-toast');

        container.addEventListener('click', copyIP);
        container.setAttribute('title', '点击复制 IP');

        fetchIP();
    });
})();
