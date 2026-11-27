import React from 'react';
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  ScreenShare,
  PhoneOff,
  Users,
  MessageSquare,
  Copy,
  Check,
  StopCircle,
} from 'lucide-react';

export const Controls = ({
  isAudioEnabled,
  isVideoEnabled,
  isScreenSharing,
  isHost,
  onToggleAudio,
  onToggleVideo,
  onToggleScreenShare,
  onLeave,
  onEndMeeting,
  onToggleParticipants,
  onToggleChat,
  unreadCount = 0,
  participantCount = 1,
  showParticipants = false,
  showChat = false,
}) => {
  return (
    <div className="flex items-center justify-between px-6 py-4 bg-slate-950/80 backdrop-blur-xl border-t border-slate-800/80 w-full z-20">
      {/* Left section: Meeting Info */}
      <div className="hidden sm:flex items-center gap-3">
        <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
          Nirvana Meet
        </span>
      </div>

      {/* Middle section: Core Media Controls */}
      <div className="flex items-center gap-2 sm:gap-3 mx-auto">
        {/* Mic Toggle */}
        <button
          onClick={onToggleAudio}
          className={`p-3.5 rounded-2xl transition-all duration-200 flex items-center justify-center ${
            isAudioEnabled
              ? 'bg-slate-800/90 hover:bg-slate-700 text-white'
              : 'bg-red-500/20 text-red-400 border border-red-500/30 hover:bg-red-500/30'
          }`}
          title={isAudioEnabled ? 'Mute Microphone' : 'Unmute Microphone'}
        >
          {isAudioEnabled ? <Mic size={20} /> : <MicOff size={20} />}
        </button>

        {/* Camera Toggle */}
        <button
          onClick={onToggleVideo}
          className={`p-3.5 rounded-2xl transition-all duration-200 flex items-center justify-center ${
            isVideoEnabled
              ? 'bg-slate-800/90 hover:bg-slate-700 text-white'
              : 'bg-red-500/20 text-red-400 border border-red-500/30 hover:bg-red-500/30'
          }`}
          title={isVideoEnabled ? 'Turn Off Camera' : 'Turn On Camera'}
        >
          {isVideoEnabled ? <Video size={20} /> : <VideoOff size={20} />}
        </button>

        {/* Screen Share Toggle */}
        <button
          onClick={onToggleScreenShare}
          className={`p-3.5 rounded-2xl transition-all duration-200 flex items-center justify-center ${
            isScreenSharing
              ? 'bg-nirvana-600 hover:bg-nirvana-500 text-white shadow-lg shadow-nirvana-600/30'
              : 'bg-slate-800/90 hover:bg-slate-700 text-white'
          }`}
          title={isScreenSharing ? 'Stop Screen Share' : 'Share Screen'}
        >
          {isScreenSharing ? <StopCircle size={20} /> : <ScreenShare size={20} />}
        </button>

        {/* Leave Button */}
        <button
          onClick={onLeave}
          className="p-3.5 bg-red-600 hover:bg-red-500 text-white rounded-2xl transition-all duration-200 shadow-lg shadow-red-600/20 flex items-center justify-center"
          title="Leave Meeting"
        >
          <PhoneOff size={20} />
        </button>

        {/* Host End Meeting Button */}
        {isHost && (
          <button
            onClick={onEndMeeting}
            className="px-3.5 py-2.5 bg-red-950/60 hover:bg-red-900/60 text-red-300 border border-red-800/60 rounded-2xl text-xs font-semibold transition-all duration-200 hidden md:block"
            title="End meeting for all participants"
          >
            End For All
          </button>
        )}
      </div>

      {/* Right section: Sidebar Toggles (Participants & Chat) */}
      <div className="flex items-center gap-2">
        {/* Participants toggle */}
        <button
          onClick={onToggleParticipants}
          className={`relative p-3 rounded-2xl transition-all duration-200 flex items-center gap-1.5 ${
            showParticipants
              ? 'bg-nirvana-600 text-white shadow-lg shadow-nirvana-600/30'
              : 'bg-slate-800/90 hover:bg-slate-700 text-slate-300'
          }`}
          title="Participants"
        >
          <Users size={18} />
          <span className="text-xs font-bold px-1">{participantCount}</span>
        </button>

        {/* Chat toggle */}
        <button
          onClick={onToggleChat}
          className={`relative p-3 rounded-2xl transition-all duration-200 flex items-center justify-center ${
            showChat
              ? 'bg-nirvana-600 text-white shadow-lg shadow-nirvana-600/30'
              : 'bg-slate-800/90 hover:bg-slate-700 text-slate-300'
          }`}
          title="In-meeting Chat"
        >
          <MessageSquare size={18} />
          {unreadCount > 0 && !showChat && (
            <span className="absolute -top-1 -right-1 bg-nirvana-500 text-white text-[10px] font-extrabold w-5 h-5 rounded-full flex items-center justify-center border-2 border-slate-950">
              {unreadCount}
            </span>
          )}
        </button>
      </div>
    </div>
  );
};
