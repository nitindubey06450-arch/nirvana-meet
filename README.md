# <div align="center">🔮 Nirvana Meet</div>

<div align="center">
  <h3>A Modern, High-Performance Video Meeting Platform for Students & Teams</h3>
  <p>Built with <strong>MERN Stack (MongoDB, Express, React 18, Node.js)</strong>, <strong>WebRTC P2P Mesh</strong>, and <strong>Socket.io</strong></p>

  <p>
    <strong>Developed with ❤️ by <a href="https://github.com/nitindubey06450-arch">Nitin Dubey</a> (Full Stack Developer)</strong>
  </p>

  <p>
    <img src="https://img.shields.io/badge/React-18.3-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React" />
    <img src="https://img.shields.io/badge/Node.js-24-339933?style=for-the-badge&logo=node.js&logoColor=white" alt="Node" />
    <img src="https://img.shields.io/badge/Express.js-4.21-000000?style=for-the-badge&logo=express&logoColor=white" alt="Express" />
    <img src="https://img.shields.io/badge/MongoDB-Atlas-47A248?style=for-the-badge&logo=mongodb&logoColor=white" alt="MongoDB" />
    <img src="https://img.shields.io/badge/WebRTC-P2P-333333?style=for-the-badge&logo=webrtc&logoColor=white" alt="WebRTC" />
    <img src="https://img.shields.io/badge/Socket.io-4.8-010101?style=for-the-badge&logo=socket.io&logoColor=white" alt="Socket.io" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-3.4-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white" alt="Tailwind" />
  </p>
</div>

---

## 🌟 Overview

**Nirvana Meet** is an instant, hassle-free Zoom alternative tailored for university students, study cohorts, and developers. No mandatory sign-ups or bloated desktop clients—simply start a meeting, get a smart shareable link, and invite peers across any device (laptops, tablets, smartphones) directly in modern web browsers.

---

## ✨ Key Features

- ⚡ **Instant Room Creation**: One-click meeting creation generating clean, human-readable Room IDs (`xxx-yyyy-zzz`).
- 🎥 **Pre-Join Lobby**: Live camera/microphone mirror preview with mute toggles and name customization before entering.
- 🔗 **Smart Invite Link Sharing**: One-click **"Copy Invite Link"** automatically formats shareable URLs that work across local networks, Wi-Fi, and public domains.
- 👥 **Full WebRTC Mesh Video/Audio**: Low-latency, encrypted direct peer-to-peer streaming powered by Google Public STUN servers.
- 🖥️ **Screen Sharing**: High-definition native screen and application sharing (`getDisplayMedia`).
- 💬 **In-Meeting Real-Time Chat**: Integrated chat drawer with timestamps and user identification.
- 🛡️ **Host Moderation Tools**:
  - Remote-mute any participant
  - Remove troublesome participants
  - "End For All" meeting termination secured by secret host tokens
- 📱 **Cross-Device Ready**: Responsive dark-mode interface powered by Tailwind CSS that scales seamlessly from desktops to mobile devices.
- 💾 **Persistent DB Logs**: Meeting logs, host sessions, and join/leave participant history saved to MongoDB (with zero-config in-memory fallback).

---

## 🏗️ Architecture & Tech Stack

```
┌─────────────────────────────────────────────────────────────┐
│                       CLIENT (React 18)                     │
│  • React Router 6  • Tailwind CSS  • Lucide Icons           │
│  • WebRTC RTCPeerConnection (Mesh Streaming)                │
│  • Socket.io-client (Real-time Signaling)                   │
└──────────────┬──────────────────────────────▲───────────────┘
               │                              │
        Signaling (Socket.io)         Direct P2P Audio/Video
        Offers / Answers / ICE        (Google STUN Servers)
               │                              │
┌──────────────▼──────────────────────────────┴───────────────┐
│                      BACKEND (Node.js)                      │
│  • Express.js REST API  • Socket.io Signaling Server        │
│  • nanoid (Unique Codes)  • CORS & dotenv                   │
└──────────────┬──────────────────────────────────────────────┘
               │
          Mongoose ODM
               │
┌──────────────▼──────────────────────────────────────────────┐
│                    DATABASE (MongoDB)                       │
│  • Meeting State  • Host Tokens  • Participant Logs         │
└─────────────────────────────────────────────────────────────┘
```

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, Vite, React Router 6, Tailwind CSS, Lucide React, Socket.io-client |
| **Backend** | Node.js, Express.js, Socket.io, nanoid, CORS, dotenv |
| **Database** | MongoDB, Mongoose ODM (includes in-memory fallback) |
| **Streaming** | Native Browser WebRTC (`RTCPeerConnection`), Google STUN |

