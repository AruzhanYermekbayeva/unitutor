import { useEffect, useState } from 'react';
import Swal from 'sweetalert2';

const ReviewsList = ({ tutorId }) => {
  const [reviews, setReviews] = useState([]);
  const [averageRating, setAverageRating] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchReviews();
  }, [tutorId]);

  const fetchReviews = async () => {
    try {
      const response = await fetch(
        `http://localhost:5000/api/reviews/tutor/${tutorId}`
      );

      if (!response.ok) {
        throw new Error('Failed to fetch reviews');
      }

      const data = await response.json();
      setReviews(data.reviews || []);
      setAverageRating(data.averageRating || 0);
    } catch (error) {
      console.error('Error fetching reviews:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const renderStars = (rating) => {
    return (
      <div className="star-rating">
        {[1, 2, 3, 4, 5].map((star) => (
          <span key={star} className={`star ${star <= rating ? 'filled' : ''}`}>
            ★
          </span>
        ))}
      </div>
    );
  };

  const handleDeleteReview = async (reviewId) => {
    const confirmed = await Swal.fire({
      title: 'Delete Review?',
      text: 'This action cannot be undone.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
      confirmButtonText: 'Delete',
    });

    if (confirmed.isConfirmed) {
      try {
        const token = localStorage.getItem('token');
        const response = await fetch(
          `http://localhost:5000/api/reviews/${reviewId}`,
          {
            method: 'DELETE',
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (!response.ok) {
          throw new Error('Failed to delete review');
        }

        Swal.fire('Deleted', 'Your review has been deleted', 'success');
        fetchReviews();
      } catch (error) {
        Swal.fire('Error', error.message, 'error');
      }
    }
  };

  if (isLoading) {
    return <div className="reviews-container">Loading reviews...</div>;
  }

  return (
    <div className="reviews-container">
      <div className="reviews-header">
        <h3>Reviews</h3>
        <div className="rating-summary">
          <div className="average-rating">
            {renderStars(Math.round(averageRating))}
            <span className="rating-number">
              {averageRating.toFixed(1)} / 5 ({reviews.length} reviews)
            </span>
          </div>
        </div>
      </div>

      {reviews.length === 0 ? (
        <p className="no-reviews">No reviews yet</p>
      ) : (
        <div className="reviews-list">
          {reviews.map((review) => (
            <div key={review._id} className="review-card">
              <div className="review-header">
                <div className="reviewer-info">
                  <strong>{review.studentId.name}</strong>
                  <span className="review-date">
                    {new Date(review.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <div className="review-actions">
                  <button
                    className="btn-delete-review"
                    onClick={() => handleDeleteReview(review._id)}
                    title="Delete review"
                  >
                    ✕
                  </button>
                </div>
              </div>
              <div className="review-rating">
                {renderStars(review.rating)}
              </div>
              {review.comment && (
                <p className="review-comment">{review.comment}</p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ReviewsList;
