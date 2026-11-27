import { customAlphabet } from 'nanoid';
import { Meeting } from '../models/Meeting.js';
import mongoose from 'mongoose';

// Human-friendly room code generation like abc-defg-hij
const alphabet = 'abcdefghijklmnopqrstuvwxyz0123456789';
const nanoid = customAlphabet(alphabet, 10);

// In-memory fallback if MongoDB is not running locally
const memoryMeetings = new Map();

const isDBConnected = () => mongoose.connection.readyState === 1;

/**
 * Generate a clean room ID: xxx-yyyy-zzz
 */
const generateRoomId = () => {
  const raw = nanoid();
  return `${raw.slice(0, 3)}-${raw.slice(3, 7)}-${raw.slice(7, 10)}`;
};

/**
 * Generate a random secure host token
 */
const generateHostToken = () => {
  return customAlphabet('0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ', 24)();
};

/**
 * POST /api/meetings
 * Create a new meeting
 */
export const createMeeting = async (req, res) => {
  try {
    const { hostName } = req.body;
    const name = hostName && hostName.trim() ? hostName.trim() : 'Host';
    const roomId = generateRoomId();
    const hostToken = generateHostToken();

    const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
    const meetLink = `${clientUrl}/meet/${roomId}`;

    const meetingData = {
      roomId,
      hostName: name,
      hostToken,
      isActive: true,
      startedAt: new Date(),
      participants: [
        {
          name,
          joinedAt: new Date(),
        },
      ],
    };

    if (isDBConnected()) {
      await Meeting.create(meetingData);
    } else {
      memoryMeetings.set(roomId, meetingData);
    }

    return res.status(201).json({
      success: true,
      roomId,
      hostToken,
      hostName: name,
      meetLink,
    });
  } catch (error) {
    console.error('Error creating meeting:', error);
    return res.status(500).json({ success: false, message: 'Failed to create meeting' });
  }
};

/**
 * GET /api/meetings/:roomId
 * Check if a meeting exists and is active
 */
export const getMeeting = async (req, res) => {
  try {
    const { roomId } = req.params;

    let meeting = null;
    if (isDBConnected()) {
      meeting = await Meeting.findOne({ roomId });
    } else {
      meeting = memoryMeetings.get(roomId);
    }

    if (!meeting) {
      return res.status(404).json({
        success: false,
        exists: false,
        message: 'Meeting room not found',
      });
    }

    if (!meeting.isActive) {
      return res.status(410).json({
        success: false,
        exists: true,
        isActive: false,
        message: 'This meeting has already ended',
        endedAt: meeting.endedAt,
      });
    }

    return res.status(200).json({
      success: true,
      exists: true,
      isActive: true,
      roomId: meeting.roomId,
      hostName: meeting.hostName,
      startedAt: meeting.startedAt,
    });
  } catch (error) {
    console.error('Error fetching meeting:', error);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

/**
 * PATCH /api/meetings/:roomId/end
 * Host ends the meeting for everyone
 */
export const endMeeting = async (req, res) => {
  try {
    const { roomId } = req.params;
    const { hostToken } = req.body;

    if (!hostToken) {
      return res.status(401).json({ success: false, message: 'Host token is required' });
    }

    let meeting = null;
    if (isDBConnected()) {
      meeting = await Meeting.findOne({ roomId });
    } else {
      meeting = memoryMeetings.get(roomId);
    }

    if (!meeting) {
      return res.status(404).json({ success: false, message: 'Meeting not found' });
    }

    if (meeting.hostToken !== hostToken) {
      return res.status(403).json({ success: false, message: 'Unauthorized: Invalid host token' });
    }

    meeting.isActive = false;
    meeting.endedAt = new Date();

    if (isDBConnected()) {
      await meeting.save();
    } else {
      memoryMeetings.set(roomId, meeting);
    }

    return res.status(200).json({
      success: true,
      message: 'Meeting ended successfully',
    });
  } catch (error) {
    console.error('Error ending meeting:', error);
    return res.status(500).json({ success: false, message: 'Failed to end meeting' });
  }
};

/**
 * Helper to record participants log from socket
 */
export const logParticipantJoin = async (roomId, name, socketId) => {
  try {
    if (isDBConnected()) {
      await Meeting.updateOne(
        { roomId },
        {
          $push: {
            participants: {
              name,
              socketId,
              joinedAt: new Date(),
            },
          },
        }
      );
    } else if (memoryMeetings.has(roomId)) {
      const meet = memoryMeetings.get(roomId);
      meet.participants = meet.participants || [];
      meet.participants.push({ name, socketId, joinedAt: new Date() });
    }
  } catch (err) {
    console.error('Failed to log participant join:', err);
  }
};

export const logParticipantLeave = async (roomId, socketId) => {
  try {
    if (isDBConnected()) {
      await Meeting.updateOne(
        { roomId, 'participants.socketId': socketId },
        {
          $set: {
            'participants.$.leftAt': new Date(),
          },
        }
      );
    }
  } catch (err) {
    console.error('Failed to log participant leave:', err);
  }
};

export const markMeetingEndedInDB = async (roomId) => {
  try {
    if (isDBConnected()) {
      await Meeting.updateOne(
        { roomId },
        {
          $set: {
            isActive: false,
            endedAt: new Date(),
          },
        }
      );
    } else if (memoryMeetings.has(roomId)) {
      const meet = memoryMeetings.get(roomId);
      meet.isActive = false;
      meet.endedAt = new Date();
    }
  } catch (err) {
    console.error('Failed to mark meeting ended:', err);
  }
};
