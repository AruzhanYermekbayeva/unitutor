import React, { useEffect, useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import '../styles/dashboard.css';
import '../styles/reviews.css';
import ReviewForm from '../components/ReviewForm';
import ReviewsList from '../components/ReviewsList';
import { formatPrice, formatPriceWithCurrency } from '../utils/formatPrice';

export default function Dashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [tutors, setTutors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedSessionForReview, setSelectedSessionForReview] = useState(null);
  const [selectedTutorForReviews, setSelectedTutorForReviews] = useState(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [filteredTutors, setFilteredTutors] = useState([]);

  const token = localStorage.getItem('token');

  useEffect(() => {
    if (!token) {
      navigate('/login', { replace: true });
      return;
    }

    const storedUser = JSON.parse(localStorage.getItem('user') || '{}');
    if (storedUser.role !== 'student') {
      navigate('/tutor-dashboard', { replace: true });
      return;
    }

    const fetchData = async () => {
      setLoading(true);
      setError('');

      try {
        const userRes = await fetch('http://localhost:5000/api/profile', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!userRes.ok) throw new Error('Failed to load profile');
        const userData = await userRes.json();
        setUser(userData);

        const sessionsRes = await fetch('http://localhost:5000/api/sessions/my', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (sessionsRes.ok) {
          setSessions(await sessionsRes.json() || []);
        }

        const tutorsRes = await fetch('http://localhost:5000/api/sessions/tutors', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (tutorsRes.ok) {
          const tutorsData = await tutorsRes.json() || [];
          setTutors(tutorsData);
          setFilteredTutors(tutorsData);
        }
      } catch (err) {
        setError(err.message || 'Failed to load dashboard');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [navigate, token]);

  // tutor filtartion
  useEffect(() => {
    if (!searchQuery.trim()) {
      setFilteredTutors(tutors);
      return;
    }

    const query = searchQuery.toLowerCase();
    const filtered = tutors.filter(t =>
      t.name?.toLowerCase().includes(query) ||
      t.subject?.toLowerCase().includes(query) ||
      t.university?.toLowerCase().includes(query)
    );
    setFilteredTutors(filtered);
  }, [searchQuery, tutors]);

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login', { replace: true });
  };

  const totalSessions = sessions.length;
  const totalSpent = sessions.reduce((sum, s) => sum + Number(s.price || 0), 0);

  if (loading) return <div className="loading-screen">Loading your dashboard...</div>;
  if (error) return <div className="error-screen">{error}</div>;
  if (!user) return <div className="empty-screen">No user data</div>;

  return (
    <div className="dashboard">
      <nav className="dash-nav">
        <div className="nav-brand">
          <h2>UniTutor</h2>
        </div>

        <div className="nav-right">
          <div className="search-container">
            <input
              type="text"
              placeholder="Search tutors by name, subject or university..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="search-input"
            />
            <span className="search-icon">🔍</span>
          </div>

          <span className="greeting">Hello, {user.name?.split(' ')[0] || 'Student'}!</span>

          <Link to="/profile" className="profile-link">
            Profile
          </Link>

          <button onClick={logout} className="logout-button">
            Log out
          </button>
        </div>
      </nav>

      <main className="dash-main">
        {sessions.length > 0 && (
  <section className="recent-sessions">
    <div className="section-head">
      <h2>Sessions</h2>
      <Link to="/sessions" className="view-all-link">
        View all sessions →
      </Link>
    </div>

    <div className="recent-grid">
      {sessions.slice(0, 4).map((s, i) => (
        <div key={s._id || i} className="recent-session-card">
          <div className="card-gradient"></div>
          
          <div className="card-content">
            <div className="session-tutor">
              {s.tutorId?.name || s.tutorName || 'Tutor'}
              <span className="session-subject">· {s.subject || 'Subject'}</span>
            </div>

            <div className="session-time">
              <span className="icon">📅</span> {s.date}
              <span className="time-separator">·</span>
              <span className="icon">🕒</span> {s.time || '—'}
            </div>

            <div className="session-bottom">
              <div className="session-price">
                {formatPriceWithCurrency(s.price || 0)}
              </div>
              <span className={`session-status ${s.status || 'upcoming'}`}>
                {s.status ? s.status.charAt(0).toUpperCase() + s.status.slice(1) : 'Upcoming'}
              </span>
              {s.status === 'completed' && !s.reviewed && (
                <button 
                  onClick={() => setSelectedSessionForReview(s)}
                  className="review-btn"
                  title="Leave a review for this session"
                >
                  ⭐ Review
                </button>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  </section>
)}

        <section className="tutors-section">
          <div className="section-head">
            <h2>Explore Tutors</h2>
            {searchQuery && (
              <div className="search-result-info">
                Found {filteredTutors.length} tutor{filteredTutors.length !== 1 ? 's' : ''}
              </div>
            )}
          </div>

          {filteredTutors.length === 0 ? (
            <div className="no-tutors">
              <p>
                {searchQuery
                  ? `No tutors found for "${searchQuery}"`
                  : 'No tutors available right now'}
              </p>
              {searchQuery && (
                <button onClick={() => setSearchQuery('')} className="clear-btn">
                  Show all tutors
                </button>
              )}
            </div>
          ) : (
            <div className="tutors-grid">
              {filteredTutors.map(t => (
                <div key={t._id} className="tutor-card">
                  <div className="tutor-header">
                    <div className="tutor-avatar">👩‍🏫</div>
                    <h3>{t.name}</h3>
                  </div>

                  <div className="tutor-subject">{t.subject || 'Subject'}</div>

                  <div className="tutor-meta">
                    <span className="tutor-rating">⭐ {t.rating || 'New'}</span>
                    <span>{t.university || 'University'}</span>
                  </div>

                  <div className="tutor-price">
                    {t.pricePerHour ? `${formatPrice(t.pricePerHour)} ₸/hr` : 'Price on request'}
                  </div>

                  <div className="tutor-actions">
                    <button 
                      onClick={() => setSelectedTutorForReviews(t)}
                      className="view-reviews-btn"
                      title="View tutor's reviews"
                    >
                      📋 Reviews
                    </button>
                    <Link to={`/booking/${t._id}`} className="book-button">
                      Book Session
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>

      {/* Review Modal */}
      {selectedSessionForReview && (
        <div className="modal-overlay" onClick={() => setSelectedSessionForReview(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <button 
              className="modal-close"
              onClick={() => setSelectedSessionForReview(null)}
            >
              ✕
            </button>
            <h2>Leave a Review for {selectedSessionForReview.tutorId?.name || selectedSessionForReview.tutorName || 'Tutor'}</h2>
            <ReviewForm 
              sessionId={selectedSessionForReview._id}
              tutorId={selectedSessionForReview.tutorId?._id || selectedSessionForReview.tutorId}
              onReviewSubmitted={() => {
                setSelectedSessionForReview(null);
                // Optionally reload sessions to show review status
              }}
            />
          </div>
        </div>
      )}

      {/* View Tutor Reviews Modal */}
      {selectedTutorForReviews && (
        <div className="modal-overlay" onClick={() => setSelectedTutorForReviews(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <button 
              className="modal-close"
              onClick={() => setSelectedTutorForReviews(null)}
            >
              ✕
            </button>
            <h2>Reviews for {selectedTutorForReviews.name}</h2>
            <ReviewsList tutorId={selectedTutorForReviews._id} />
          </div>
        </div>
      )}
    </div>
  );
}