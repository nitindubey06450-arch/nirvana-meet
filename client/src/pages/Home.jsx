import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Video, Keyboard, Sparkles, ArrowRight, ShieldCheck, Zap, Globe, Users } from 'lucide-react';
import { SERVER_URL } from '../utils/webrtcConfig';

export const Home = () => {
  const navigate = useNavigate();
  const [hostName, setHostName] = useState('');
  const [joinInput, setJoinInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Handle creating a new meeting room
  const handleCreateMeeting = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await fetch(`${SERVER_URL}/api/meetings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          hostName: hostName.trim() || 'Host',
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Failed to initialize meeting');
      }

      // Store host token and name in sessionStorage for lobby / meeting authorization
      sessionStorage.setItem(`nirvana_host_token_${data.roomId}`, data.hostToken);
      sessionStorage.setItem('nirvana_user_name', data.hostName);

      // Navigate to Lobby of the created meeting
      navigate(`/meet/${data.roomId}`);
    } catch (err) {
      console.error(err);
      setError(err.message || 'Could not connect to server. Check your connection or backend.');
    } finally {
      setLoading(false);
    }
  };

  // Handle joining with room ID or full link
  const handleJoinWithCode = (e) => {
    e.preventDefault();
    if (!joinInput.trim()) return;

    let targetCode = joinInput.trim();

    // Check if user pasted full URL (e.g. http://localhost:5173/meet/abc-def-ghi)
    if (targetCode.includes('/meet/')) {
      const parts = targetCode.split('/meet/');
      targetCode = parts[parts.length - 1];
    }

    // Clean any query params or slashes
    targetCode = targetCode.split('?')[0].replace(/\/$/, '');

    if (!targetCode) {
      setError('Please enter a valid Room ID or link');
      return;
    }

    navigate(`/meet/${targetCode}`);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between selection:bg-nirvana-500 selection:text-white">
      {/* Top Navbar */}
      <header className="border-b border-slate-900/80 bg-slate-950/60 backdrop-blur-xl sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-nirvana-600 to-indigo-500 flex items-center justify-center shadow-lg shadow-nirvana-500/25">
              <Video className="text-white" size={22} />
            </div>
            <div>
              <span className="text-xl font-extrabold tracking-tight bg-gradient-to-r from-white via-slate-200 to-nirvana-300 bg-clip-text text-transparent">
                Nirvana Meet
              </span>
              <span className="hidden sm:inline-block ml-2 text-[11px] font-semibold tracking-wider text-nirvana-400 uppercase bg-nirvana-950/80 border border-nirvana-800/60 px-2 py-0.5 rounded-full">
                Campus Edition
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs font-medium text-slate-400">
            <span className="hidden md:flex items-center gap-1.5 text-slate-400">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              WebRTC Mesh Ready
            </span>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1 max-w-7xl mx-auto px-6 py-12 lg:py-20 flex flex-col lg:flex-row items-center justify-between gap-12">
        {/* Left column: Value Proposition & Meeting Creation */}
        <div className="w-full lg:max-w-xl space-y-8 text-center lg:text-left">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-nirvana-900/30 border border-nirvana-700/40 text-nirvana-300 text-xs font-semibold">
            <Sparkles size={14} className="text-nirvana-400" />
            Simple, instantaneous video calls for student groups
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[1.15] text-white">
            Effortless meetings for{' '}
            <span className="bg-gradient-to-r from-nirvana-400 via-indigo-300 to-purple-400 bg-clip-text text-transparent">
              campus teams
            </span>
          </h1>

          <p className="text-base sm:text-lg text-slate-400 leading-relaxed font-normal">
            No mandatory signups, no bloated clients. Start a clean WebRTC room, share your link,
            and collaborate with your peers in seconds.
          </p>

          {error && (
            <div className="p-3.5 bg-red-950/40 border border-red-800/60 text-red-300 text-xs rounded-xl text-left">
              {error}
            </div>
          )}

          {/* Action Cards */}
          <div className="space-y-4 pt-2">
            {/* Create Meeting Form */}
            <form
              onSubmit={handleCreateMeeting}
              className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800/80 shadow-2xl backdrop-blur-md flex flex-col sm:flex-row items-stretch sm:items-center gap-3"
            >
              <input
                type="text"
                placeholder="Your Name (e.g. Alex Rivera)"
                value={hostName}
                onChange={(e) => setHostName(e.target.value)}
                className="flex-1 bg-slate-950 border border-slate-700/70 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-nirvana-500 transition"
              />
              <button
                type="submit"
                disabled={loading}
                className="px-6 py-3 bg-gradient-to-r from-nirvana-600 to-indigo-600 hover:from-nirvana-500 hover:to-indigo-500 text-white font-semibold rounded-xl text-sm transition shadow-lg shadow-nirvana-600/30 flex items-center justify-center gap-2 whitespace-nowrap disabled:opacity-50"
              >
                <Video size={18} />
                {loading ? 'Creating...' : 'New Meeting'}
              </button>
            </form>

            <div className="flex items-center gap-4 py-1">
              <div className="h-px bg-slate-800 flex-1"></div>
              <span className="text-xs uppercase font-bold tracking-wider text-slate-500">
                or join existing
              </span>
              <div className="h-px bg-slate-800 flex-1"></div>
            </div>

            {/* Join with Code / Link Form */}
            <form
              onSubmit={handleJoinWithCode}
              className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800/80 shadow-2xl backdrop-blur-md flex flex-col sm:flex-row items-stretch sm:items-center gap-3"
            >
              <div className="relative flex-1">
                <Keyboard
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                  size={18}
                />
                <input
                  type="text"
                  placeholder="Paste meet link or enter Room ID"
                  value={joinInput}
                  onChange={(e) => setJoinInput(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700/70 rounded-xl pl-11 pr-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-nirvana-500 transition"
                />
              </div>
              <button
                type="submit"
                className="px-6 py-3 bg-slate-800 hover:bg-slate-700 text-white font-semibold rounded-xl text-sm transition border border-slate-700 flex items-center justify-center gap-2 whitespace-nowrap"
              >
                Join
                <ArrowRight size={16} />
              </button>
            </form>
          </div>

          {/* Quick perks */}
          <div className="grid grid-cols-3 gap-4 pt-4 border-t border-slate-800/80">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <Zap size={15} className="text-amber-400 flex-shrink-0" />
              <span>Instant P2P Mesh</span>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <ShieldCheck size={15} className="text-emerald-400 flex-shrink-0" />
              <span>Host Moderation</span>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <Globe size={15} className="text-sky-400 flex-shrink-0" />
              <span>Screen Sharing</span>
            </div>
          </div>
        </div>

        {/* Right column: Graphic Mockup */}
        <div className="w-full lg:max-w-lg relative">
          <div className="absolute -inset-4 bg-gradient-to-tr from-nirvana-600/20 to-indigo-600/20 rounded-3xl blur-2xl opacity-60"></div>

          <div className="relative bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-red-500/80"></span>
                <span className="w-3 h-3 rounded-full bg-amber-500/80"></span>
                <span className="w-3 h-3 rounded-full bg-emerald-500/80"></span>
              </div>
              <span className="text-xs text-slate-500 font-mono">room: study-session-2026</span>
            </div>

            <div className="grid grid-cols-2 gap-3 aspect-video">
              <div className="bg-slate-950 rounded-2xl relative overflow-hidden border border-slate-800 flex items-center justify-center">
                <div className="w-14 h-14 rounded-full bg-indigo-600 flex items-center justify-center text-lg font-bold text-white shadow-lg">
                  AR
                </div>
                <span className="absolute bottom-2 left-2 text-[10px] bg-slate-900/80 px-2 py-0.5 rounded text-slate-300">
                  Alex (Host)
                </span>
              </div>
              <div className="bg-slate-950 rounded-2xl relative overflow-hidden border border-slate-800 flex items-center justify-center">
                <div className="w-14 h-14 rounded-full bg-violet-600 flex items-center justify-center text-lg font-bold text-white shadow-lg">
                  SC
                </div>
                <span className="absolute bottom-2 left-2 text-[10px] bg-slate-900/80 px-2 py-0.5 rounded text-slate-300">
                  Sarah
                </span>
              </div>
            </div>

            <div className="flex items-center justify-center gap-3 pt-2">
              <div className="w-8 h-8 rounded-xl bg-slate-800 flex items-center justify-center text-slate-300">
                <Video size={14} />
              </div>
              <div className="w-8 h-8 rounded-xl bg-slate-800 flex items-center justify-center text-slate-300">
                <Users size={14} />
              </div>
              <div className="w-8 h-8 rounded-xl bg-red-600 flex items-center justify-center text-white">
                <span className="text-xs font-bold">End</span>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-900/80 py-6 text-center text-xs text-slate-400">
        Nirvana Meet &bull; Developed by <span className="text-nirvana-400 font-semibold">Nitin Dubey</span> | Full Stack Developer
      </footer>
    </div>
  );
};
