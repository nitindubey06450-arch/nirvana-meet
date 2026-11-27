import React, { useState, useEffect } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import { VideoTile } from '../components/VideoTile';
import { Controls } from '../components/Controls';
import { ParticipantList } from '../components/ParticipantList';
import { ChatPanel } from '../components/ChatPanel';
import { useSocket } from '../hooks/useSocket';
import { useWebRTC } from '../hooks/useWebRTC';
import { Copy, Check, ShieldAlert, AlertTriangle } from 'lucide-react';
import { SERVER_URL, getShareableMeetLink } from '../utils/webrtcConfig';

export const Meeting = () => {
  const { roomId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  // Retrieve user setup passed from Lobby
  const userName = location.state?.userName || sessionStorage.getItem('nirvana_user_name') || 'Guest';
  const initialAudio = location.state?.initialAudio ?? true;
  const initialVideo = location.state?.initialVideo ?? true;

  // Check host authentication
  const storedHostToken = sessionStorage.getItem(`nirvana_host_token_${roomId}`);
  const isHost = location.state?.isHost ?? Boolean(storedHostToken);

  // UI state for sidebars
  const [showParticipants, setShowParticipants] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const [chatMessages, setChatMessages] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [copied, setCopied] = useState(false);

  // Initialize socket
  const socket = useSocket();

  // WebRTC mesh and media hook
  const {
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
  } = useWebRTC({
    roomId,
    userName,
    isHost,
    initialAudio,
    initialVideo,
    socket,
  });

  // Handle meeting termination or kick
  useEffect(() => {
    if (meetingEnded) {
      navigate('/ended', { state: { roomId, message: meetingEnded } });
    }
  }, [meetingEnded, navigate, roomId]);

  useEffect(() => {
    if (kickedOut) {
      navigate('/ended', { state: { roomId, message: 'You have been removed from the meeting by the host.' } });
    }
  }, [kickedOut, navigate, roomId]);

  // Handle in-meeting text chat messages from socket
  useEffect(() => {
    if (!socket) return;

    const handleChatMessage = (msg) => {
      setChatMessages((prev) => [...prev, msg]);
      if (!showChat) {
        setUnreadCount((prev) => prev + 1);
      }
    };

    socket.on('chat-message', handleChatMessage);

    return () => {
      socket.off('chat-message', handleChatMessage);
    };
  }, [socket, showChat]);

  // Reset unread count when opening chat
  const handleToggleChat = () => {
    setShowChat((prev) => {
      if (!prev) setUnreadCount(0);
      return !prev;
    });
    if (showParticipants) setShowParticipants(false);
  };

  const handleToggleParticipants = () => {
    setShowParticipants((prev) => !prev);
    if (showChat) setShowChat(false);
  };

  const handleSendMessage = (text) => {
    if (socket && text.trim()) {
      socket.emit('chat-message', { text });
    }
  };

  const handleLeave = () => {
    navigate('/ended', { state: { roomId, message: 'You left the meeting.' } });
  };

  const handleEndMeeting = async () => {
    if (!window.confirm('Are you sure you want to end this meeting for everyone?')) {
      return;
    }

    try {
      // 1. Notify backend REST endpoint with host token
      if (storedHostToken) {
        await fetch(`${SERVER_URL}/api/meetings/${roomId}/end`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ hostToken: storedHostToken }),
        });
      }
      // 2. Broadcast socket termination event
      hostEndMeeting();
      navigate('/ended', { state: { roomId, message: 'You ended the meeting.' } });
    } catch (err) {
      console.error('Error ending meeting:', err);
    }
  };

  const meetLink = getShareableMeetLink(roomId);

  const copyInvite = () => {
    navigator.clipboard.writeText(meetLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Build combined participant roster for participant count and list
  const allParticipants = [
    {
      socketId: socket?.id || 'self',
      userName,
      isHost: currentIsHost,
      audioEnabled: isAudioEnabled,
      videoEnabled: isVideoEnabled,
    },
    ...peers.map((p) => ({
      socketId: p.socketId,
      userName: p.userName,
      isHost: p.isHost,
      audioEnabled: p.audioEnabled,
      videoEnabled: p.videoEnabled,
    })),
  ];

  // Dynamic grid column sizing based on number of active video tiles
  const totalTiles = 1 + peers.length;
  const getGridColsClass = () => {
    if (totalTiles === 1) return 'grid-cols-1 max-w-4xl';
    if (totalTiles === 2) return 'grid-cols-1 md:grid-cols-2 max-w-5xl';
    if (totalTiles <= 4) return 'grid-cols-1 sm:grid-cols-2 max-w-6xl';
    if (totalTiles <= 6) return 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 max-w-7xl';
    return 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4 max-w-7xl';
  };

  return (
    <div className="h-screen w-screen bg-slate-950 flex flex-col justify-between overflow-hidden select-none">
      {/* Top Header Bar */}
      <header className="h-16 px-6 bg-slate-950/70 backdrop-blur-md border-b border-slate-900 flex items-center justify-between z-20">
        <div className="flex items-center gap-3">
          <span className="font-extrabold text-sm sm:text-base tracking-tight text-white flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400"></span>
            Nirvana Meet
          </span>
          <span className="hidden sm:inline text-xs text-slate-500 font-mono">| {roomId}</span>
        </div>

        {/* Copy Invite Link */}
        <div className="flex items-center gap-2">
          <button
            onClick={copyInvite}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 rounded-xl text-xs font-semibold transition"
          >
            {copied ? (
              <>
                <Check size={14} className="text-emerald-400" />
                <span className="text-emerald-400">Copied!</span>
              </>
            ) : (
              <>
                <Copy size={14} />
                <span>Copy Invite Link</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Video Grid Container */}
        <main className="flex-1 p-4 sm:p-6 flex flex-col items-center justify-center overflow-y-auto">
          {mediaError && (
            <div className="mb-3 max-w-lg w-full bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs px-3.5 py-2 rounded-xl flex items-center gap-2">
              <AlertTriangle size={15} className="flex-shrink-0" />
              <span>{mediaError}</span>
            </div>
          )}

          <div className={`grid gap-4 w-full h-full auto-rows-fr items-center ${getGridColsClass()}`}>
            {/* 1. Self Video Tile */}
            <VideoTile
              stream={localStream}
              userName={userName}
              isSelf={true}
              isHost={currentIsHost}
              isAudioMuted={!isAudioEnabled}
              isVideoOff={!isVideoEnabled}
            />

            {/* 2. Remote Peer Video Tiles */}
            {peers.map((peer) => (
              <VideoTile
                key={peer.socketId}
                stream={peer.stream}
                userName={peer.userName}
                isHost={peer.isHost}
                isAudioMuted={!peer.audioEnabled}
                isVideoOff={!peer.videoEnabled}
                canManage={currentIsHost}
                onMute={() => hostMuteParticipant(peer.socketId)}
                onRemove={() => hostRemoveParticipant(peer.socketId)}
              />
            ))}
          </div>
        </main>

        {/* Right Slide-over Panels */}
        {showParticipants && (
          <ParticipantList
            participants={allParticipants}
            currentSocketId={socket?.id}
            isHost={currentIsHost}
            onClose={() => setShowParticipants(false)}
            onMuteParticipant={hostMuteParticipant}
            onRemoveParticipant={hostRemoveParticipant}
            meetLink={meetLink}
          />
        )}

        {showChat && (
          <ChatPanel
            messages={chatMessages}
            currentSocketId={socket?.id}
            onSendMessage={handleSendMessage}
            onClose={() => setShowChat(false)}
          />
        )}
      </div>

      {/* Bottom Controls Bar */}
      <Controls
        isAudioEnabled={isAudioEnabled}
        isVideoEnabled={isVideoEnabled}
        isScreenSharing={isScreenSharing}
        isHost={currentIsHost}
        onToggleAudio={toggleAudio}
        onToggleVideo={toggleVideo}
        onToggleScreenShare={toggleScreenShare}
        onLeave={handleLeave}
        onEndMeeting={handleEndMeeting}
        onToggleParticipants={handleToggleParticipants}
        onToggleChat={handleToggleChat}
        unreadCount={unreadCount}
        participantCount={allParticipants.length}
        showParticipants={showParticipants}
        showChat={showChat}
      />
    </div>
  );
};
