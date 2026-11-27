import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
  Copy,
  Check,
} from 'lucide-react';
import { SERVER_URL, getShareableMeetLink } from '../utils/webrtcConfig';

export const Lobby = () => {
  const { roomId } = useParams();
  const navigate = useNavigate();

  // Local state
  const [userName, setUserName] = useState('');
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [videoEnabled, setVideoEnabled] = useState(true);
  const [stream, setStream] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [meetingInfo, setMeetingInfo] = useState(null);
  const [copied, setCopied] = useState(false);

  const videoPreviewRef = useRef(null);

  // Check if current user possesses the host token for this room
  const storedHostToken = sessionStorage.getItem(`nirvana_host_token_${roomId}`);
  const isHost = Boolean(storedHostToken);

  // Auto-fill stored name if available
  useEffect(() => {
    const savedName = sessionStorage.getItem('nirvana_user_name');
    if (savedName) {
      setUserName(savedName);
    }
  }, []);

  // 1. Verify that the meeting exists and is active
  useEffect(() => {
    let isMounted = true;

    async function checkMeeting() {
      try {
        const res = await fetch(`${SERVER_URL}/api/meetings/${roomId}`);
        const data = await res.json();

        if (!isMounted) return;

        if (res.status === 410 || (data.exists && !data.isActive)) {
          navigate('/ended', { state: { roomId, message: 'This meeting has ended.' } });
          return;
        }

        if (!res.ok || !data.exists) {
          navigate('/not-found', { state: { roomId } });
          return;
        }

        setMeetingInfo(data);
      } catch (err) {
        console.error('Error verifying meeting:', err);
        // If server is unreachable or testing without backend, don't hard block
        setError('Could not verify meeting with server. You can still test joining.');
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    checkMeeting();

    return () => {
      isMounted = false;
    };
  }, [roomId, navigate]);

  // 2. Initialize Camera and Mic preview in Lobby
  useEffect(() => {
    let active = true;

    async function startPreview() {
      try {
        const mediaStream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: true,
        });

        if (!active) {
          mediaStream.getTracks().forEach((track) => track.stop());
          return;
        }

        setStream(mediaStream);
        if (videoPreviewRef.current) {
          videoPreviewRef.current.srcObject = mediaStream;
        }
      } catch (err) {
        console.warn('Could not start preview:', err);
        try {
          const audioStream = await navigator.mediaDevices.getUserMedia({
            audio: true,
            video: false,
          });
          if (!active) return;
          setStream(audioStream);
          setVideoEnabled(false);
        } catch (e) {
          setError('Camera/Microphone access blocked. You can join in audio/chat mode.');
          setAudioEnabled(false);
          setVideoEnabled(false);
        }
      }
    }

    startPreview();

    return () => {
      active = false;
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  // Sync toggle changes with media tracks
  const handleToggleAudio = () => {
    const next = !audioEnabled;
    setAudioEnabled(next);
    if (stream) {
      stream.getAudioTracks().forEach((t) => (t.enabled = next));
    }
  };

  const handleToggleVideo = () => {
    const next = !videoEnabled;
    setVideoEnabled(next);
    if (stream) {
      stream.getVideoTracks().forEach((t) => (t.enabled = next));
    }
  };

  const handleJoin = (e) => {
    e.preventDefault();
    if (!userName.trim()) {
      setError('Please enter your name to join.');
      return;
    }

    // Stop lobby preview tracks before handing over to room hook
    if (stream) {
      stream.getTracks().forEach((t) => t.stop());
    }

    sessionStorage.setItem('nirvana_user_name', userName.trim());

    // Navigate into video room with state
    navigate(`/room/${roomId}`, {
      state: {
        userName: userName.trim(),
        isHost,
        initialAudio: audioEnabled,
        initialVideo: videoEnabled,
      },
    });
  };

  const meetLink = getShareableMeetLink(roomId);

  const copyLink = () => {
    navigator.clipboard.writeText(meetLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-slate-300">
        <div className="w-10 h-10 border-4 border-nirvana-500 border-t-transparent rounded-full animate-spin"></div>
        <p className="mt-4 text-sm font-medium">Checking meeting room status...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between p-6">
      <header className="max-w-6xl w-full mx-auto flex items-center justify-between py-2">
        <div
          onClick={() => navigate('/')}
          className="cursor-pointer flex items-center gap-2 text-lg font-bold text-white"
        >
          <span className="w-8 h-8 rounded-xl bg-nirvana-600 flex items-center justify-center">
            <Video size={16} />
          </span>
          Nirvana Meet
        </div>

        <button
          onClick={copyLink}
          className="flex items-center gap-2 text-xs bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 px-3 py-1.5 rounded-xl transition"
        >
          {copied ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
          <span>{copied ? 'Copied' : 'Copy link'}</span>
        </button>
      </header>

      <main className="max-w-4xl w-full mx-auto my-auto py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left Preview Box */}
          <div className="lg:col-span-7 flex flex-col items-center">
            <div className="relative w-full aspect-video bg-slate-900 rounded-3xl overflow-hidden border border-slate-800 shadow-2xl flex items-center justify-center">
              <video
                ref={videoPreviewRef}
                autoPlay
                playsInline
                muted
                className={`w-full h-full object-cover scale-x-[-1] ${
                  videoEnabled ? 'block' : 'hidden'
                }`}
              />

              {!videoEnabled && (
                <div className="flex flex-col items-center justify-center text-slate-400">
                  <div className="w-20 h-20 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-2xl font-bold text-slate-300 uppercase shadow-lg">
                    {userName ? userName[0] : '?'}
                  </div>
                  <span className="mt-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Camera Off
                  </span>
                </div>
              )}

              {/* Lobby preview controls bar */}
              <div className="absolute bottom-4 flex items-center gap-3 bg-slate-950/80 backdrop-blur-md px-4 py-2 rounded-2xl border border-slate-800/80">
                <button
                  type="button"
                  onClick={handleToggleAudio}
                  className={`p-3 rounded-xl transition ${
                    audioEnabled
                      ? 'bg-slate-800 text-white hover:bg-slate-700'
                      : 'bg-red-500/20 text-red-400 border border-red-500/40'
                  }`}
                  title={audioEnabled ? 'Turn mic off' : 'Turn mic on'}
                >
                  {audioEnabled ? <Mic size={18} /> : <MicOff size={18} />}
                </button>

                <button
                  type="button"
                  onClick={handleToggleVideo}
                  className={`p-3 rounded-xl transition ${
                    videoEnabled
                      ? 'bg-slate-800 text-white hover:bg-slate-700'
                      : 'bg-red-500/20 text-red-400 border border-red-500/40'
                  }`}
                  title={videoEnabled ? 'Turn camera off' : 'Turn camera on'}
                >
                  {videoEnabled ? <Video size={18} /> : <VideoOff size={18} />}
                </button>
              </div>
            </div>

            <p className="text-xs text-slate-500 mt-3 text-center">
              Make sure you look sharp and your mic is configured.
            </p>
          </div>

          {/* Right Form Box */}
          <div className="lg:col-span-5 bg-slate-900/90 border border-slate-800/80 rounded-3xl p-6 sm:p-8 shadow-2xl backdrop-blur-xl">
            <div className="mb-6">
              <span className="text-[11px] font-bold text-nirvana-400 uppercase tracking-widest bg-nirvana-950 px-2 py-0.5 rounded border border-nirvana-800/50">
                Ready to connect
              </span>
              <h2 className="text-2xl font-extrabold text-white mt-2">Join Meeting</h2>
              <p className="text-xs text-slate-400 mt-1 font-mono">Room: {roomId}</p>
            </div>

            {error && (
              <div className="mb-4 p-3 bg-red-950/40 border border-red-800/60 text-red-300 text-xs rounded-xl flex items-start gap-2">
                <AlertCircle size={16} className="flex-shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleJoin} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Your Display Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="Enter your name"
                  value={userName}
                  onChange={(e) => setUserName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-nirvana-500 transition"
                />
              </div>

              {isHost && (
                <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl flex items-center gap-2 text-xs text-amber-300">
                  <ShieldCheck size={16} className="text-amber-400 flex-shrink-0" />
                  <span>You are entering as Host for this meeting.</span>
                </div>
              )}

              <button
                type="submit"
                className="w-full py-3.5 bg-gradient-to-r from-nirvana-600 to-indigo-600 hover:from-nirvana-500 hover:to-indigo-500 text-white font-bold rounded-xl text-sm transition shadow-lg shadow-nirvana-600/30 flex items-center justify-center gap-2"
              >
                Join Now
                <ArrowRight size={16} />
              </button>
            </form>
          </div>
        </div>
      </main>

      <footer className="text-center text-xs text-slate-500 py-2">
        Nirvana Meet &bull; Developed by <span className="text-nirvana-400 font-semibold">Nitin Dubey</span> | Full Stack Developer
      </footer>
    </div>
  );
};
