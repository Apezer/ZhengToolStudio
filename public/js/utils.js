// Shared utility functions

(function () {
    'use strict';

    /**
     * Copy text to clipboard with fallback for older browsers
     */
    async function copyToClipboard(text) {
        try {
            await navigator.clipboard.writeText(text);
            return true;
        } catch (err) {
            // Fallback for non-HTTPS or older browsers
            var textarea = document.createElement('textarea');
            textarea.value = text;
            textarea.style.position = 'fixed';
            textarea.style.opacity = '0';
            textarea.style.left = '-9999px';
            document.body.appendChild(textarea);
            textarea.select();
            var success = false;
            try {
                success = document.execCommand('copy');
            } catch (e) {
                // ignore
            }
            document.body.removeChild(textarea);
            return success;
        }
    }

    /**
     * Show a toast notification
     */
    function showToast(message, type, duration) {
        type = type || 'info';
        duration = duration || 2000;

        var toast = document.createElement('div');
        toast.className = 'toast toast-' + type;
        toast.textContent = message;
        document.body.appendChild(toast);

        // Trigger enter animation
        requestAnimationFrame(function () {
            toast.classList.add('toast-visible');
        });

        setTimeout(function () {
            toast.classList.remove('toast-visible');
            toast.addEventListener('transitionend', function () {
                if (toast.parentNode) {
                    toast.parentNode.removeChild(toast);
                }
            });
            // Safety removal in case transitionend doesn't fire
            setTimeout(function () {
                if (toast.parentNode) {
                    toast.parentNode.removeChild(toast);
                }
            }, 500);
        }, duration);
    }

    // Expose globally
    window.Utils = {
        copyToClipboard: copyToClipboard,
        showToast: showToast
    };
})();
