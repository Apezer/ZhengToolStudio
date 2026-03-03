const express = require('express');
const http = require('http');
const { WebSocketServer } = require('ws');
const path = require('path');

const PORT = process.env.PORT || 3000;

// --- Express: serve static files ---
const app = express();
app.use(express.static(path.join(__dirname, 'public')));

const server = http.createServer(app);

// --- WebSocket: room-based clipboard relay ---
const wss = new WebSocketServer({ server, maxPayload: 10 * 1024 * 1024 }); // 10MB

// Room storage: Map<roomCode, Set<ws>>
const rooms = new Map();

const CODE_CHARS = '0123456789';
const CODE_LENGTH = 4;

function generateCode() {
    let code = '';
    for (let i = 0; i < CODE_LENGTH; i++) {
        code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
    }
    return code;
}

function generateUniqueCode() {
    let code;
    let attempts = 0;
    do {
        code = generateCode();
        attempts++;
    } while (rooms.has(code) && attempts < 100);
    return code;
}

function broadcastToRoom(roomCode, message, excludeWs) {
    const clients = rooms.get(roomCode);
    if (!clients) return;
    const data = JSON.stringify(message);
    clients.forEach(function (ws) {
        if (ws !== excludeWs && ws.readyState === 1) {
            ws.send(data);
        }
    });
}

function getRoomCount(roomCode) {
    const clients = rooms.get(roomCode);
    return clients ? clients.size : 0;
}

function removeFromRoom(ws) {
    const roomCode = ws._roomCode;
    if (!roomCode) return;

    const clients = rooms.get(roomCode);
    if (clients) {
        clients.delete(ws);
        // Notify remaining clients of updated count
        broadcastToRoom(roomCode, {
            type: 'peercount',
            count: clients.size
        });
        // Clean up empty rooms
        if (clients.size === 0) {
            rooms.delete(roomCode);
        }
    }
    ws._roomCode = null;
}

wss.on('connection', function (ws) {
    ws._roomCode = null;

    ws.on('message', function (raw) {
        let msg;
        try {
            msg = JSON.parse(raw);
        } catch (e) {
            return;
        }

        switch (msg.type) {
            case 'create': {
                // Leave any existing room first
                removeFromRoom(ws);

                const code = generateUniqueCode();
                const clients = new Set();
                clients.add(ws);
                rooms.set(code, clients);
                ws._roomCode = code;

                ws.send(JSON.stringify({
                    type: 'created',
                    code: code,
                    count: 1
                }));
                break;
            }

            case 'join': {
                const code = (msg.code || '').toUpperCase();
                if (!rooms.has(code)) {
                    ws.send(JSON.stringify({
                        type: 'error',
                        message: '房间不存在或已关闭'
                    }));
                    return;
                }

                // Leave any existing room first
                removeFromRoom(ws);

                const clients = rooms.get(code);
                clients.add(ws);
                ws._roomCode = code;

                ws.send(JSON.stringify({
                    type: 'joined',
                    code: code,
                    count: clients.size
                }));

                // Notify all clients of updated count
                broadcastToRoom(code, {
                    type: 'peercount',
                    count: clients.size
                });
                break;
            }

            case 'text':
            case 'image': {
                const roomCode = ws._roomCode;
                if (!roomCode) return;
                // Relay to all other clients in the room
                broadcastToRoom(roomCode, {
                    type: msg.type,
                    text: msg.text,
                    data: msg.data,
                    name: msg.name,
                    timestamp: Date.now()
                }, ws);
                break;
            }

            case 'leave': {
                removeFromRoom(ws);
                ws.send(JSON.stringify({ type: 'left' }));
                break;
            }
        }
    });

    ws.on('close', function () {
        removeFromRoom(ws);
    });
});

server.listen(PORT, function () {
    console.log('ZhengToolStudio server running at http://localhost:' + PORT);
});
