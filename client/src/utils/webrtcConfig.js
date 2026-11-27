// In browser, dynamically resolve the backend server URL based on the current hostname
// If running on localhost -> http://localhost:5000
// If running on Wi-Fi IP (e.g. 10.111.157.135) -> http://10.111.157.135:5000
const getBackendUrl = () => {
  if (typeof window !== 'undefined') {
    const host = window.location.hostname || 'localhost';
    return `http://${host}:5000`;
  }
  return 'http://localhost:5000';
};

const SERVER_URL = getBackendUrl();

export const getIceServers = () => {
  const iceServers = [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
  ];

  const turnUrl = import.meta.env.VITE_TURN_URL;
  const turnUsername = import.meta.env.VITE_TURN_USERNAME;
  const turnCredential = import.meta.env.VITE_TURN_CREDENTIAL;

  if (turnUrl) {
    iceServers.push({
      urls: turnUrl,
      username: turnUsername,
      credential: turnCredential,
    });
  }

  return iceServers;
};

export const getShareableMeetLink = (roomId) => {
  if (typeof window === 'undefined') return `/meet/${roomId}`;
  const origin = window.location.origin;

  // If host opened in localhost, convert to actual LAN IP so when copied,
  // other devices (laptop, mobile, tablet) can open it directly!
  if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
    return `http://10.111.157.135:5173/meet/${roomId}`;
  }

  return `${origin}/meet/${roomId}`;
};

export { SERVER_URL };
