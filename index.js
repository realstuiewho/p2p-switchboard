const { WebSocketServer } = require('ws');

const port = process.env.PORT || 8080;
const wss = new WebSocketServer({ port });

// Tracks active verbal room names and their matching device connections
const activeRooms = new Map();

wss.on('connection', (ws) => {
    let currentRoom = null;

    ws.on('message', (message) => {
        const payload = message.toString();
        
        // Flow A: A device is looking for a room name
        if (payload.startsWith("LOOKING_FOR|")) {
            const roomName = payload.split("|")[1];
            currentRoom = roomName;
            
            if (activeRooms.has(roomName)) {
                // Connection matched! Pass the sender's details to the receiver
                const senderData = activeRooms.get(roomName);
                ws.send(senderData);
            }
        } 
        // Flow B: A device is broadcasting its room coordinates
        else if (payload.startsWith("FOUND|")) {
            const roomName = payload.split("|")[1];
            currentRoom = roomName;
            activeRooms.set(roomName, payload);
        }
        // Flow C: Receiver accepts, forward the signal back to the sender
        else if (payload.startsWith("ACCEPT|")) {
            const roomName = payload.split("|")[1];
            // Broadcast the acceptance to all connected nodes in this room channel
            wss.clients.forEach((client) => {
                if (client !== ws && client.readyState === 1) {
                    client.send(payload);
                }
            });
        }
    });

    ws.on('close', () => {
        if (currentRoom) {
            activeRooms.delete(currentRoom);
        }
    });
});

console.log(`Private Switchboard active on port ${port}`);
