import React, { useEffect, useRef } from 'react';
import { MicOff, Crown, ShieldAlert } from 'lucide-react';

export const VideoTile = ({
  stream,
  userName,
  isSelf = false,
  isHost = false,
  isAudioMuted = false,
  isVideoOff = false,
  onMute,
  onRemove,
  canManage = false,
}) => {
  const videoRef = useRef(null);

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  // Generate consistent avatar color based on name
  const getAvatarBg = (name = '') => {
    const colors = [
      'bg-indigo-600',
      'bg-violet-600',
      'bg-purple-600',
      'bg-fuchsia-600',
      'bg-pink-600',
      'bg-rose-600',
      'bg-cyan-600',
    ];
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    return colors[Math.abs(hash) % colors.length];
  };

  const initials = userName
    ? userName
        .split(' ')
        .map((n) => n[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : '?';

  return (
    <div className="relative group bg-slate-900/90 rounded-2xl overflow-hidden border border-slate-800 shadow-xl flex items-center justify-center aspect-video w-full h-full transition-all duration-200 hover:border-slate-700">
      {/* Video Element */}
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted={isSelf} // Always mute local video playback to avoid feedback
        className={`w-full h-full object-cover rounded-2xl ${
          isSelf ? 'scale-x-[-1]' : ''
        } ${isVideoOff ? 'hidden' : 'block'}`}
      />

      {/* Placeholder Avatar when Video is Off */}
      {isVideoOff && (
        <div className="flex flex-col items-center justify-center animate-fade-in">
          <div
            className={`w-20 h-20 sm:w-24 sm:h-24 rounded-full flex items-center justify-center text-2xl sm:text-3xl font-bold text-white shadow-lg shadow-purple-900/30 ring-4 ring-slate-800 ${getAvatarBg(
              userName
            )}`}
          >
            {initials}
          </div>
          <span className="mt-3 text-sm font-medium text-slate-300">{userName}</span>
        </div>
      )}

      {/* Participant Name Badge & Indicators */}
      <div className="absolute bottom-3 left-3 flex items-center gap-2 bg-slate-950/70 backdrop-blur-md px-3 py-1.5 rounded-lg border border-slate-800/80 text-xs text-white z-10">
        <span className="font-medium max-w-[140px] truncate">
          {userName} {isSelf && '(You)'}
        </span>

        {isHost && (
          <span className="inline-flex items-center gap-1 bg-amber-500/20 text-amber-300 text-[10px] font-semibold px-1.5 py-0.5 rounded border border-amber-500/30">
            <Crown size={11} className="text-amber-400" /> Host
          </span>
        )}

        {isAudioMuted && (
          <span className="p-0.5 bg-red-500/20 text-red-400 rounded" title="Muted">
            <MicOff size={13} />
          </span>
        )}
      </div>

      {/* Host Controls Quick Overlay (Hover on participant tile) */}
      {canManage && !isSelf && (
        <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center gap-1.5 bg-slate-950/80 backdrop-blur-md p-1.5 rounded-xl border border-slate-700/80 z-20">
          {!isAudioMuted && onMute && (
            <button
              onClick={onMute}
              className="p-1.5 bg-slate-800 hover:bg-red-900/40 text-slate-300 hover:text-red-400 rounded-lg text-xs transition-colors flex items-center gap-1"
              title="Mute participant"
            >
              <MicOff size={14} />
            </button>
          )}

          {onRemove && (
            <button
              onClick={onRemove}
              className="p-1.5 bg-slate-800 hover:bg-red-900/40 text-slate-300 hover:text-red-400 rounded-lg text-xs transition-colors flex items-center gap-1"
              title="Remove participant from call"
            >
              <ShieldAlert size={14} />
            </button>
          )}
        </div>
      )}
    </div>
  );
};