---

## 📂 Project Structure

```text
meet/
├── client/                               # Frontend React App (Vite)
│   ├── src/
│   │   ├── components/                   # VideoTile, Controls, ChatPanel, ParticipantList
│   │   ├── hooks/                        # useWebRTC, useSocket
│   │   ├── pages/                        # Home, Lobby, Meeting, MeetingEnded, NotFound
│   │   ├── utils/                        # webrtcConfig (STUN/TURN & link resolution)
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── package.json
│   ├── tailwind.config.js
│   └── vite.config.js
├── server/                               # Backend Node.js & Socket.io Server
│   ├── config/                           # db.js (MongoDB Connection)
│   ├── controllers/                      # meetingController.js (CRUD & Logs)
│   ├── models/                           # Meeting.js (Mongoose Schema)
│   ├── routes/                           # meetingRoutes.js
│   ├── socket/                           # signaling.js (WebRTC Mesh Signaling)
│   ├── package.json
│   └── server.js
├── .gitignore
└── README.md
```

---

## 🚀 Quick Start Guide

### 1. Clone the Repository
```bash
git clone https://github.com/<your-username>/nirvana-meet.git
cd nirvana-meet
```

### 2. Configure Environment Variables

**Backend (`server/.env`):**
```env
PORT=5000
CLIENT_URL=http://localhost:5173
MONGO_URI=mongodb://127.0.0.1:27017/nirvana_meet
```

**Frontend (`client/.env`):**
```env
VITE_SERVER_URL=http://localhost:5000
```

### 3. Install Dependencies & Run

**Terminal 1 — Backend:**
```bash
cd server
npm install
npm start
```
*(Backend runs on `http://localhost:5000`)*

**Terminal 2 — Frontend:**
```bash
cd client
npm install
npm run dev
```
*(Frontend runs on `http://localhost:5173`)*

---

## 🧪 Testing with Multiple Devices

1. Open `http://localhost:5173` in your browser.
2. Enter your name and click **"New Meeting"**.
3. Inside the call, click **"Copy Invite Link"**.
4. Open an **Incognito Window** or send the link to a **Mobile / Another Laptop** connected to the same Wi-Fi.
5. Enter a guest name and join—both windows will establish a live peer-to-peer video & audio connection!

---

## 🌐 WebRTC Signaling Flow

```
Peer A (Initiator)            Socket.io Signaling Server           Peer B (Receiver)
       |                                   |                               |
       |--- join-room -------------------->|                               |
       |<-- room-joined -------------------|                               |
       |                                   |<-- join-room -----------------|
       |<-- user-joined -------------------|--- room-joined -------------->|
       |                                   |                               |
 (Create Offer)                            |                               |
       |--- signal (Offer SDP) ----------->|                               |
       |                                   |--- signal (Offer SDP) ------->|
       |                                   |                         (Set Remote)
       |                                   |                        (Create Answer)
       |                                   |<-- signal (Answer SDP) -------|
       |<-- signal (Answer SDP) -----------|                               |
  (Set Remote)                             |                               |
       |                                   |                               |
       |<=========== Direct P2P Media Streams (Video / Audio) ============>|
```

---

## 🚢 Deployment

- **Frontend**: Deploy `client/` to [Vercel](https://vercel.com) or [Netlify](https://netlify.com) (`npm run build`).
- **Backend**: Deploy `server/` to [Render](https://render.com), [Railway](https://railway.app), or [Fly.io](https://fly.io) (`node server.js`).
- **Database**: Connect free cloud MongoDB cluster on [MongoDB Atlas](https://www.mongodb.com/atlas).

---

## 👤 Author & Credits

**Developed by [Nitin Dubey](https://github.com/nitindubey06450-arch)**  
*Full Stack Developer*  
- 🐙 GitHub: [@nitindubey06450-arch](https://github.com/nitindubey06450-arch)
- 💼 Web & Real-Time Communications Specialist  
- 🚀 Passionate about clean code, WebRTC, and scalable MERN applications.

---

## 📄 License
This project is open-source and available under the [MIT License](LICENSE).
