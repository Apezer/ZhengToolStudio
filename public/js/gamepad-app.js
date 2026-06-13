// Gamepad tester powered by the browser Gamepad API.
(function () {
    'use strict';

    var BUTTON_LABELS = [
        'A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT',
        'Select', 'Start', 'L3', 'R3', 'Up', 'Down', 'Left', 'Right', 'Home'
    ];
    var VISUAL_BUTTONS = {
        0: 'visual-a',
        1: 'visual-b',
        2: 'visual-x',
        3: 'visual-y',
        4: 'visual-lb',
        5: 'visual-rb',
        8: 'visual-select',
        9: 'visual-start',
        12: 'visual-up',
        13: 'visual-down',
        14: 'visual-left',
        15: 'visual-right'
    };

    function formatNumber(value) {
        return (Math.round(value * 1000) / 1000).toFixed(3);
    }

    function clamp(value, min, max) {
        return Math.max(min, Math.min(max, value));
    }

    function GamepadApp() {
        this.activeIndex = null;
        this.rafId = null;
        this.lastTimestamp = 0;
        this.lastFrameTime = performance.now();
        this.sampleTimes = [];
        this.deadzone = 0.08;
        this.bindDOM();
        this.bindEvents();
        this.bindControllerScale();
        this.buildButtonGrid();
        this.scan();
        this.loop();
    }

    GamepadApp.prototype.bindDOM = function () {
        this.el = {
            statusDot: document.getElementById('status-dot'),
            statusText: document.getElementById('status-text'),
            controller: document.getElementById('gamepad-controller'),
            controllerStage: document.querySelector('.xbox-controller-stage'),
            deviceName: document.getElementById('gamepad-device-name'),
            deviceMeta: document.getElementById('gamepad-device-meta'),
            refreshBtn: document.getElementById('refresh-gamepads-btn'),
            vibrationModeBtns: document.querySelectorAll('[data-vibration-mode]'),
            vibrationHint: document.getElementById('vibration-hint'),
            emptyState: document.getElementById('gamepad-empty-state'),
            dashboard: document.getElementById('gamepad-dashboard'),
            buttonGrid: document.getElementById('button-grid'),
            hzValue: document.getElementById('hz-value'),
            timestampValue: document.getElementById('timestamp-value'),
            driftValue: document.getElementById('drift-value'),
            vibrationValue: document.getElementById('vibration-value'),
            vibrationStatusPill: document.getElementById('vibration-status-pill'),
            leftAxisSummary: document.getElementById('axis-left-summary'),
            rightAxisSummary: document.getElementById('axis-right-summary'),
            miniLeftStickDot: document.getElementById('mini-left-stick-dot'),
            miniRightStickDot: document.getElementById('mini-right-stick-dot'),
            leftTriggerStatusFill: document.getElementById('trigger-left-fill'),
            rightTriggerStatusFill: document.getElementById('trigger-right-fill'),
            leftTriggerStatusValue: document.getElementById('trigger-left-value'),
            rightTriggerStatusValue: document.getElementById('trigger-right-value'),
            leftStickDot: document.querySelector('[data-name="stick-1"]'),
            rightStickDot: document.querySelector('[data-name="stick-2"]'),
            leftTriggerFill: document.querySelector('[data-name="button-left-shoulder-bottom"]'),
            rightTriggerFill: document.querySelector('[data-name="button-right-shoulder-bottom"]')
        };
    };

    GamepadApp.prototype.bindEvents = function () {
        var self = this;

        window.addEventListener('gamepadconnected', function (event) {
            self.activeIndex = event.gamepad.index;
            self.scan();
            if (window.Utils) Utils.showToast('手柄已连接', 'success');
        });

        window.addEventListener('gamepaddisconnected', function () {
            self.scan();
            if (window.Utils) Utils.showToast('手柄已断开', 'warning');
        });

        this.el.refreshBtn.addEventListener('click', function () {
            self.scan();
        });

        this.el.vibrationModeBtns.forEach(function (btn) {
            btn.addEventListener('click', function () {
                self.vibrate(this.getAttribute('data-vibration-mode'));
            });
        });
    };

    GamepadApp.prototype.bindControllerScale = function () {
        var stage = this.el.controllerStage;
        if (!stage) return;

        function updateScale() {
            var width = stage.getBoundingClientRect().width;
            stage.style.setProperty('--controller-scale', Math.min(width / 750, 1));
        }

        updateScale();
        if (window.ResizeObserver) {
            new ResizeObserver(updateScale).observe(stage);
        } else {
            window.addEventListener('resize', updateScale);
        }
    };

    GamepadApp.prototype.buildButtonGrid = function () {
        var html = '';
        for (var i = 0; i < 20; i++) {
            html += '<div class="button-chip" id="button-chip-' + i + '">' +
                '<span>' + (BUTTON_LABELS[i] || ('B' + i)) + '</span>' +
                '<span id="button-value-' + i + '">0.00</span>' +
                '</div>';
        }
        this.el.buttonGrid.innerHTML = html;
    };

    GamepadApp.prototype.getGamepads = function () {
        if (!navigator.getGamepads) return [];
        return Array.prototype.slice.call(navigator.getGamepads()).filter(Boolean);
    };

    GamepadApp.prototype.getActiveGamepad = function () {
        var pads = this.getGamepads();
        if (!pads.length) return null;
        var selected = pads.find(function (pad) { return pad.index === this.activeIndex; }, this);
        return selected || pads[0];
    };

    GamepadApp.prototype.scan = function () {
        var pad = this.getActiveGamepad();
        if (pad) {
            this.activeIndex = pad.index;
            this.setConnected(pad);
        } else {
            this.setDisconnected();
        }
    };

    GamepadApp.prototype.setConnected = function (pad) {
        this.el.statusDot.className = 'status-dot connected';
        this.el.statusText.textContent = '已连接';
        this.el.deviceName.textContent = pad.id || '未知手柄';
        this.el.deviceMeta.innerHTML =
            '<span class="gamepad-pill">索引 ' + pad.index + '</span>' +
            '<span class="gamepad-pill">' + pad.buttons.length + ' 个按键</span>' +
            '<span class="gamepad-pill">' + pad.axes.length + ' 个轴</span>' +
            '<span class="gamepad-pill">' + (pad.mapping || 'standard') + '</span>';
        this.el.emptyState.classList.add('hidden');
        this.el.dashboard.classList.remove('hidden');
        if (this.el.controller) this.el.controller.classList.remove('disconnected');
    };

    GamepadApp.prototype.setDisconnected = function () {
        this.activeIndex = null;
        this.el.statusDot.className = 'status-dot';
        this.el.statusText.textContent = '未连接';
        this.el.deviceName.textContent = '未检测到手柄';
        this.el.deviceMeta.innerHTML = '<span class="gamepad-pill">请连接手柄并按任意键</span>';
        this.el.emptyState.classList.add('hidden');
        this.el.dashboard.classList.remove('hidden');
        this.setVibrationButtonsEnabled(false);
        if (this.el.vibrationStatusPill) {
            this.el.vibrationStatusPill.textContent = '未检测';
            this.el.vibrationStatusPill.classList.remove('supported');
        }
        if (this.el.vibrationHint) {
            this.el.vibrationHint.textContent = '连接支持震动的手柄后可测试';
        }
        if (this.el.controller) {
            this.el.controller.classList.remove('disconnected');
            this.resetControllerVisual();
        }
    };

    GamepadApp.prototype.resetControllerVisual = function () {
        if (!this.el.controller) return;
        this.el.controller.querySelectorAll('.pressed').forEach(function (el) {
            el.classList.remove('pressed');
        });
        this.el.controller.querySelectorAll('.trigger').forEach(function (el) {
            el.style.opacity = 0;
        });
        this.el.controller.querySelectorAll('.stick').forEach(function (el) {
            el.style.marginLeft = '0px';
            el.style.marginTop = '0px';
        });
    };

    GamepadApp.prototype.loop = function () {
        var self = this;
        var pad = this.getActiveGamepad();
        if (pad) {
            this.activeIndex = pad.index;
            this.setConnected(pad);
            this.render(pad);
        }
        this.rafId = requestAnimationFrame(function () { self.loop(); });
    };

    GamepadApp.prototype.render = function (pad) {
        this.renderButtons(pad);
        this.renderAxes(pad);
        this.renderMetrics(pad);
    };

    GamepadApp.prototype.renderButtons = function (pad) {
        for (var i = 0; i < 20; i++) {
            var button = pad.buttons[i];
            var value = button ? button.value : 0;
            var pressed = button ? button.pressed || value > 0.5 : false;
            var chip = document.getElementById('button-chip-' + i);
            var valueEl = document.getElementById('button-value-' + i);

            if (chip) chip.classList.toggle('pressed', pressed);
            if (valueEl) valueEl.textContent = value.toFixed(2);

            if (VISUAL_BUTTONS[i]) {
                var visual = document.getElementById(VISUAL_BUTTONS[i]);
                if (visual) visual.classList.toggle('pressed', pressed);
            }
        }

        this.toggleControl('button-1', pad.buttons[0]);
        this.toggleControl('button-2', pad.buttons[1]);
        this.toggleControl('button-3', pad.buttons[2]);
        this.toggleControl('button-4', pad.buttons[3]);
        this.toggleControl('button-left-shoulder-top', pad.buttons[4]);
        this.toggleControl('button-right-shoulder-top', pad.buttons[5]);
        this.toggleControl('button-select', pad.buttons[8]);
        this.toggleControl('button-start', pad.buttons[9]);
        this.toggleControl('stick-1', pad.buttons[10]);
        this.toggleControl('stick-2', pad.buttons[11]);
        this.toggleControl('button-dpad-top', pad.buttons[12]);
        this.toggleControl('button-dpad-bottom', pad.buttons[13]);
        this.toggleControl('button-dpad-left', pad.buttons[14]);
        this.toggleControl('button-dpad-right', pad.buttons[15]);

        var lt = pad.buttons[6] ? pad.buttons[6].value : 0;
        var rt = pad.buttons[7] ? pad.buttons[7].value : 0;
        this.updateTrigger(this.el.leftTriggerFill, lt);
        this.updateTrigger(this.el.rightTriggerFill, rt);
        this.updateTriggerStatus(this.el.leftTriggerStatusFill, this.el.leftTriggerStatusValue, lt);
        this.updateTriggerStatus(this.el.rightTriggerStatusFill, this.el.rightTriggerStatusValue, rt);
    };

    GamepadApp.prototype.toggleControl = function (name, button) {
        if (!this.el.controller) return;
        var el = this.el.controller.querySelector('[data-name="' + name + '"]');
        if (!el) return;
        var value = button ? button.value : 0;
        el.classList.toggle('pressed', value > 0.25 || !!(button && button.pressed));
    };

    GamepadApp.prototype.renderAxes = function (pad) {
        var axes = pad.axes || [];
        this.updateAxis('left-x', axes[0] || 0);
        this.updateAxis('left-y', axes[1] || 0);
        this.updateAxis('right-x', axes[2] || 0);
        this.updateAxis('right-y', axes[3] || 0);
        this.updateStick(this.el.leftStickDot, axes[0] || 0, axes[1] || 0);
        this.updateStick(this.el.rightStickDot, axes[2] || 0, axes[3] || 0);
        this.updateMiniStick(this.el.miniLeftStickDot, axes[0] || 0, axes[1] || 0);
        this.updateMiniStick(this.el.miniRightStickDot, axes[2] || 0, axes[3] || 0);
        if (this.el.leftAxisSummary) {
            this.el.leftAxisSummary.textContent = formatNumber(axes[0] || 0) + ' / ' + formatNumber(axes[1] || 0);
        }
        if (this.el.rightAxisSummary) {
            this.el.rightAxisSummary.textContent = formatNumber(axes[2] || 0) + ' / ' + formatNumber(axes[3] || 0);
        }
    };

    GamepadApp.prototype.updateAxis = function (name, value) {
        var fill = document.getElementById('axis-' + name + '-fill');
        var text = document.getElementById('axis-' + name + '-value');
        var pct = clamp(value, -1, 1) * 50;
        if (fill) {
            fill.style.left = pct >= 0 ? '50%' : (50 + pct) + '%';
            fill.style.width = Math.abs(pct) + '%';
        }
        if (text) text.textContent = formatNumber(value);
    };

    GamepadApp.prototype.updateStick = function (dot, x, y) {
        if (!dot) return;
        var max = 28;
        var nextX = clamp(x, -1, 1) * max;
        var nextY = clamp(y, -1, 1) * max;

        if (dot.namespaceURI === 'http://www.w3.org/2000/svg') {
            var baseX = dot.id === 'left-stick-dot' ? 160 : 420;
            var baseY = dot.id === 'left-stick-dot' ? 220 : 332;
            dot.setAttribute('cx', baseX + nextX);
            dot.setAttribute('cy', baseY + nextY);
            dot.classList.toggle('pressed', Math.hypot(x, y) > this.deadzone);
        } else {
            dot.style.marginLeft = nextX + 'px';
            dot.style.marginTop = nextY + 'px';
        }
    };

    GamepadApp.prototype.updateMiniStick = function (dot, x, y) {
        if (!dot) return;
        var max = 34;
        var nextX = clamp(x, -1, 1) * max;
        var nextY = clamp(y, -1, 1) * max;
        var drifting = Math.hypot(x, y) > this.deadzone;
        dot.style.transform = 'translate(calc(-50% + ' + nextX + 'px), calc(-50% + ' + nextY + 'px))';
        dot.classList.toggle('active', drifting);
    };

    GamepadApp.prototype.updateTrigger = function (fill, value) {
        if (!fill) return;
        var pct = clamp(value, 0, 1);
        fill.style.opacity = pct;
    };

    GamepadApp.prototype.updateTriggerStatus = function (fill, text, value) {
        var pct = clamp(value, 0, 1);
        if (fill) fill.style.width = Math.round(pct * 100) + '%';
        if (text) text.textContent = pct.toFixed(2);
    };

    GamepadApp.prototype.renderMetrics = function (pad) {
        var now = performance.now();
        if (pad.timestamp && pad.timestamp !== this.lastTimestamp) {
            this.sampleTimes.push(now - this.lastFrameTime);
            if (this.sampleTimes.length > 40) this.sampleTimes.shift();
            this.lastFrameTime = now;
            this.lastTimestamp = pad.timestamp;
        }

        var avg = this.sampleTimes.length ?
            this.sampleTimes.reduce(function (sum, value) { return sum + value; }, 0) / this.sampleTimes.length : 0;
        this.el.hzValue.textContent = avg ? Math.round(1000 / avg) + ' Hz' : '--';
        this.el.timestampValue.textContent = pad.timestamp ? Math.round(pad.timestamp) : '--';

        var leftDrift = Math.hypot(pad.axes[0] || 0, pad.axes[1] || 0);
        var rightDrift = Math.hypot(pad.axes[2] || 0, pad.axes[3] || 0);
        var drift = Math.max(leftDrift, rightDrift);
        var isDrifting = drift > this.deadzone;
        this.el.driftValue.textContent = Math.round(drift * 100) + '%';
        this.el.driftValue.style.color = isDrifting ? 'var(--md-error)' : 'var(--md-success)';

        var vibrationText = pad.vibrationActuator ? '支持' : '不支持';
        this.el.vibrationValue.textContent = vibrationText;
        if (this.el.vibrationStatusPill) {
            this.el.vibrationStatusPill.textContent = vibrationText;
            this.el.vibrationStatusPill.classList.toggle('supported', !!pad.vibrationActuator);
        }
        if (this.el.vibrationHint) {
            this.el.vibrationHint.textContent = pad.vibrationActuator ? '可调节强度和时长后测试' : '当前浏览器或设备不支持震动';
        }
        this.setVibrationButtonsEnabled(!!pad.vibrationActuator);
    };

    GamepadApp.prototype.setVibrationButtonsEnabled = function (enabled) {
        this.el.vibrationModeBtns.forEach(function (btn) {
            btn.disabled = !enabled;
        });
    };

    GamepadApp.prototype.vibrate = function (mode) {
        var self = this;
        var pad = this.getActiveGamepad();
        if (!pad || !pad.vibrationActuator || !pad.vibrationActuator.playEffect) return;
        var preset = {
            light: { duration: 180, strong: 0.15, weak: 0.45 },
            heavy: { duration: 260, strong: 0.9, weak: 0.05 },
            dual: { duration: 320, strong: 0.75, weak: 0.45 },
            pulse: { duration: 120, strong: 0.7, weak: 0.25, repeat: true }
        }[mode] || { duration: 240, strong: 0.7, weak: 0.35 };

        var totalDuration = preset.repeat ? preset.duration * 2 + 180 : preset.duration;
        self.showVibrationPlaying(mode, totalDuration);

        pad.vibrationActuator.playEffect('dual-rumble', {
            duration: preset.duration,
            strongMagnitude: preset.strong,
            weakMagnitude: preset.weak
        }).then(function () {
            if (preset.repeat) {
                window.setTimeout(function () {
                    pad.vibrationActuator.playEffect('dual-rumble', {
                        duration: preset.duration,
                        strongMagnitude: preset.strong,
                        weakMagnitude: preset.weak
                    }).catch(function () {});
                }, 180);
            }
        }).catch(function () {
            self.hideVibrationPlaying();
            if (window.Utils) Utils.showToast('当前浏览器不允许震动测试', 'warning');
        });
    };

    GamepadApp.prototype.showVibrationPlaying = function (mode, duration) {
        var self = this;
        var btn = document.querySelector('[data-vibration-mode="' + mode + '"]');
        if (btn) btn.classList.add('playing');
        var visual = document.getElementById('vibration-visual');
        if (visual) visual.classList.add('active');
        clearTimeout(this._vibrationTimer);
        this._vibrationTimer = setTimeout(function () {
            self.hideVibrationPlaying();
        }, duration + 50);
    };

    GamepadApp.prototype.hideVibrationPlaying = function () {
        document.querySelectorAll('.vibration-mode-btn.playing').forEach(function (el) {
            el.classList.remove('playing');
        });
        var visual = document.getElementById('vibration-visual');
        if (visual) visual.classList.remove('active');
    };

    document.addEventListener('DOMContentLoaded', function () {
        new GamepadApp();
    });
})();
