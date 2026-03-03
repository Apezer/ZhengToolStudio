// WebSocket manager: create/join room, send/receive text via server relay

(function () {
    'use strict';

    function WsManager() {
        this.ws = null;
        this.roomCode = null;
        this.status = 'disconnected'; // disconnected | connecting | connected
        this._listeners = {};
        this._reconnectAttempts = 0;
        this._maxReconnectAttempts = 3;
    }

    // Simple event emitter
    WsManager.prototype.on = function (event, fn) {
        if (!this._listeners[event]) this._listeners[event] = [];
        this._listeners[event].push(fn);
    };

    WsManager.prototype._emit = function (event, data) {
        var fns = this._listeners[event];
        if (fns) fns.forEach(function (fn) { fn(data); });
    };

    /**
     * Connect to WebSocket server
     */
    WsManager.prototype._connect = function () {
        var self = this;
        return new Promise(function (resolve, reject) {
            // Build WebSocket URL from current page location
            var protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
            var url = protocol + '//' + location.host;

            self.ws = new WebSocket(url);

            self.ws.onopen = function () {
                self._reconnectAttempts = 0;
                resolve();
            };

            self.ws.onerror = function () {
                reject(new Error('WebSocket 连接失败'));
            };

            self.ws.onclose = function () {
                if (self.status === 'connected') {
                    self.status = 'disconnected';
                    self._emit('statuschange', { status: 'disconnected' });
                    self._emit('error', { message: '与服务器的连接已断开' });
                }
            };

            self.ws.onmessage = function (event) {
                var msg;
                try {
                    msg = JSON.parse(event.data);
                } catch (e) {
                    return;
                }
                self._handleMessage(msg);
            };
        });
    };

    /**
     * Create a room
     */
    WsManager.prototype.createRoom = function () {
        var self = this;
        self._emit('statuschange', { status: 'connecting' });

        return self._connect().then(function () {
            return new Promise(function (resolve, reject) {
                var timeout = setTimeout(function () {
                    reject(new Error('创建房间超时'));
                }, 10000);

                // Listen for 'created' response
                self._onceMessage = function (msg) {
                    if (msg.type === 'created') {
                        clearTimeout(timeout);
                        self.roomCode = msg.code;
                        self.status = 'connected';
                        self._emit('statuschange', { status: 'connected' });
                        self._emit('peercount', { count: msg.count });
                        resolve(msg.code);
                        return true; // consumed
                    }
                    if (msg.type === 'error') {
                        clearTimeout(timeout);
                        reject(new Error(msg.message));
                        return true;
                    }
                    return false;
                };

                self.ws.send(JSON.stringify({ type: 'create' }));
            });
        }).catch(function (err) {
            self.status = 'disconnected';
            self._emit('statuschange', { status: 'disconnected' });
            self._emit('error', { message: '创建房间失败: ' + err.message });
            self.cleanup();
            throw err;
        });
    };

    /**
     * Join a room by code
     */
    WsManager.prototype.joinRoom = function (code) {
        var self = this;
        code = code.toUpperCase();
        self._emit('statuschange', { status: 'connecting' });

        return self._connect().then(function () {
            return new Promise(function (resolve, reject) {
                var timeout = setTimeout(function () {
                    reject(new Error('加入房间超时'));
                }, 10000);

                self._onceMessage = function (msg) {
                    if (msg.type === 'joined') {
                        clearTimeout(timeout);
                        self.roomCode = msg.code;
                        self.status = 'connected';
                        self._emit('statuschange', { status: 'connected' });
                        self._emit('peercount', { count: msg.count });
                        resolve();
                        return true;
                    }
                    if (msg.type === 'error') {
                        clearTimeout(timeout);
                        reject(new Error(msg.message));
                        return true;
                    }
                    return false;
                };

                self.ws.send(JSON.stringify({ type: 'join', code: code }));
            });
        }).catch(function (err) {
            self.status = 'disconnected';
            self._emit('statuschange', { status: 'disconnected' });
            self._emit('error', { message: '加入房间失败: ' + err.message });
            self.cleanup();
            throw err;
        });
    };

    /**
     * Send text to room
     */
    WsManager.prototype.sendText = function (text) {
        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            this.ws.send(JSON.stringify({ type: 'text', text: text }));
        }
    };

    /**
     * Send image (base64) to room
     */
    WsManager.prototype.sendImage = function (base64Data, fileName) {
        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            this.ws.send(JSON.stringify({ type: 'image', data: base64Data, name: fileName }));
        }
    };

    /**
     * Disconnect from room and server
     */
    WsManager.prototype.disconnect = function () {
        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            this.ws.send(JSON.stringify({ type: 'leave' }));
        }
        this.cleanup();
        this.status = 'disconnected';
        this._emit('statuschange', { status: 'disconnected' });
    };

    /**
     * Clean up WebSocket connection
     */
    WsManager.prototype.cleanup = function () {
        if (this.ws) {
            this.ws.onclose = null; // Prevent triggering disconnect handler
            this.ws.close();
            this.ws = null;
        }
        this.roomCode = null;
        this._onceMessage = null;
    };

    // --- Private ---

    WsManager.prototype._handleMessage = function (msg) {
        // Check if there's a one-time handler waiting
        if (this._onceMessage) {
            if (this._onceMessage(msg)) {
                this._onceMessage = null;
                return;
            }
        }

        switch (msg.type) {
            case 'text':
                this._emit('textreceived', { text: msg.text, timestamp: msg.timestamp });
                break;
            case 'image':
                this._emit('imagereceived', { data: msg.data, name: msg.name, timestamp: msg.timestamp });
                break;
            case 'peercount':
                this._emit('peercount', { count: msg.count });
                break;
            case 'error':
                this._emit('error', { message: msg.message });
                break;
        }
    };

    // Expose globally
    window.WsManager = WsManager;
})();
