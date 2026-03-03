// Clipboard tool UI logic

(function () {
    'use strict';

    var MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5MB

    function ClipboardApp() {
        this.manager = new WsManager();
        this.pendingImageData = null;
        this.pendingImageName = null;
        this.bindDOM();
        this.bindEvents();
    }

    ClipboardApp.prototype.bindDOM = function () {
        this.el = {
            // Room connection
            createBtn: document.getElementById('create-room-btn'),
            joinBtn: document.getElementById('join-room-btn'),
            roomCodeInput: document.getElementById('room-code-input'),
            disconnectBtn: document.getElementById('disconnect-btn'),
            copyCodeBtn: document.getElementById('copy-code-btn'),

            // Status
            statusDot: document.getElementById('status-dot'),
            statusText: document.getElementById('status-text'),
            roomCodeDisplay: document.getElementById('room-code-display'),
            peerCount: document.getElementById('peer-count'),

            // Text
            textInput: document.getElementById('text-input'),
            sendBtn: document.getElementById('send-btn'),
            clearTextBtn: document.getElementById('clear-text-btn'),

            // Image upload
            imageDropZone: document.getElementById('image-drop-zone'),
            imageInput: document.getElementById('image-input'),
            imagePreviewWrap: document.getElementById('image-preview-wrap'),
            imagePreview: document.getElementById('image-preview'),
            imageRemoveBtn: document.getElementById('image-remove-btn'),
            sendImageBtn: document.getElementById('send-image-btn'),

            // Received
            receivedText: document.getElementById('received-text'),
            receivedImageWrap: document.getElementById('received-image-wrap'),
            receivedImage: document.getElementById('received-image'),
            copyReceivedBtn: document.getElementById('copy-received-btn'),
            downloadReceivedBtn: document.getElementById('download-received-btn'),

            // Sections
            connectSection: document.getElementById('connect-section'),
            connectedSection: document.getElementById('connected-section'),
            clipboardSection: document.getElementById('clipboard-section')
        };
    };

    ClipboardApp.prototype.bindEvents = function () {
        var self = this;

        // Room events
        this.el.createBtn.addEventListener('click', function () { self.createRoom(); });
        this.el.joinBtn.addEventListener('click', function () { self.joinRoom(); });
        this.el.disconnectBtn.addEventListener('click', function () { self.disconnect(); });
        this.el.copyCodeBtn.addEventListener('click', function () { self.copyRoomCode(); });

        // Text events
        this.el.sendBtn.addEventListener('click', function () { self.sendText(); });
        this.el.copyReceivedBtn.addEventListener('click', function () { self.copyReceived(); });
        this.el.clearTextBtn.addEventListener('click', function () {
            self.el.textInput.value = '';
            self.el.textInput.focus();
        });
        this.el.textInput.addEventListener('keydown', function (e) {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                self.sendText();
            }
        });

        // Image events
        this.el.imageDropZone.addEventListener('click', function () { self.el.imageInput.click(); });
        this.el.imageInput.addEventListener('change', function () { self.handleImageSelect(this.files); });
        this.el.imageRemoveBtn.addEventListener('click', function () { self.clearImagePreview(); });
        this.el.sendImageBtn.addEventListener('click', function () { self.sendImage(); });

        // Drag & drop
        this.el.imageDropZone.addEventListener('dragover', function (e) {
            e.preventDefault();
            this.classList.add('dragover');
        });
        this.el.imageDropZone.addEventListener('dragleave', function () {
            this.classList.remove('dragover');
        });
        this.el.imageDropZone.addEventListener('drop', function (e) {
            e.preventDefault();
            this.classList.remove('dragover');
            self.handleImageSelect(e.dataTransfer.files);
        });

        // Room code input
        this.el.roomCodeInput.addEventListener('input', function () {
            this.value = this.value.replace(/[^0-9]/g, '');
            self.el.joinBtn.disabled = this.value.length !== 4;
        });
        this.el.roomCodeInput.addEventListener('keydown', function (e) {
            if (e.key === 'Enter' && this.value.length === 4) {
                self.joinRoom();
            }
        });

        // WsManager events
        this.manager.on('statuschange', function (data) { self.onStatusChange(data); });
        this.manager.on('textreceived', function (data) { self.onTextReceived(data); });
        this.manager.on('imagereceived', function (data) { self.onImageReceived(data); });
        this.manager.on('peercount', function (data) { self.onPeerCount(data); });
        this.manager.on('error', function (data) { self.onError(data); });
    };

    // --- Image handling ---

    ClipboardApp.prototype.handleImageSelect = function (files) {
        if (!files || !files.length) return;
        var file = files[0];

        if (!file.type.startsWith('image/')) {
            Utils.showToast('请选择图片文件', 'warning');
            return;
        }
        if (file.size > MAX_IMAGE_SIZE) {
            Utils.showToast('图片不能超过 5MB', 'warning');
            return;
        }

        var self = this;
        var reader = new FileReader();
        reader.onload = function (e) {
            self.pendingImageData = e.target.result;
            self.pendingImageName = file.name;
            self.el.imagePreview.src = self.pendingImageData;
            self.el.imagePreviewWrap.classList.remove('hidden');
            self.el.imageDropZone.classList.add('hidden');
            self.el.sendImageBtn.classList.remove('hidden');
        };
        reader.readAsDataURL(file);

        // Reset input so the same file can be selected again
        this.el.imageInput.value = '';
    };

    ClipboardApp.prototype.clearImagePreview = function () {
        this.pendingImageData = null;
        this.pendingImageName = null;
        this.el.imagePreview.src = '';
        this.el.imagePreviewWrap.classList.add('hidden');
        this.el.imageDropZone.classList.remove('hidden');
        this.el.sendImageBtn.classList.add('hidden');
    };

    ClipboardApp.prototype.sendImage = function () {
        if (!this.pendingImageData) {
            Utils.showToast('请先选择图片', 'warning');
            return;
        }
        this.manager.sendImage(this.pendingImageData, this.pendingImageName);
        Utils.showToast('图片已发送', 'success');
    };

    // --- Room ---

    ClipboardApp.prototype.createRoom = function () {
        var self = this;
        this.el.createBtn.disabled = true;
        this.el.createBtn.textContent = '正在创建...';

        this.manager.createRoom().then(function (code) {
            self.el.roomCodeDisplay.textContent = code;
        }).catch(function () {
        }).finally(function () {
            self.el.createBtn.disabled = false;
            self.el.createBtn.textContent = '创建房间';
        });
    };

    ClipboardApp.prototype.joinRoom = function () {
        var code = this.el.roomCodeInput.value.trim();
        if (code.length !== 4) return;

        var self = this;
        this.el.joinBtn.disabled = true;
        this.el.joinBtn.textContent = '正在加入...';

        this.manager.joinRoom(code).then(function () {
            self.el.roomCodeDisplay.textContent = code;
        }).catch(function () {
        }).finally(function () {
            self.el.joinBtn.disabled = false;
            self.el.joinBtn.textContent = '加入';
            self.el.joinBtn.disabled = self.el.roomCodeInput.value.length !== 4;
        });
    };

    ClipboardApp.prototype.sendText = function () {
        var text = this.el.textInput.value;
        if (!text.trim()) {
            Utils.showToast('请输入要发送的文本', 'warning');
            return;
        }
        this.manager.sendText(text);
        Utils.showToast('已发送', 'success');
    };

    ClipboardApp.prototype.disconnect = function () {
        this.manager.disconnect();
        this.resetReceived();
        this.clearImagePreview();
        this.el.roomCodeInput.value = '';
    };

    ClipboardApp.prototype.copyReceived = function () {
        var text = this.el.receivedText.textContent;
        if (this.el.receivedText.classList.contains('placeholder')) {
            Utils.showToast('暂无接收到的文本', 'warning');
            return;
        }
        Utils.copyToClipboard(text).then(function (ok) {
            Utils.showToast(ok ? '已复制到剪切板' : '复制失败，请手动选择复制', ok ? 'success' : 'error');
        });
    };

    ClipboardApp.prototype.copyRoomCode = function () {
        var code = this.el.roomCodeDisplay.textContent;
        Utils.copyToClipboard(code).then(function (ok) {
            if (ok) Utils.showToast('房间码已复制', 'success');
        });
    };

    ClipboardApp.prototype.resetReceived = function () {
        this.el.receivedText.textContent = '等待其他设备发送内容...';
        this.el.receivedText.classList.add('placeholder');
        this.el.receivedText.classList.remove('hidden');
        this.el.receivedImageWrap.classList.add('hidden');
        this.el.copyReceivedBtn.classList.remove('hidden');
        this.el.downloadReceivedBtn.classList.add('hidden');
    };

    // --- Event handlers ---

    ClipboardApp.prototype.onStatusChange = function (data) {
        var status = data.status;

        this.el.statusDot.className = 'status-dot';
        if (status === 'connected') {
            this.el.statusDot.classList.add('connected');
            this.el.statusText.textContent = '已连接';
        } else if (status === 'connecting') {
            this.el.statusDot.classList.add('connecting');
            this.el.statusText.textContent = '连接中...';
        } else {
            this.el.statusText.textContent = '未连接';
        }

        if (status === 'connected') {
            this.el.connectSection.classList.add('hidden');
            this.el.connectedSection.classList.remove('hidden');
            this.el.clipboardSection.classList.remove('hidden');
        } else {
            this.el.connectSection.classList.remove('hidden');
            this.el.connectedSection.classList.add('hidden');
            this.el.clipboardSection.classList.add('hidden');
        }
    };

    ClipboardApp.prototype.onTextReceived = function (data) {
        // Show text, hide image
        this.el.receivedText.textContent = data.text;
        this.el.receivedText.classList.remove('placeholder', 'hidden');
        this.el.receivedImageWrap.classList.add('hidden');
        this.el.copyReceivedBtn.classList.remove('hidden');
        this.el.downloadReceivedBtn.classList.add('hidden');

        this.el.receivedText.classList.remove('highlight-flash');
        void this.el.receivedText.offsetWidth;
        this.el.receivedText.classList.add('highlight-flash');
    };

    ClipboardApp.prototype.onImageReceived = function (data) {
        // Show image, hide text
        this.el.receivedImage.src = data.data;
        this.el.receivedImageWrap.classList.remove('hidden');
        this.el.receivedText.classList.add('hidden');
        this.el.copyReceivedBtn.classList.add('hidden');
        this.el.downloadReceivedBtn.href = data.data;
        this.el.downloadReceivedBtn.download = data.name || 'image.png';
        this.el.downloadReceivedBtn.classList.remove('hidden');

        this.el.receivedImageWrap.classList.remove('highlight-flash');
        void this.el.receivedImageWrap.offsetWidth;
        this.el.receivedImageWrap.classList.add('highlight-flash');
    };

    ClipboardApp.prototype.onPeerCount = function (data) {
        this.el.peerCount.textContent = data.count;
    };

    ClipboardApp.prototype.onError = function (data) {
        Utils.showToast(data.message, 'error', 3000);
    };

    document.addEventListener('DOMContentLoaded', function () {
        new ClipboardApp();
    });
})();
