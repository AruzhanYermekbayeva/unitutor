const express = require('express');
const Payment = require('../models/Payment');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', authMiddleware, async (req, res) => {
  const payments = await Payment.find({ userId: req.user.id });
  res.json(payments);
});

router.post('/', authMiddleware, async (req, res) => {
  const { method, details } = req.body;
  const payment = new Payment({ userId: req.user.id, method, details });
  await payment.save();
  res.status(201).json(payment);
});

router.delete('/:id', authMiddleware, async (req, res) => {
  const payment = await Payment.findById(req.params.id);
  if (!payment || payment.userId.toString() !== req.user.id) return res.status(404).json({ message: 'Payment not found' });
  await payment.remove();
  res.json({ message: 'Deleted' });
});

module.exports = router;