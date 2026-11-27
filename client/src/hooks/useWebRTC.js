import { useState, useEffect, useRef, useCallback } from 'react';
import { getIceServers } from '../utils/webrtcConfig';

/**
 * useWebRTC Hook
 * Handles:
 * 1. Local media stream acquisition (Audio, Video, Screen Share)
 * 2. Mesh RTCPeerConnection management for all peers in the room
 * 3. Offer / Answer / ICE Candidate negotiation via Socket.io
 * 4. Media track toggling and track replacement (for screen share)
 * 5. Host controls (remote mute, remote removal, room termination)
 */
export const useWebRTC = ({ roomId, userName, isHost, initialAudio = true, initialVideo = true, socket }) => {
  const [localStream, setLocalStream] = useState(null);
  const [peers, setPeers] = useState([]); // array of { socketId, userName, isHost, stream, audioEnabled, videoEnabled }
  const [isAudioEnabled, setIsAudioEnabled] = useState(initialAudio);
  const [isVideoEnabled, setIsVideoEnabled] = useState(initialVideo);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [mediaError, setMediaError] = useState(null);
  const [meetingEnded, setMeetingEnded] = useState(null); // string reason if ended
  const [kickedOut, setKickedOut] = useState(false);
  const [currentIsHost, setCurrentIsHost] = useState(isHost);

  // Maps socketId -> RTCPeerConnection
  const peerConnectionsRef = useRef(new Map());
  // Maps socketId -> remote MediaStream
  const remoteStreamsRef = useRef(new Map());
  // Maps socketId -> participant info { userName, isHost, audioEnabled, videoEnabled }
  const peerMetadataRef = useRef(new Map());

  const localStreamRef = useRef(null);
  const screenTrackRef = useRef(null);

  /**
   * Helper to sync peers state to React
   */
  const updatePeersState = useCallback(() => {
    const peerList = [];
    peerMetadataRef.current.forEach((meta, socketId) => {
      const stream = remoteStreamsRef.current.get(socketId) || null;
      peerList.push({
        socketId,
        userName: meta.userName,
        isHost: meta.isHost,
        audioEnabled: meta.audioEnabled,
        videoEnabled: meta.videoEnabled,
        stream,
      });
    });
    setPeers(peerList);
  }, []);

  /**
   * Step 1: Initialize Local Media
   */
  useEffect(() => {
    let active = true;

    async function initMedia() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: true,
        });

        if (!active) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        // Apply initial toggle states
        stream.getAudioTracks().forEach((track) => {
          track.enabled = initialAudio;
        });
        stream.getVideoTracks().forEach((track) => {
          track.enabled = initialVideo;
        });

        localStreamRef.current = stream;
        setLocalStream(stream);
      } catch (err) {
        console.warn('Could not access both camera and mic:', err);

        // Fallback: try audio only
        try {
          const audioOnlyStream = await navigator.mediaDevices.getUserMedia({
            audio: true,
            video: false,
          });

          if (!active) {
            audioOnlyStream.getTracks().forEach((t) => t.stop());
            return;
          }

          audioOnlyStream.getAudioTracks().forEach((track) => {
            track.enabled = initialAudio;
          });

          localStreamRef.current = audioOnlyStream;
          setLocalStream(audioOnlyStream);
          setIsVideoEnabled(false);
          setMediaError('Camera permission denied or camera unavailable. Joined with audio only.');
        } catch (audioErr) {
          console.error('No camera or microphone available:', audioErr);
          // Create empty stream so user can at least join with chat/screen
          const emptyStream = new MediaStream();
          localStreamRef.current = emptyStream;
          setLocalStream(emptyStream);
          setIsAudioEnabled(false);
          setIsVideoEnabled(false);
          setMediaError('Camera and microphone unavailable. Joined in listen/chat mode.');
        }
      }
    }

    initMedia();

    return () => {
      active = false;
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((track) => track.stop());
      }
      if (screenTrackRef.current) {
        screenTrackRef.current.stop();
      }
    };
  }, [initialAudio, initialVideo]);

  /**
   * Create RTCPeerConnection for a target peer
   */
  const createPeerConnection = useCallback((targetSocketId, isInitiator) => {
    if (peerConnectionsRef.current.has(targetSocketId)) {
      return peerConnectionsRef.current.get(targetSocketId);
    }

    const pc = new RTCPeerConnection({
      iceServers: getIceServers(),
    });

    peerConnectionsRef.current.set(targetSocketId, pc);

    // Add local tracks to peer connection
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => {
        pc.addTrack(track, localStreamRef.current);
      });
    }

    // Handle ICE Candidate generation
    pc.onicecandidate = (event) => {
      if (event.candidate && socket) {
        socket.emit('signal', {
          targetSocketId,
          signalData: {
            type: 'candidate',
            candidate: event.candidate,
          },
        });
      }
    };

    // Handle incoming remote media tracks
    pc.ontrack = (event) => {
      console.log(`[WebRTC] Received remote track from ${targetSocketId}:`, event.track.kind);
      let stream = remoteStreamsRef.current.get(targetSocketId);
      if (!stream) {
        stream = new MediaStream();
        remoteStreamsRef.current.set(targetSocketId, stream);
      }
      stream.addTrack(event.track);
      updatePeersState();
    };

    // Connection state changes
    pc.onconnectionstatechange = () => {
      console.log(`[WebRTC] Peer ${targetSocketId} connection state: ${pc.connectionState}`);
      if (pc.connectionState === 'disconnected' || pc.connectionState === 'failed' || pc.connectionState === 'closed') {
        removePeer(targetSocketId);
      }
    };

    // If initiator, create and send Offer
    if (isInitiator) {
      pc.onnegotiationneeded = async () => {
        try {
          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);
          socket.emit('signal', {
            targetSocketId,
            signalData: {
              type: 'offer',
              sdp: pc.localDescription,
            },
          });
        } catch (err) {
          console.error(`Error creating offer for ${targetSocketId}:`, err);
        }
      };
    }

    return pc;
  }, [socket, updatePeersState]);

  /**
   * Helper to remove peer cleanly
   */
  const removePeer = useCallback((socketId) => {
    const pc = peerConnectionsRef.current.get(socketId);
    if (pc) {
      pc.close();
      peerConnectionsRef.current.delete(socketId);
    }
    remoteStreamsRef.current.delete(socketId);
    peerMetadataRef.current.delete(socketId);
    updatePeersState();
  }, [updatePeersState]);

  /**
   * Socket signaling listeners
   */
  useEffect(() => {
    if (!socket || !localStream) return;

    // Connect socket if not already
    if (!socket.connected) {
      socket.connect();
    }

    // 1. Join room once local stream is ready
    socket.emit('join-room', {
      roomId,
      userName,
      isHost,
      audioEnabled: isAudioEnabled,
      videoEnabled: isVideoEnabled,
    });

    // Successfully joined room: initiate connections to existing users
    const handleRoomJoined = ({ isHost: assignedHost, existingUsers }) => {
      setCurrentIsHost(assignedHost);

      existingUsers.forEach((user) => {
        peerMetadataRef.current.set(user.socketId, {
          userName: user.userName,
          isHost: user.isHost,
          audioEnabled: user.audioEnabled,
          videoEnabled: user.videoEnabled,
        });

        // Current joining user becomes initiator to existing users
        createPeerConnection(user.socketId, true);
      });
      updatePeersState();
    };

    // Another user joined: prepare non-initiator peer connection
    const handleUserJoined = (user) => {
      peerMetadataRef.current.set(user.socketId, {
        userName: user.userName,
        isHost: user.isHost,
        audioEnabled: user.audioEnabled,
        videoEnabled: user.videoEnabled,
      });
      createPeerConnection(user.socketId, false);
      updatePeersState();
    };

    // Handle incoming WebRTC signals
    const handleSignal = async ({ senderSocketId, signalData }) => {
      let pc = peerConnectionsRef.current.get(senderSocketId);
      if (!pc) {
        pc = createPeerConnection(senderSocketId, false);
      }

      try {
        if (signalData.type === 'offer') {
          await pc.setRemoteDescription(new RTCSessionDescription(signalData.sdp));
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);

          socket.emit('signal', {
            targetSocketId: senderSocketId,
            signalData: {
              type: 'answer',
              sdp: pc.localDescription,
            },
          });
        } else if (signalData.type === 'answer') {
          await pc.setRemoteDescription(new RTCSessionDescription(signalData.sdp));
        } else if (signalData.type === 'candidate') {
          if (pc.remoteDescription) {
            await pc.addIceCandidate(new RTCIceCandidate(signalData.candidate));
          }
        }
      } catch (err) {
        console.error('Error handling signaling data:', err);
      }
    };

    // User left
    const handleUserLeft = ({ socketId }) => {
      removePeer(socketId);
    };

    // Remote peer toggled audio or video
    const handleUserMediaToggled = ({ socketId, mediaType, enabled }) => {
      const meta = peerMetadataRef.current.get(socketId);
      if (meta) {
        if (mediaType === 'audio') meta.audioEnabled = enabled;
        if (mediaType === 'video') meta.videoEnabled = enabled;
        updatePeersState();
      }
    };

    // Host muted current user
    const handleHostMutedYou = () => {
      if (localStreamRef.current) {
        localStreamRef.current.getAudioTracks().forEach((track) => {
          track.enabled = false;
        });
        setIsAudioEnabled(false);
      }
    };

    // Host removed current user
    const handleRemovedByHost = () => {
      setKickedOut(true);
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((t) => t.stop());
      }
    };

    // Meeting ended by host
    const handleMeetingEnded = ({ reason }) => {
      setMeetingEnded(reason || 'Meeting ended by host');
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((t) => t.stop());
      }
    };

    // Host changed (e.g. previous host left)
    const handleHostChanged = ({ newHostSocketId }) => {
      if (socket.id === newHostSocketId) {
        setCurrentIsHost(true);
      }
      peerMetadataRef.current.forEach((meta, id) => {
        meta.isHost = id === newHostSocketId;
      });
      updatePeersState();
    };

    socket.on('room-joined', handleRoomJoined);
    socket.on('user-joined', handleUserJoined);
    socket.on('signal', handleSignal);
    socket.on('user-left', handleUserLeft);
    socket.on('user-media-toggled', handleUserMediaToggled);
    socket.on('host-muted-you', handleHostMutedYou);
    socket.on('removed-by-host', handleRemovedByHost);
    socket.on('meeting-ended', handleMeetingEnded);
    socket.on('host-changed', handleHostChanged);

    return () => {
      socket.off('room-joined', handleRoomJoined);
      socket.off('user-joined', handleUserJoined);
      socket.off('signal', handleSignal);
      socket.off('user-left', handleUserLeft);
      socket.off('user-media-toggled', handleUserMediaToggled);
      socket.off('host-muted-you', handleHostMutedYou);
      socket.off('removed-by-host', handleRemovedByHost);
      socket.off('meeting-ended', handleMeetingEnded);
      socket.off('host-changed', handleHostChanged);

      socket.emit('leave-room');
      peerConnectionsRef.current.forEach((pc) => pc.close());
      peerConnectionsRef.current.clear();
      remoteStreamsRef.current.clear();
      peerMetadataRef.current.clear();
    };
  }, [socket, localStream, roomId, userName, isHost, createPeerConnection, removePeer, updatePeersState]);

  /**
   * Action: Toggle Mic
   */
  const toggleAudio = useCallback(() => {
    if (!localStreamRef.current) return;
    const newState = !isAudioEnabled;
    localStreamRef.current.getAudioTracks().forEach((track) => {
      track.enabled = newState;
    });
    setIsAudioEnabled(newState);
    if (socket) {
      socket.emit('toggle-media', { mediaType: 'audio', enabled: newState });
    }
  }, [isAudioEnabled, socket]);

  /**
   * Action: Toggle Camera
   */
  const toggleVideo = useCallback(async () => {
    if (!localStreamRef.current) return;
    const newState = !isVideoEnabled;

    const videoTracks = localStreamRef.current.getVideoTracks();
    if (videoTracks.length > 0) {
      videoTracks.forEach((track) => {
        track.enabled = newState;
      });
      setIsVideoEnabled(newState);
      if (socket) {
        socket.emit('toggle-media', { mediaType: 'video', enabled: newState });
      }
    } else if (newState) {
      // If no video track existed (e.g. joined audio only), try requesting video
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        const newTrack = stream.getVideoTracks()[0];
        localStreamRef.current.addTrack(newTrack);

        // Add to all peer connections
        peerConnectionsRef.current.forEach((pc) => {
          pc.addTrack(newTrack, localStreamRef.current);
        });

        setIsVideoEnabled(true);
        if (socket) {
          socket.emit('toggle-media', { mediaType: 'video', enabled: true });
        }
      } catch (err) {
        console.error('Failed to enable camera:', err);
      }
    }
  }, [isVideoEnabled, socket]);

  /**
   * Action: Toggle Screen Share
   */
  const toggleScreenShare = useCallback(async () => {
    if (isScreenSharing) {
      // Stop screen sharing: restore camera video track
      if (screenTrackRef.current) {
        screenTrackRef.current.stop();
        screenTrackRef.current = null;
      }

      // Try re-enabling camera track
      try {
        const camStream = await navigator.mediaDevices.getUserMedia({ video: true });
        const camTrack = camStream.getVideoTracks()[0];
        camTrack.enabled = isVideoEnabled;

        // Replace track across all peer connections
        peerConnectionsRef.current.forEach((pc) => {
          const sender = pc.getSenders().find((s) => s.track && s.track.kind === 'video');
          if (sender) {
            sender.replaceTrack(camTrack);
          }
        });

        // Update local stream
        const oldTracks = localStreamRef.current.getVideoTracks();
        oldTracks.forEach((t) => {
          localStreamRef.current.removeTrack(t);
          t.stop();
        });
        localStreamRef.current.addTrack(camTrack);
      } catch (e) {
        console.warn('Could not restore camera track after screen share:', e);
      }

      setIsScreenSharing(false);
    } else {
      // Start screen sharing
      try {
        const displayStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
        const screenTrack = displayStream.getVideoTracks()[0];
        screenTrackRef.current = screenTrack;

        // Handle native "Stop Sharing" button in browser bar
        screenTrack.onended = () => {
          toggleScreenShare();
        };

        // Replace video track in peer connections
        peerConnectionsRef.current.forEach((pc) => {
          const sender = pc.getSenders().find((s) => s.track && s.track.kind === 'video');
          if (sender) {
            sender.replaceTrack(screenTrack);
          }
        });

        // Update local stream
        const oldTracks = localStreamRef.current.getVideoTracks();
        oldTracks.forEach((t) => localStreamRef.current.removeTrack(t));
        localStreamRef.current.addTrack(screenTrack);

        setIsScreenSharing(true);
      } catch (err) {
        console.warn('Screen share canceled or failed:', err);
      }
    }
  }, [isScreenSharing, isVideoEnabled]);

  /**
   * Action: Host Mute Participant
   */
  const hostMuteParticipant = useCallback((targetSocketId) => {
    if (socket && currentIsHost) {
      socket.emit('mute-participant', { targetSocketId });
    }
  }, [socket, currentIsHost]);

  /**
   * Action: Host Remove Participant
   */
  const hostRemoveParticipant = useCallback((targetSocketId) => {
    if (socket && currentIsHost) {
      socket.emit('remove-participant', { targetSocketId });
    }
  }, [socket, currentIsHost]);

  /**
   * Action: Host End Meeting
   */
  const hostEndMeeting = useCallback(() => {
    if (socket && currentIsHost) {
      socket.emit('end-meeting');
    }
  }, [socket, currentIsHost]);

  return {
    localStream,
    peers,
    isAudioEnabled,
    isVideoEnabled,
    isScreenSharing,
    mediaError,
    meetingEnded,
    kickedOut,
    isHost: currentIsHost,
    toggleAudio,
    toggleVideo,
    toggleScreenShare,
    hostMuteParticipant,
    hostRemoveParticipant,
    hostEndMeeting,
  };
};
