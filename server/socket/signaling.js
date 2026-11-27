import {
  logParticipantJoin,
  logParticipantLeave,
  markMeetingEndedInDB,
} from '../controllers/meetingController.js';

/**
 * Socket.IO WebRTC Signaling & Room State Handler
 *
 * In-memory room state:
 * rooms: Map<roomId, Map<socketId, { userName, isHost, audioEnabled, videoEnabled }>>
 */
export const setupSignaling = (io) => {
  // Map of roomId -> Map of socketId -> participant data
  const rooms = new Map();
  // Map of socketId -> { roomId, userName, isHost }
  const socketToRoom = new Map();

  io.on('connection', (socket) => {
    console.log(`[Socket Connected] ID: ${socket.id}`);

    /**
     * 1. Join Room
     * Client sends { roomId, userName, isHost, isAudioMuted, isVideoOff }
     */
    socket.on('join-room', async ({ roomId, userName, isHost = false, audioEnabled = true, videoEnabled = true }) => {
      try {
        if (!roomId || !userName) {
          socket.emit('error-message', { message: 'Room ID and User Name are required to join.' });
          return;
        }

        // Leave previous room if any
        if (socketToRoom.has(socket.id)) {
          const prev = socketToRoom.get(socket.id);
          socket.leave(prev.roomId);
        }

        socket.join(roomId);

        if (!rooms.has(roomId)) {
          rooms.set(roomId, new Map());
        }

        const roomMap = rooms.get(roomId);

        // If no host exists yet and isHost is requested, or if first person, assign host
        const isFirst = roomMap.size === 0;
        const participantHost = isHost || isFirst;

        const participantInfo = {
          socketId: socket.id,
          userName: userName.trim(),
          isHost: participantHost,
          audioEnabled,
          videoEnabled,
          joinedAt: Date.now(),
        };

        // Get list of existing participants in room to send to joining user
        const existingUsers = [];
        roomMap.forEach((user, id) => {
          existingUsers.push({
            socketId: id,
            userName: user.userName,
            isHost: user.isHost,
            audioEnabled: user.audioEnabled,
            videoEnabled: user.videoEnabled,
          });
        });

        // Store new participant
        roomMap.set(socket.id, participantInfo);
        socketToRoom.set(socket.id, { roomId, userName: participantInfo.userName, isHost: participantHost });

        // Log to database
        logParticipantJoin(roomId, participantInfo.userName, socket.id);

        // Notify current user of successful join + existing participants
        socket.emit('room-joined', {
          roomId,
          selfSocketId: socket.id,
          isHost: participantHost,
          existingUsers,
        });

        // Notify others in room that a new user joined
        socket.to(roomId).emit('user-joined', {
          socketId: socket.id,
          userName: participantInfo.userName,
          isHost: participantHost,
          audioEnabled,
          videoEnabled,
        });

        console.log(`[Join] ${participantInfo.userName} (${socket.id}) joined room: ${roomId} (Host: ${participantHost})`);
      } catch (err) {
        console.error('Error handling join-room:', err);
        socket.emit('error-message', { message: 'Failed to join room' });
      }
    });

    /**
     * 2. WebRTC Signaling: Offer, Answer, ICE Candidate
     * Mesh architecture: peers directly exchange offers/answers and candidates
     */
    socket.on('signal', ({ targetSocketId, signalData }) => {
      // Forward signal directly to target socket
      io.to(targetSocketId).emit('signal', {
        senderSocketId: socket.id,
        signalData,
      });
    });

    /**
     * 3. Toggle media state (Mic / Camera / Screen)
     */
    socket.on('toggle-media', ({ mediaType, enabled }) => {
      const info = socketToRoom.get(socket.id);
      if (!info) return;

      const { roomId } = info;
      const roomMap = rooms.get(roomId);
      if (roomMap && roomMap.has(socket.id)) {
        const participant = roomMap.get(socket.id);
        if (mediaType === 'audio') participant.audioEnabled = enabled;
        if (mediaType === 'video') participant.videoEnabled = enabled;
      }

      // Broadcast to room
      socket.to(roomId).emit('user-media-toggled', {
        socketId: socket.id,
        mediaType,
        enabled,
      });
    });

    /**
     * 4. In-room text chat messages
     */
    socket.on('chat-message', ({ text }) => {
      const info = socketToRoom.get(socket.id);
      if (!info || !text || !text.trim()) return;

      const messagePayload = {
        id: `${socket.id}-${Date.now()}`,
        senderSocketId: socket.id,
        senderName: info.userName,
        text: text.trim(),
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      // Broadcast to all participants in room including sender
      io.in(info.roomId).emit('chat-message', messagePayload);
    });

    /**
     * 5. Host controls: Mute participant remotely
     */
    socket.on('mute-participant', ({ targetSocketId }) => {
      const info = socketToRoom.get(socket.id);
      if (!info || !info.isHost) return;

      io.to(targetSocketId).emit('host-muted-you');
      io.in(info.roomId).emit('user-media-toggled', {
        socketId: targetSocketId,
        mediaType: 'audio',
        enabled: false,
      });
    });

    /**
     * 6. Host controls: Remove participant
     */
    socket.on('remove-participant', ({ targetSocketId }) => {
      const info = socketToRoom.get(socket.id);
      if (!info || !info.isHost) return;

      io.to(targetSocketId).emit('removed-by-host');
      const targetSocket = io.sockets.sockets.get(targetSocketId);
      if (targetSocket) {
        targetSocket.leave(info.roomId);
        handleLeaveOrDisconnect(targetSocket);
      }
    });

    /**
     * 7. Host controls: End meeting for everyone
     */
    socket.on('end-meeting', async () => {
      const info = socketToRoom.get(socket.id);
      if (!info || !info.isHost) return;

      const { roomId } = info;
      console.log(`[Meeting Ended by Host] Room: ${roomId}`);

      // Notify database
      await markMeetingEndedInDB(roomId);

      // Broadcast meeting-ended to entire room
      io.in(roomId).emit('meeting-ended', { reason: 'The host has ended the meeting.' });

      // Clean up room state
      if (rooms.has(roomId)) {
        const roomMap = rooms.get(roomId);
        roomMap.forEach((_, sId) => {
          socketToRoom.delete(sId);
        });
        rooms.delete(roomId);
      }
    });

    /**
     * 8. User voluntarily leaves
     */
    socket.on('leave-room', () => {
      handleLeaveOrDisconnect(socket);
    });

    /**
     * 9. Socket Disconnect
     */
    socket.on('disconnect', () => {
      console.log(`[Socket Disconnected] ID: ${socket.id}`);
      handleLeaveOrDisconnect(socket);
    });

    /**
     * Common cleanup helper
     */
    function handleLeaveOrDisconnect(leavingSocket) {
      const sId = leavingSocket.id;
      if (!socketToRoom.has(sId)) return;

      const { roomId, userName, isHost } = socketToRoom.get(sId);
      socketToRoom.delete(sId);

      const roomMap = rooms.get(roomId);
      if (roomMap) {
        roomMap.delete(sId);

        // Notify others
        leavingSocket.to(roomId).emit('user-left', {
          socketId: sId,
          userName,
        });

        // Log to db
        logParticipantLeave(roomId, sId);

        // If room is now empty, delete it
        if (roomMap.size === 0) {
          rooms.delete(roomId);
        } else if (isHost) {
          // If the host left without ending, assign next participant as host
          const [nextSocketId, nextParticipant] = roomMap.entries().next().value;
          nextParticipant.isHost = true;
          if (socketToRoom.has(nextSocketId)) {
            socketToRoom.get(nextSocketId).isHost = true;
          }
          io.in(roomId).emit('host-changed', {
            newHostSocketId: nextSocketId,
            newHostName: nextParticipant.userName,
          });
        }
      }
    }
  });
};
