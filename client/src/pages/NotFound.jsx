import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { AlertCircle, Home } from 'lucide-react';

export const NotFound = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const roomId = location.state?.roomId;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-center p-6 text-center">
      <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-2xl flex flex-col items-center">
        <div className="w-16 h-16 rounded-full bg-red-500/10 border border-red-500/30 flex items-center justify-center text-red-400 mb-6">
          <AlertCircle size={32} />
        </div>

        <h1 className="text-2xl font-bold text-white mb-2">Invalid Meeting Link</h1>
        <p className="text-sm text-slate-400 mb-6 leading-relaxed">
          {roomId
            ? `The room "${roomId}" does not exist, has expired, or the link you followed is incorrect.`
            : 'The page or meeting you are looking for does not exist.'}
        </p>

        <button
          onClick={() => navigate('/')}
          className="w-full py-3 bg-gradient-to-r from-nirvana-600 to-indigo-600 hover:from-nirvana-500 hover:to-indigo-500 text-white font-semibold rounded-xl text-xs transition shadow-lg shadow-nirvana-600/30 flex items-center justify-center gap-2"
        >
          <Home size={15} />
          Back to Nirvana Home
        </button>
      </div>
    </div>
  );
};
