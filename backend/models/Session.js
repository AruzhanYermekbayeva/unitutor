const mongoose = require('mongoose');

const sessionSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Student mandatory'],
      index: true,
    },

    tutorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Tutor mandatory'],
      index: true,
    },

    date: {
      type: String,
      required: [true, 'Date mandatory'],
      match: [/^\d{4}-\d{2}-\d{2}$/, 'date must be in YYYY-MM-DD format'],
    },

    time: {
      type: String,
      required: [true, 'start time mandatory'],
      match: [/^([01]\d|2[0-3]):[0-5]\d$/, 'time must be in HH:MM format'],
    },

    duration: {
      type: Number,
      required: [true, 'Duration mandatory'],
      min: [15, 'Minimum duration — 15 minutes'],
      max: [240, 'Maximum duration — 4 hours'],
    },

    price: {
      type: Number,
      required: [true, 'Price is mandatory'],
      min: [0, 'Price cannot be negative'],
    },

    status: {
      type: String,
      enum: ['pending', 'scheduled', 'confirmed', 'completed', 'cancelled', 'no-show', 'upcoming'],
      default: 'pending',
      index: true,
    },

    paymentMethod: {
      type: String,
      default: 'cash',
    },

    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'refunded', 'failed'],
      default: 'pending',
    },

    bookedAt: {
      type: Date,
      default: Date.now,
    },

    confirmedAt: {
      type: Date,
    },

    completedAt: {
      type: Date,
    },

    cancelledAt: {
      type: Date,
    },

    cancelledBy: {
      type: String,
      enum: ['student', 'tutor', 'admin', null],
      default: null,
    },

    cancellationReason: {
      type: String,
      trim: true,
      maxlength: 500,
    },

    notes: {
      type: String,
      trim: true,
      maxlength: 1000,
    },

    isOnline: {
      type: Boolean,
      default: true,
    },

    meetingLink: {
      type: String,
      trim: true,
      validate: {
        validator: function (v) {
          return !v || /^https?:\/\//.test(v);
        },
        message: 'Meeting link must start with http/https',
      },
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// datetime начала занятия
sessionSchema.virtual('startDateTime').get(function () {
  return new Date(`${this.date}T${this.time}:00`);
});

// окончаниe
sessionSchema.virtual('endDateTime').get(function () {
  if (!this.startDateTime) return null;
  const end = new Date(this.startDateTime);
  end.setMinutes(end.getMinutes() + this.duration);
  return end;
});

sessionSchema.virtual('minutesUntilStart').get(function () {
  if (!this.startDateTime) return null;
  const now = new Date();
  const diffMs = this.startDateTime - now;
  return Math.round(diffMs / 60000);
});


sessionSchema.index({ tutorId: 1, date: 1, time: 1 });
sessionSchema.index({ studentId: 1, status: 1 });
sessionSchema.index({ status: 1, date: 1 });

// можно ли отменить занятие
sessionSchema.methods.canBeCancelled = function (byUserId) {
  if (this.status === 'completed' || this.status === 'cancelled') return false;
  if (!this.startDateTime) return false;

  const now = new Date();
  const hoursUntilStart = (this.startDateTime - now) / (1000 * 60 * 60);

  return hoursUntilStart > 24 || byUserId.toString() === this.tutorId.toString();
};

module.exports = mongoose.model('Session', sessionSchema);