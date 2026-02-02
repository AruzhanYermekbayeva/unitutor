const express = require('express');
const router = express.Router();
const Schedule = require('../models/Schedule');
const authMiddleware = require('../middleware/authMiddleware');
const User = require('../models/User');

// tutor's schedule routes
router.get('/my', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'tutor') {
      return res.status(403).json({ message: 'Access only for tutors' });
    }

    const schedule = await Schedule.find({ 
      tutorId: req.user.id, 
      isActive: true 
    }).sort({ dayOfWeek: 1, startTime: 1 });

    res.json(schedule);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// add a new available slot
router.post('/', authMiddleware, async (req, res) => {
  console.log('[POST /schedule] Recieved', req.body);
  console.log('[POST /schedule] User:', req.user ? req.user._id : 'undefined');

  try {
    if (!req.user || req.user.role !== 'tutor') {
      return res.status(403).json({ message: 'Access only for tutors' });
    }

    const { date, startTime, endTime } = req.body;

    if (!date || !startTime || !endTime) {
      return res.status(400).json({
        message: 'Required fields: date, startTime, endTime',
        received: req.body
      });
    }

    const parsedDate = new Date(date);
    if (isNaN(parsedDate.getTime())) {
      return res.status(400).json({
        message: 'Invalid date format. Expected: YYYY-MM-DD'
      });
    }

    const timeRegex = /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/;
    if (!timeRegex.test(startTime) || !timeRegex.test(endTime)) {
      return res.status(400).json({
        message: 'Invalid time format. Expected: HH:MM'
      });
    }
    const [sh, sm] = startTime.split(':').map(Number);
    const [eh, em] = endTime.split(':').map(Number);

    const startMin = sh * 60 + sm;
    const endMin   = eh * 60 + em;

    console.log(`[POST /schedule] Time in minutes: start ${startMin}, end ${endMin}`);

    if (endMin <= startMin) {
      return res.status(400).json({
        message: 'End time must be later than start time'
      });
    }

    const newSlot = new Schedule({
      tutorId: req.user._id,
      date: parsedDate,
      startTime,
      endTime,
      // dayOfWeek: parsedDate.getDay() 
    });

    await newSlot.save();

    console.log('[POST /schedule] Slot created:', newSlot._id);

    res.status(201).json(newSlot);

  } catch (err) {
    console.error('[POST /schedule] Error:', err);
    res.status(500).json({
      message: 'Server error while creating slot',
      error: err.message
    });
  }
});

router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'tutor') {
      return res.status(403).json({ message: 'Access only for tutors' });
    }

    const schedule = await Schedule.findOne({
      _id: req.params.id,
      tutorId: req.user.id
    });

    if (!schedule) {
      return res.status(404).json({ message: 'Slot not found' });
    }

    await Schedule.findByIdAndDelete(req.params.id);
    res.json({ message: 'Slot deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});
router.get('/my-slots', authMiddleware, async (req, res) => {
  if (req.user.role !== 'tutor') return res.status(403).json({ message: 'Access only for tutors' });
  
  try {
    const slots = await Schedule.find({ tutorId: req.user.id, isActive: true });
    res.json(slots);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});
module.exports = router;
