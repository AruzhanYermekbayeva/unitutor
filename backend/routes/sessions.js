const express = require('express');
const Session = require('../models/Session');
const User = require('../models/User');
const Schedule = require('../models/Schedule');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/my', authMiddleware, async (req, res) => {
  if (req.user.role !== 'student') return res.status(403).json({ message: 'Access only for students' });

  try {
    const sessions = await Session.find({ studentId: req.user.id })
      .populate('tutorId', 'name subject pricePerHour rating telegram phone')
      .sort({ date: 1, time: 1 })
      .lean();
    
    console.log(`Found ${sessions.length} sessions for student ${req.user.id}`);
    console.log('Сессии:', sessions);
    
    res.json(sessions);
  } catch (err) {
    console.error('Error /sessions/my:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

router.get('/my-tutor', authMiddleware, async (req, res) => {
  if (req.user.role !== 'tutor') return res.status(403).json({ message: 'Access only for tutors' });

  try {
    const sessions = await Session.find({ tutorId: req.user.id })
      .populate('studentId', 'name email telegram phone')
      .sort({ date: 1, time: 1 })
      .lean();
    res.json(sessions);
  } catch (err) {
    console.error('Error /my-tutor:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

router.post('/', authMiddleware, async (req, res) => {
  if (req.user.role !== 'student') return res.status(403).json({ message: 'Access only for students' });

  const { tutorId, date, time, duration } = req.body;

  if (!tutorId || !date || !time || !duration) {
    return res.status(400).json({ message: 'Not all fields are filled' });
  }

  try {
    console.log('Request data', { tutorId, date, time, duration });
    console.log('User ID:', req.user.id);
    

    const tutor = await User.findById(tutorId);
    console.log('Tutor found:', tutor ? 'Yes' : 'No');
    
    if (!tutor || tutor.role !== 'tutor') {
      return res.status(404).json({ message: 'Tutor not found' });
    }

    const price = Math.round((tutor.pricePerHour / 60) * Number(duration) * 100) / 100;
    console.log('Price:', price, 'Price per hour:', tutor.pricePerHour);

    const allSchedule = await Schedule.find({
      tutorId,
      isActive: true
    });

    const scheduleForDate = allSchedule.filter(slot => {
      if (!slot.date) return false;
      
      const slotDateStr = new Date(slot.date).toISOString().split('T')[0];
      const queryDateStr = date;
      
      console.log(`Data comparisom: ${slotDateStr} === ${queryDateStr} ?`);
      return slotDateStr === queryDateStr;
    });


    if (scheduleForDate.length === 0) {
      console.log('No schedule found for this date');
      return res.status(400).json({ message: 'Tutor is not available at this time' });
    }

    // есть ли слот на это время
    let hasSchedule = false;
    
    for (const slot of scheduleForDate) {
      const slotStart = slot.startTime;
      const slotEnd = slot.endTime;
      
      console.log(`Time chacking: ${time} in range ${slotStart}-${slotEnd}`);
      
      if (time >= slotStart && time <= slotEnd) {
        hasSchedule = true;
        console.log('It fits the slot');
        break;
      }
    }

    if (!hasSchedule) {
      console.log('Tutor is not available at this time');
      return res.status(400).json({ message: 'Tutor is not available at this time' });
    }

    const conflict = await Session.findOne({
      tutorId,
      date,
      time,
      status: { $in: ['pending', 'scheduled', 'confirmed', 'upcoming'] }
    });

    if (conflict) {
      console.log('Found conflicting session:', conflict);
      return res.status(400).json({ message: 'This time is already booked' });
    }

    const session = new Session({
      studentId: req.user.id,
      tutorId,
      date,
      time,
      duration: Number(duration),
      price,
      status: 'pending',
      bookedAt: new Date(),
    });

    console.log('Session created:', session);
    await session.save();
  
    console.log('ID sessions:', session._id);
    console.log('PaymentMethod:', session.paymentMethod); // must be 'cash'

    res.status(201).json(session);
  } catch (err) {
    console.error('Error type:', err.name);
    console.error('Message:', err.message);
    
    if (err.name === 'ValidationError') {
      console.error('Validation errors:');
      for (const field in err.errors) {
        console.error(`  ${field}: ${err.errors[field].message} (value: ${err.errors[field].value})`);
      }
      return res.status(400).json({ 
        message: 'Data validation error',
        errors: err.errors 
      });
    }
    
    console.error('Stack trace:', err.stack);
    res.status(500).json({ message: 'Server error' });
  }
});

router.put('/:id/confirm', authMiddleware, async (req, res) => {
  if (req.user.role !== 'tutor') return res.status(403).json({ message: 'Access only for tutors' });

  try {
    const session = await Session.findById(req.params.id);
    if (!session) return res.status(404).json({ message: 'Session not found' });
    if (session.tutorId.toString() !== req.user.id) return res.status(403).json({ message: 'No access' });
    if (session.status !== 'pending') return res.status(400).json({ message: 'Session already processed' });

    session.status = 'upcoming';
    await session.save();

    res.json(session);
  } catch (err) {
    console.error('Confirmation error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

router.put('/:id/cancel', authMiddleware, async (req, res) => {
  try {
    const session = await Session.findById(req.params.id);
    if (!session) return res.status(404).json({ message: 'Session not found' });
    const isStudent = session.studentId.toString() === req.user.id;
    const isTutor = session.tutorId.toString() === req.user.id;

    if (!isStudent && !isTutor) return res.status(403).json({ message: 'No access' });

    if (session.status === 'completed') return res.status(400).json({ message: 'Completed session cannot be cancelled' });

    session.status = 'cancelled';
    session.cancelledAt = new Date();
    session.cancelledBy = req.user.role;

    await session.save();
    res.json(session);
  } catch (err) {
    console.error('Cancellation error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

router.get('/tutors', async (req, res) => {
  try {
    const tutors = await User.find({ role: 'tutor' })
      .select('-password -__v')
      .lean();
    res.json(tutors);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

router.get('/tutors/:id', async (req, res) => {
  try {
    const tutor = await User.findOne({ _id: req.params.id, role: 'tutor' })
      .select('-password -__v')
      .lean();
    if (!tutor) return res.status(404).json({ message: 'Tutor not found' });
    res.json(tutor);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});
router.get('/tutors/:id/schedule', async (req, res) => {
  try {
    console.log('Fetching schedule for tutor:', req.params.id);
    
    const schedule = await Schedule.find({
      tutorId: req.params.id,
      isActive: true
    }).sort({ date: 1, startTime: 1 });
    
    console.log('Found schedule items:', schedule.length);
    
    res.json(schedule);
  } catch (err) {
    console.error('Schedule fetch error:', err);
    res.status(500).json({ message: 'Error fetching schedule' });
  }
});

router.get('/tutors/:id/available-slots', async (req, res) => {
  const { id } = req.params;
  const { date } = req.query;

  if (!date) return res.status(400).json({ message: 'Date is required' });

  try {
    console.log('Looking for slots for date:', date);
    

    const schedule = await Schedule.find({
      tutorId: id,
      isActive: true
    });

    console.log('Total schedule items:', schedule.length);
    
    const filteredSchedule = schedule.filter(slot => {
      if (!slot.date) return false;
      
      const slotDateStr = new Date(slot.date).toISOString().split('T')[0];
      const queryDateStr = date;
      
      return slotDateStr === queryDateStr;
    });

    console.log('Filtered schedule items:', filteredSchedule.length);
    
    if (!filteredSchedule.length) {
      console.log('No schedule found for this date');
      return res.json([]);
    }

    const existing = await Session.find({
      tutorId: id,
      date,
      status: { $in: ['pending', 'scheduled', 'upcoming'] }
    });

    console.log('Existing sessions:', existing.length);

    const slots = [];
    for (const sch of filteredSchedule) {
      const [sh, sm] = sch.startTime.split(':').map(Number);
      const [eh, em] = sch.endTime.split(':').map(Number);

      let current = sh * 60 + sm;
      const end = eh * 60 + em;

      while (current + 30 <= end) {
        const slot = `${String(Math.floor(current / 60)).padStart(2, '0')}:${String(current % 60).padStart(2, '0')}`;
        const occupied = existing.some(s => s.time === slot);
        if (!occupied) slots.push(slot);
        current += 30;
      }
    }

    console.log('Available slots:', slots);
    res.json(slots);
  } catch (err) {
    console.error('Available slots error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});
router.put('/:id', authMiddleware, async (req, res) => {
  try {
    const session = await Session.findById(req.params.id);
    
    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }

    const isTutor = session.tutorId.toString() === req.user.id;
    const isStudent = session.studentId.toString() === req.user.id;
    
    if (!isTutor && !isStudent) {
      return res.status(403).json({ message: 'No access to this session' });
    }
    if (req.body.status) {
      session.status = req.body.status;
      
      if (req.body.status === 'completed') {
        session.completedAt = new Date();
      }
    }
    if (req.body.notes) session.notes = req.body.notes;

    await session.save();
    res.json(session);
    
  } catch (err) {
    console.error('Session update error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});
module.exports = router;