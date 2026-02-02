const express = require('express');
const User = require('../models/User');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password -__v');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// апдейт профиля
router.put('/', authMiddleware, async (req, res) => {
  try {
    const updates = req.body; // { name: "New name" }

    if (!updates || Object.keys(updates).length === 0) {
      return res.status(400).json({ message: 'No data to update' });
    }
    delete updates.email;
    delete updates.role;

    const updatedUser = await User.findByIdAndUpdate(
      req.user.id,
      { $set: updates },
      { new: true, runValidators: true }
    ).select('-password -__v');

    if (!updatedUser) return res.status(404).json({ message: 'User not found' });

    res.json(updatedUser);
  } catch (err) {
    console.error('PUT /profile error:', err);
    res.status(500).json({ message: 'Error updating profile' });
  }
});

module.exports = router;