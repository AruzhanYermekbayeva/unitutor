const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, trim: true, lowercase: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['student', 'tutor'], default: 'student' },
  
  subject: { type: String, trim: true },
  bio: { type: String, trim: true },
  pricePerHour: { type: Number },
  rating: { type: Number, default: 0 },
  university: { type: String, trim: true },
  telegram: {
    type: String,
    trim: true,
    required: function() {
      return this.role === 'tutor';
    }
  },

  phone: { type: String, trim: true }
}, { timestamps: true });

//hashing password before saving
userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
});

// сравнить пароли
userSchema.methods.comparePassword = async function (candidate) {
  return bcrypt.compare(candidate, this.password);
};

module.exports = mongoose.model('User', userSchema);
