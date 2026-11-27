import express from 'express';
import { createMeeting, getMeeting, endMeeting } from '../controllers/meetingController.js';

const router = express.Router();

router.post('/', createMeeting);
router.get('/:roomId', getMeeting);
router.patch('/:roomId/end', endMeeting);

export default router;
