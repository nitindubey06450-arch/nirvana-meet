import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Home } from './pages/Home';
import { Lobby } from './pages/Lobby';
import { Meeting } from './pages/Meeting';
import { MeetingEnded } from './pages/MeetingEnded';
import { NotFound } from './pages/NotFound';

function App() {
  return (
    <Routes>
      {/* Home Landing Page */}
      <Route path="/" element={<Home />} />

      {/* Meet Lobby Page: /meet/:roomId */}
      <Route path="/meet/:roomId" element={<Lobby />} />

      {/* Active Call Room: /room/:roomId */}
      <Route path="/room/:roomId" element={<Meeting />} />

      {/* Meeting Ended / Left State */}
      <Route path="/ended" element={<MeetingEnded />} />

      {/* 404 / Invalid meeting */}
      <Route path="/not-found" element={<NotFound />} />
      <Route path="*" element={<Navigate to="/not-found" replace />} />
    </Routes>
  );
}

export default App;
