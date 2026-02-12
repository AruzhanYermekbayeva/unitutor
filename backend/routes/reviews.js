const express = require('express');
const Review = require('../models/Review');
const User = require('../models/User');
const Session = require('../models/Session');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

// Create a review
router.post('/', authMiddleware, async (req, res) => {
  try {
    const { tutorId, sessionId, rating, comment, isAnonymous } = req.body;
    const studentId = req.user.id;

    // Validate input
    if (!tutorId || !sessionId || !rating) {
      return res.status(400).json({ message: 'Tutor ID, Session ID, and rating are required' });
    }

    if (rating < 1 || rating > 5) {
      return res.status(400).json({ message: 'Rating must be between 1 and 5' });
    }

    // Verify session exists and belongs to this student
    const session = await Session.findOne({ _id: sessionId, studentId });
    if (!session) {
      return res.status(403).json({ message: 'Session not found or does not belong to you' });
    }

    // Check if review already exists for this session
    const existingReview = await Review.findOne({ sessionId });
    if (existingReview) {
      return res.status(400).json({ message: 'Review already exists for this session' });
    }

    // Create review
    const review = new Review({
      studentId,
      tutorId,
      sessionId,
      rating,
      comment,
      isAnonymous: isAnonymous || false,
    });

    await review.save();

    // Update tutor's average rating
    const tutorReviews = await Review.find({ tutorId });
    const averageRating = tutorReviews.reduce((sum, r) => sum + r.rating, 0) / tutorReviews.length;
    await User.findByIdAndUpdate(tutorId, { rating: averageRating });

    res.status(201).json({
      message: 'Review created successfully',
      review,
    });
  } catch (error) {
    res.status(500).json({ message: 'Error creating review', error: error.message });
  }
});

// Get all reviews for a tutor
router.get('/tutor/:tutorId', async (req, res) => {
  try {
    const { tutorId } = req.params;

    const reviews = await Review.find({ tutorId })
      .populate({
        path: 'studentId',
        select: 'name',
      })
      .sort({ createdAt: -1 });

    // Hide student name if anonymous
    const sanitizedReviews = reviews.map((review) => {
      const reviewObj = review.toObject();
      if (reviewObj.isAnonymous) {
        reviewObj.studentId = { name: 'Anonymous Student' };
      }
      return reviewObj;
    });

    res.json({
      tutorId,
      averageRating: reviews.length > 0 ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length : 0,
      totalReviews: reviews.length,
      reviews: sanitizedReviews,
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching reviews', error: error.message });
  }
});

// Get a single review
router.get('/:reviewId', async (req, res) => {
  try {
    const { reviewId } = req.params;

    const review = await Review.findById(reviewId)
      .populate('studentId', 'name')
      .populate('tutorId', 'name')
      .populate('sessionId');

    if (!review) {
      return res.status(404).json({ message: 'Review not found' });
    }

    // Hide student name if anonymous
    if (review.isAnonymous) {
      review.studentId = { name: 'Anonymous Student' };
    }

    res.json(review);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching review', error: error.message });
  }
});

// Update a review (only by the student who created it)
router.put('/:reviewId', authMiddleware, async (req, res) => {
  try {
    const { reviewId } = req.params;
    const { rating, comment, isAnonymous } = req.body;
    const studentId = req.user.id;

    const review = await Review.findById(reviewId);
    if (!review) {
      return res.status(404).json({ message: 'Review not found' });
    }

    // Check if user is the review creator
    if (review.studentId.toString() !== studentId) {
      return res.status(403).json({ message: 'You can only update your own reviews' });
    }

    // Update fields
    if (rating !== undefined) {
      if (rating < 1 || rating > 5) {
        return res.status(400).json({ message: 'Rating must be between 1 and 5' });
      }
      review.rating = rating;
    }

    if (comment !== undefined) {
      review.comment = comment;
    }

    if (isAnonymous !== undefined) {
      review.isAnonymous = isAnonymous;
    }

    await review.save();

    // Update tutor's average rating
    const tutorReviews = await Review.find({ tutorId: review.tutorId });
    const averageRating = tutorReviews.reduce((sum, r) => sum + r.rating, 0) / tutorReviews.length;
    await User.findByIdAndUpdate(review.tutorId, { rating: averageRating });

    res.json({
      message: 'Review updated successfully',
      review,
    });
  } catch (error) {
    res.status(500).json({ message: 'Error updating review', error: error.message });
  }
});

// Delete a review (only by the student who created it)
router.delete('/:reviewId', authMiddleware, async (req, res) => {
  try {
    const { reviewId } = req.params;
    const studentId = req.user.id;

    const review = await Review.findById(reviewId);
    if (!review) {
      return res.status(404).json({ message: 'Review not found' });
    }

    // Check if user is the review creator
    if (review.studentId.toString() !== studentId) {
      return res.status(403).json({ message: 'You can only delete your own reviews' });
    }

    const tutorId = review.tutorId;
    await Review.deleteOne({ _id: reviewId });

    // Update tutor's average rating
    const tutorReviews = await Review.find({ tutorId });
    const averageRating = tutorReviews.length > 0 ? tutorReviews.reduce((sum, r) => sum + r.rating, 0) / tutorReviews.length : 0;
    await User.findByIdAndUpdate(tutorId, { rating: averageRating });

    res.json({ message: 'Review deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting review', error: error.message });
  }
});

// Get reviews by student (their own reviews)
router.get('/student/my-reviews', authMiddleware, async (req, res) => {
  try {
    const studentId = req.user.id;

    const reviews = await Review.find({ studentId })
      .populate('tutorId', 'name subject')
      .populate('sessionId')
      .sort({ createdAt: -1 });

    res.json({
      totalReviews: reviews.length,
      reviews,
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching your reviews', error: error.message });
  }
});

module.exports = router;
