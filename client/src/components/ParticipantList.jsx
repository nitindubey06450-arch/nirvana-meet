import React from 'react';
import { X, Crown, MicOff, ShieldAlert, UserPlus, Copy, Check } from 'lucide-react';

export const ParticipantList = ({
  participants, // array of { socketId, userName, isHost, audioEnabled, videoEnabled }
  currentSocketId,
  isHost,
  onClose,
  onMuteParticipant,
  onRemoveParticipant,
  meetLink,
}) => {
  const [copied, setCopied] = React.useState(false);

  const handleCopyLink = () => {
    navigator.clipboard.writeText(meetLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex flex-col h-full bg-slate-900 border-l border-slate-800 text-slate-200 w-full sm:w-80 shadow-2xl z-30">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800">
        <h3 className="font-bold text-base text-white flex items-center gap-2">
          Participants
          <span className="text-xs bg-slate-800 text-slate-400 px-2 py-0.5 rounded-full font-semibold">
            {participants.length}
          </span>
        </h3>
        <button
          onClick={onClose}
          className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
        >
          <X size={18} />
        </button>
      </div>

      {/* Invite link snippet */}
      <div className="p-4 border-b border-slate-800/80 bg-slate-950/40">
        <p className="text-xs text-slate-400 mb-2 font-medium">Invite others to join</p>
        <button
          onClick={handleCopyLink}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-slate-800 hover:bg-slate-700/80 text-white rounded-xl text-xs font-semibold border border-slate-700 transition"
        >
          {copied ? (
            <>
              <Check size={14} className="text-emerald-400" /> Copied Link!
            </>
          ) : (
            <>
              <Copy size={14} /> Copy Meeting Link
            </>
          )}
        </button>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-2">
        {participants.map((p) => {
          const isSelf = p.socketId === currentSocketId;

          return (
            <div
              key={p.socketId}
              className="flex items-center justify-between p-3 rounded-xl bg-slate-950/40 border border-slate-800/60 hover:border-slate-700/80 transition"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-8 h-8 rounded-full bg-nirvana-600/30 text-nirvana-300 border border-nirvana-500/30 flex items-center justify-center text-xs font-bold uppercase">
                  {p.userName ? p.userName[0] : 'U'}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-medium text-slate-200 truncate max-w-[110px]">
                      {p.userName}
                    </span>
                    {isSelf && (
                      <span className="text-[10px] text-slate-400 font-normal">(You)</span>
                    )}
                  </div>
                  {p.isHost && (
                    <span className="inline-flex items-center gap-1 text-[10px] text-amber-400 font-medium">
                      <Crown size={10} /> Host
                    </span>
                  )}
                </div>
              </div>

              {/* Status and Action Buttons */}
              <div className="flex items-center gap-1.5">
                {!p.audioEnabled && (
                  <span className="p-1 text-red-400 bg-red-500/10 rounded-md" title="Muted">
                    <MicOff size={14} />
                  </span>
                )}

                {/* Host actions against non-host peer */}
                {isHost && !isSelf && (
                  <div className="flex items-center gap-1 ml-1">
                    {p.audioEnabled && (
                      <button
                        onClick={() => onMuteParticipant(p.socketId)}
                        className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-slate-800 rounded-lg transition"
                        title="Mute participant"
                      >
                        <MicOff size={14} />
                      </button>
                    )}
                    <button
                      onClick={() => onRemoveParticipant(p.socketId)}
                      className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-slate-800 rounded-lg transition"
                      title="Remove participant"
                    >
                      <ShieldAlert size={14} />
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
