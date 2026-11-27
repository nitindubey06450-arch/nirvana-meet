import { useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import { SERVER_URL } from '../utils/webrtcConfig';

/**
 * Custom hook to initialize and manage Socket.io connection
 */
export const useSocket = () => {
  const socketRef = useRef(null);

  if (!socketRef.current) {
    socketRef.current = io(SERVER_URL, {
      autoConnect: false,
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });
  }

  useEffect(() => {
    const socket = socketRef.current;
    if (!socket.connected) {
      socket.connect();
    }

    return () => {
      // Don't disconnect on every render, but clean up on unmount
      if (socket.connected) {
        socket.disconnect();
      }
    };
  }, []);

  return socketRef.current;
};
