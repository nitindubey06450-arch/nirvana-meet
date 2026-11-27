import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';
import { connectDB } from './config/db.js';
import meetingRoutes from './routes/meetingRoutes.js';
import { setupSignaling } from './socket/signaling.js';

dotenv.config();

const app = express();
const server = http.createServer(app);

const PORT = process.env.PORT || 5000;
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

// Middleware
app.use(
  cors({
    origin: '*',
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE'],
    credentials: true,
  })
);
app.use(express.json());

// Connect to MongoDB
connectDB();

// API Routes
app.use('/api/meetings', meetingRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    app: 'Nirvana Meet Backend',
    time: new Date().toISOString(),
  });
});

// Setup Socket.io
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
  pingTimeout: 60000,
  pingInterval: 25000,
});

setupSignaling(io);

// Start server
server.listen(PORT, () => {
  console.log(`===============================================`);
  console.log(`  Nirvana Meet Server running on port ${PORT}`);
  console.log(`  Client URL allowed: ${CLIENT_URL}`);
  console.log(`===============================================`);
});
