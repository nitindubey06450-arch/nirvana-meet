import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { CheckCircle2, Home, RotateCcw } from 'lucide-react';

export const MeetingEnded = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const message = location.state?.message || 'The meeting has ended.';
  const roomId = location.state?.roomId;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-center p-6 text-center">
      <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-2xl flex flex-col items-center">
        <div className="w-16 h-16 rounded-full bg-nirvana-500/10 border border-nirvana-500/30 flex items-center justify-center text-nirvana-400 mb-6">
          <CheckCircle2 size={32} />
        </div>

        <h1 className="text-2xl font-bold text-white mb-2">Meeting Left</h1>
        <p className="text-sm text-slate-400 mb-6 leading-relaxed">{message}</p>

        {roomId && (
          <p className="text-xs text-slate-500 font-mono mb-6 bg-slate-950 px-3 py-1.5 rounded-lg border border-slate-800">
            Room ID: {roomId}
          </p>
        )}

        <div className="w-full space-y-3">
          {roomId && (
            <button
              onClick={() => navigate(`/meet/${roomId}`)}
              className="w-full py-3 bg-slate-800 hover:bg-slate-700 text-white font-semibold rounded-xl text-xs transition border border-slate-700 flex items-center justify-center gap-2"
            >
              <RotateCcw size={15} />
              Rejoin Room
            </button>
          )}

          <button
            onClick={() => navigate('/')}
            className="w-full py-3 bg-gradient-to-r from-nirvana-600 to-indigo-600 hover:from-nirvana-500 hover:to-indigo-500 text-white font-semibold rounded-xl text-xs transition shadow-lg shadow-nirvana-600/30 flex items-center justify-center gap-2"
          >
            <Home size={15} />
            Return to Home
          </button>
        </div>

        <p className="mt-6 text-[11px] text-slate-500">
          Developed by <span className="text-nirvana-400 font-semibold">Nitin Dubey</span> | Full Stack Developer
        </p>
      </div>
    </div>
  );
};
