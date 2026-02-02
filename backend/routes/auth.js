const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const User = require('../models/User');

const router = express.Router();
router.post('/register', async (req, res) => {
  console.log('[REGISTER] Request:', {
    body: req.body,
    ip: req.ip,
    time: new Date().toISOString()
  });

  try {
    const { name, email, password, role, telegram } = req.body;
    const allowedRoles = ['student', 'tutor'];
    const finalRole = allowedRoles.includes(role) ? role : 'student';
   
    if (!name?.trim() || !email?.trim() || !password?.trim()) {
      return res.status(400).json({ message: 'Name, email and password are required' });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters long' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ message: 'Invalid email format' });
    }


    let telegramTrimmed;
    if (finalRole === 'tutor') {
      telegramTrimmed = (telegram || '').trim();
      if (!telegramTrimmed) {
        return res.status(400).json({ message: 'Telegram is required for tutors' });
      }
      if (!/^@[\w]{4,32}$/.test(telegramTrimmed)) {
        return res.status(400).json({ message: 'Invalid Telegram username' });
      }
    }

    if (await User.findOne({ email: email.toLowerCase().trim() })) {
      return res.status(409).json({ message: 'This email is already registered' });
    }

    const user = new User({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password, // bcrypt сам захеширует
      role: finalRole,
      telegram: finalRole === 'tutor' ? telegramTrimmed : undefined
    });

    await user.save();

    // токен тут генерирутся
    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    console.log('[REGISTER] Success:', user._id, user.email, user.role);

    res.status(201).json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });

  } catch (err) {
    console.error('[REGISTER ERROR]', err);

    if (err.code === 11000) {
      return res.status(409).json({ message: 'This email is already taken' });
    }
    if (err.name === 'ValidationError') {
      return res.status(400).json({ message: Object.values(err.errors)[0].message });
    }

    res.status(500).json({ message: 'Registration error', error: err.message });
  }
});


router.post('/login', async (req, res) => {
  console.log('[LOGIN] Request:', req.body.email);

  try {
    const { email, password } = req.body;

    if (!email?.trim() || !password?.trim()) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    console.log('[LOGIN] Success:', user._id, user.email, user.role);

    res.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (err) {
    console.error('[LOGIN ERROR]', err);
    res.status(500).json({ message: 'Login error', error: err.message });
  }
});

module.exports = router;
