import React, { useEffect, useMemo, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import '../styles/tutor-dashboard.css';
import '../styles/reviews.css';
import ReviewsList from '../components/ReviewsList';
import { formatPrice, formatPriceWithCurrency } from '../utils/formatPrice';

const API_URL = 'http://localhost:5000/api';

export default function TutorDashboard() {
  const navigate = useNavigate();
  const token = localStorage.getItem('token');

  const [user, setUser] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [schedule, setSchedule] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notification, setNotification] = useState(null);

  const [activeTab, setActiveTab] = useState('sessions');
  const [filter, setFilter] = useState('pending');

  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [isAddingSlot, setIsAddingSlot] = useState(false);

  const [profileForm, setProfileForm] = useState({
    subject: '',
    pricePerHour: '',
    university: '',
    bio: '',
    telegram: '',
  });

  const [newSlotForm, setNewSlotForm] = useState({
    date: '',
    startTime: '',
    endTime: '',
  });

  const [actionInProgress, setActionInProgress] = useState({
    confirm: null,
    cancel: null,
    complete: null,
    deleteSlot: null,
  });
  const showNotification = (message, type = 'info') => {
    if (!message) return;
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 4000);
  };

 //load alll data
  const loadData = useCallback(async () => {
    if (!token) {
      navigate('/login', { replace: true });
      return;
    }

    setLoading(true);

    try {
      const profileRes = await fetch(`${API_URL}/profile`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!profileRes.ok) {
        const errData = await profileRes.json().catch(() => ({}));
        throw new Error(errData.message || 'Failed to load profile');
      }

      const profile = await profileRes.json();

      if (profile.role !== 'tutor') {
        navigate('/dashboard', { replace: true });
        return;
      }

      setUser(profile);
      setProfileForm({
        subject: profile.subject || '',
        pricePerHour: profile.pricePerHour || '',
        university: profile.university || '',
        bio: profile.bio || '',
        telegram: profile.telegram || '',
      });

      //load sessions and schedule in параллельно
      const [sessionsRes, scheduleRes] = await Promise.all([
        fetch(`${API_URL}/sessions/my-tutor`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${API_URL}/schedule/my`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);

      if (sessionsRes.ok) {
        setSessions((await sessionsRes.json()) || []);
      } else {
        showNotification('Failed to load sessions', 'error');
      }

      if (scheduleRes.ok) {
        setSchedule((await scheduleRes.json()) || []);
      } else {
        showNotification('Failed to load schedule', 'error');
      }
    } catch (err) {
      showNotification(err.message || 'Failed to load data', 'error');
    } finally {
      setLoading(false);
    }
  }, [token, navigate]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  //статистика но надо фиксить
  const stats = useMemo(() => {
    const pending = sessions.filter(s => s.status === 'pending').length;
    const upcoming = sessions.filter(s => ['upcoming', 'scheduled', 'confirmed'].includes(s.status)).length;
    const completed = sessions.filter(s => s.status === 'completed').length;
    const cancelled = sessions.filter(s => s.status === 'cancelled').length;

    const totalEarnings = sessions
      .filter(s => s.status === 'completed')
      .reduce((sum, s) => sum + Number(s.price || 0), 0);

    const uniqueStudents = new Set(
      sessions.map(s => s.studentId?._id).filter(Boolean)
    ).size;

    return {
      pending,
      upcoming,
      completed,
      cancelled,
      total: sessions.length,
      totalEarnings,
      totalStudents: uniqueStudents,
    };
  }, [sessions]);

  const filteredSessions = useMemo(() => {
    const now = new Date();
    const today = now.toISOString().split('T')[0];

    return sessions
      .filter(session => {
        if (filter === 'pending') return session.status === 'pending';
        if (filter === 'upcoming') return ['upcoming', 'scheduled', 'confirmed'].includes(session.status);
        if (filter === 'completed') return session.status === 'completed';
        if (filter === 'cancelled') return session.status === 'cancelled';
        if (filter === 'today') {
          return session.date === today && ['upcoming', 'scheduled', 'confirmed'].includes(session.status);
        }
        return true;
      })
      .sort((a, b) => {
        const dateA = new Date(`${a.date}T${a.time}`);
        const dateB = new Date(`${b.date}T${b.time}`);
        return dateA - dateB;
      });
  }, [sessions, filter]);

  const confirmSession = async (sessionId) => {
    if (actionInProgress.confirm === sessionId) return;

    setActionInProgress(prev => ({ ...prev, confirm: sessionId }));

    try {
      const res = await fetch(`${API_URL}/sessions/${sessionId}/confirm`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || 'Failed to confirm session');
      }

      setSessions(prev =>
        prev.map(s => (s._id === sessionId ? { ...s, status: 'upcoming' } : s))
      );

      showNotification('Session confirmed successfully', 'success');
    } catch (err) {
      showNotification(err.message || 'Failed to confirm session', 'error');
    } finally {
      setActionInProgress(prev => ({ ...prev, confirm: null }));
    }
  };
  const cancelSession = async (sessionId) => {
    if (actionInProgress.cancel === sessionId) return;

    setActionInProgress(prev => ({ ...prev, cancel: sessionId }));

    try {
      const res = await fetch(`${API_URL}/sessions/${sessionId}/cancel`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || 'Failed to cancel session');
      }

      setSessions(prev =>
        prev.map(s => (s._id === sessionId ? { ...s, status: 'cancelled' } : s))
      );

      showNotification('Session cancelled successfully', 'success');
    } catch (err) {
      showNotification(err.message || 'Failed to cancel session', 'error');
    } finally {
      setActionInProgress(prev => ({ ...prev, cancel: null }));
    }
  };


  const completeSession = async (sessionId) => {
    if (actionInProgress.complete === sessionId) return;

    setActionInProgress(prev => ({ ...prev, complete: sessionId }));

    try {
      const res = await fetch(`${API_URL}/sessions/${sessionId}`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: 'completed' }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || 'Failed to complete session');
      }

      setSessions(prev =>
        prev.map(s => (s._id === sessionId ? { ...s, status: 'completed' } : s))
      );

      showNotification('Session marked as completed', 'success');
    } catch (err) {
      showNotification(err.message || 'Failed to complete session', 'error');
    } finally {
      setActionInProgress(prev => ({ ...prev, complete: null }));
    }
  };

const saveProfile = async () => {
  const telegram = profileForm.telegram.trim();

  if (!telegram) {
    showNotification('Telegram username is required', 'error');
    return;
  }

  if (!/^@[\w]{4,32}$/.test(telegram)) {
    showNotification(
      'Telegram username must start with @ and contain 5–33 characters (letters, numbers, underscores)',
      'error'
    );
    return;
  }

  try {
    const res = await fetch(`${API_URL}/profile`, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(profileForm),
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.message || 'Failed to update profile');
    }

    const updatedUser = await res.json();
    setUser(updatedUser);
    setIsEditingProfile(false);
    showNotification('Profile updated successfully', 'success');
  } catch (err) {
    showNotification(err.message || 'Failed to update profile', 'error');
  }
};
  const addScheduleSlot = async () => {
    const { date, startTime, endTime } = newSlotForm;

    if (!date || !startTime || !endTime) {
      showNotification('Please fill all fields', 'error');
      return;
    }

    if (startTime >= endTime) {
      showNotification('End time must be after start time', 'error');
      return;
    }

    try {
      const res = await fetch(`${API_URL}/schedule`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ date, startTime, endTime }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || 'Failed to add slot');
      }

      const addedSlot = await res.json();
      setSchedule(prev => [addedSlot, ...prev]);
      setNewSlotForm({ date: '', startTime: '', endTime: '' });
      setIsAddingSlot(false);
      showNotification('Slot added successfully', 'success');
    } catch (err) {
      showNotification(err.message || 'Failed to add slot', 'error');
    }
  };

  const deleteScheduleSlot = async (id) => {
    if (actionInProgress.deleteSlot === id) return;

    setActionInProgress(prev => ({ ...prev, deleteSlot: id }));

    try {
      const res = await fetch(`${API_URL}/schedule/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || 'Failed to delete slot');
      }

      setSchedule(prev => prev.filter(s => s._id !== id));
      showNotification('Slot deleted successfully', 'success');
    } catch (err) {
      showNotification(err.message || 'Failed to delete slot', 'error');
    } finally {
      setActionInProgress(prev => ({ ...prev, deleteSlot: null }));
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login', { replace: true });
  };

  if (loading) return <div className="loading">Loading...</div>;
  if (!user) return null;

  const minDate = new Date().toISOString().split('T')[0];
  const maxDate = new Date();
  maxDate.setDate(maxDate.getDate() + 31);
  const maxDateStr = maxDate.toISOString().split('T')[0];

  return (
    <div className="tutor-dashboard">
      {notification && (
  <div className={`notification notification-${notification.type}`}>
    <span className="notification-message">{notification.message}</span>
    <button
      className="notification-close"
      onClick={() => setNotification(null)}
      aria-label="Close"
    >
      ×
    </button>
  </div>
)}
      <header className="dashboard-header">
        <h1>Tutor Dashboard</h1>
        <div className="header-right">
          <span className="welcome-text">Welcome, {user.name}!</span>
          <button onClick={logout} className="logout-btn">
            Log Out
          </button>
        </div>
      </header>

      <div className="stats-grid">
        <div className="stat-card pending">
          <div className="stat-number">{stats.pending}</div>
          <div className="stat-label">Pending Confirmation</div>
        </div>
        <div className="stat-card upcoming">
          <div className="stat-number">{stats.upcoming}</div>
          <div className="stat-label">Upcoming</div>
        </div>
        <div className="stat-card completed">
          <div className="stat-number">{stats.completed}</div>
          <div className="stat-label">Completed</div>
        </div>
        <div className="stat-card earnings">
          <div className="stat-number">{formatPrice(stats.totalEarnings)} ₸</div>
          <div className="stat-label">Total Earnings</div>
        </div>
      </div>

      <nav className="tabs-nav">
        <button
          onClick={() => setActiveTab('sessions')}
          className={`tab-btn ${activeTab === 'sessions' ? 'active' : ''}`}
        >
          Sessions ({stats.total})
        </button>
        <button
          onClick={() => setActiveTab('schedule')}
          className={`tab-btn ${activeTab === 'schedule' ? 'active' : ''}`}
        >
          Schedule ({schedule.length})
        </button>
        <button
          onClick={() => setActiveTab('reviews')}
          className={`tab-btn ${activeTab === 'reviews' ? 'active' : ''}`}
        >
          Reviews
        </button>
        <button
          onClick={() => setActiveTab('profile')}
          className={`tab-btn ${activeTab === 'profile' ? 'active' : ''}`}
        >
          Profile
        </button>
      </nav>

      <main className="dashboard-content">
        {activeTab === 'sessions' && (
          <section className="sessions-section">
            <div className="filter-buttons">
              {['pending', 'upcoming', 'today', 'completed', 'cancelled'].map(f => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={`filter-btn ${filter === f ? 'active' : ''}`}
                >
                  {f.charAt(0).toUpperCase() + f.slice(1)}
                </button>
              ))}
            </div>

            {filteredSessions.length === 0 ? (
              <div className="empty-state">
                <p>No {filter} sessions found.</p>
              </div>
            ) : (
              <div className="sessions-list">
                {filteredSessions.map(session => (
                  <div key={session._id} className="session-card">
                    <div className="session-content">
                      <div className="session-header">
                        <div>
                          <h3>Student: {session.studentId?.name || 'Unknown'}</h3>
                          <div className="student-email">
                            Email: {session.studentId?.email || 'Not specified'}
                          </div>

                          {['upcoming', 'confirmed', 'completed'].includes(session.status) && (
                            <div className="student-telegram">
                              Telegram:{' '}
                              {session.studentId?.telegram ? (
                                <a
                                  href={`https://t.me/${session.studentId.telegram.replace('@', '')}`}
                                  target="_blank"
                                  rel="noreferrer"
                                >
                                  {session.studentId.telegram}
                                </a>
                              ) : (
                                'Not specified'
                              )}
                            </div>
                          )}
                        </div>

                        <div className={`session-status status-${session.status}`}>
                          {session.status.charAt(0).toUpperCase() + session.status.slice(1)}
                        </div>
                      </div>

                      <div className="session-details">
                        <div>
                          <div className="detail-label">Date & Time</div>
                          <div className="detail-value">
                            📅 {session.date} · {session.time}
                          </div>
                        </div>
                        <div>
                          <div className="detail-label">Duration</div>
                          <div className="detail-value">
                            ⏱️ {session.duration} min
                          </div>
                        </div>
                        <div>
                          <div className="detail-label">Price</div>
                          <div className="detail-value price">
                            💰 {formatPriceWithCurrency(session.price)}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="session-actions">
                      {session.status === 'pending' && (
                        <>
                          <button
                            onClick={() => confirmSession(session._id)}
                            disabled={actionInProgress.confirm === session._id}
                            className="action-btn confirm-btn"
                          >
                            {actionInProgress.confirm === session._id ? 'Confirming...' : 'Confirm'}
                          </button>
                          <button
                            onClick={() => cancelSession(session._id)}
                            disabled={actionInProgress.cancel === session._id}
                            className="action-btn cancel-btn"
                          >
                            {actionInProgress.cancel === session._id ? 'Cancelling...' : 'Decline'}
                          </button>
                        </>
                      )}

                      {['upcoming', 'confirmed'].includes(session.status) && (
                        <>
                          <button
                            onClick={() => completeSession(session._id)}
                            disabled={actionInProgress.complete === session._id}
                            className="action-btn complete-btn"
                          >
                            {actionInProgress.complete === session._id ? 'Completing...' : 'Complete'}
                          </button>
                          <button
                            onClick={() => cancelSession(session._id)}
                            disabled={actionInProgress.cancel === session._id}
                            className="action-btn cancel-btn"
                          >
                            {actionInProgress.cancel === session._id ? 'Cancelling...' : 'Cancel'}
                          </button>
                        </>
                      )}

                      {session.status === 'completed' && (
                        <button disabled className="action-btn disabled-btn">
                          Completed
                        </button>
                      )}

                      {session.status === 'cancelled' && (
                        <button disabled className="action-btn disabled-btn">
                          Cancelled
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {activeTab === 'schedule' && (
          <section className="schedule-section">
            <div className="section-header-flex">
              <h2>My Schedule</h2>
              {!isAddingSlot && (
                <button onClick={() => setIsAddingSlot(true)} className="add-slot-trigger-mini">
                  + Add Slot
                </button>
              )}
            </div>

            {isAddingSlot && (
              <div className="add-slot-container">
                <div className="add-slot-card">
                  <div className="card-header">
                    <h3>Add New Availability</h3>
                    <p>Select date and time range for students to book</p>
                  </div>

                  <div className="slot-form-grid">
                    <div className="input-group">
                      <label>Date</label>
                      <input
                        type="date"
                        min={minDate}
                        max={maxDateStr}
                        value={newSlotForm.date}
                        onChange={e => setNewSlotForm(p => ({ ...p, date: e.target.value }))}
                        className="custom-input"
                      />
                    </div>

                    <div className="time-range-group">
                      <div className="input-group">
                        <label>Start Time</label>
                        <input
                          type="time"
                          value={newSlotForm.startTime}
                          onChange={e => setNewSlotForm(p => ({ ...p, startTime: e.target.value }))}
                          className="custom-input"
                        />
                      </div>
                      <div className="time-separator">to</div>
                      <div className="input-group">
                        <label>End Time</label>
                        <input
                          type="time"
                          value={newSlotForm.endTime}
                          onChange={e => setNewSlotForm(p => ({ ...p, endTime: e.target.value }))}
                          className="custom-input"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="form-actions-row">
                    <button
                      onClick={() => {
                        setIsAddingSlot(false);
                        setNewSlotForm({ date: '', startTime: '', endTime: '' });
                      }}
                      className="btn-ghost"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={addScheduleSlot}
                      disabled={!newSlotForm.date || !newSlotForm.startTime || !newSlotForm.endTime}
                      className="btn-primary"
                    >
                      Add Slot
                    </button>
                  </div>
                </div>
              </div>
            )}

            {schedule.length === 0 ? (
              <div className="empty-state">
                <p>Your schedule is empty. Add slots so students can book sessions.</p>
              </div>
            ) : (
              <div className="schedule-list">
                {schedule
                  .slice()
                  .sort((a, b) => new Date(a.date) - new Date(b.date))
                  .map(slot => (
                    <div key={slot._id} className="slot-item">
                      <div className="slot-info">
                        <div className="slot-date">
                          {new Date(slot.date).toLocaleDateString('en-US', {
                            weekday: 'short',
                            day: 'numeric',
                            month: 'long',
                          })}
                        </div>
                        <div className="slot-time">
                          {slot.startTime} – {slot.endTime}
                        </div>
                      </div>
                      <button
                        onClick={() => deleteScheduleSlot(slot._id)}
                        disabled={actionInProgress.deleteSlot === slot._id}
                        className="delete-btn-rounded"
                        title="Delete slot"
                      >
                        {actionInProgress.deleteSlot === slot._id ? '...' : '×'}
                      </button>
                    </div>
                  ))}
              </div>
            )}
          </section>
        )}

        {activeTab === 'reviews' && (
          <section className="reviews-section">
            <h2>Your Reviews</h2>
            {user && <ReviewsList tutorId={user._id} />}
          </section>
        )}

        {activeTab === 'profile' && (
          <section className="profile-section">
            <h2>Tutor Profile</h2>

            {isEditingProfile ? (
              <div className="edit-profile-form">
                <div className="profile-inputs">
                  <div>
                    <label>Subject *</label>
                    <input
                      type="text"
                      value={profileForm.subject}
                      onChange={e => setProfileForm(p => ({ ...p, subject: e.target.value }))}
                    />
                  </div>

                  <div>
                    <label>Price per Hour (₸) *</label>
                    <input
                      type="number"
                      value={profileForm.pricePerHour}
                      onChange={e => setProfileForm(p => ({ ...p, pricePerHour: e.target.value }))}
                    />
                  </div>

                  <div>
                    <label>University</label>
                    <input
                      type="text"
                      value={profileForm.university}
                      onChange={e => setProfileForm(p => ({ ...p, university: e.target.value }))}
                    />
                  </div>

                  <div>
                    <label>Bio</label>
                    <textarea
                      value={profileForm.bio}
                      onChange={e => setProfileForm(p => ({ ...p, bio: e.target.value }))}
                      rows={4}
                    />
                  </div>

                  <div>
                    <label>Telegram Username</label>
                    <input
                      type="text"
                      placeholder="@username"
                      value={profileForm.telegram}
                      onChange={e => setProfileForm(p => ({ ...p, telegram: e.target.value }))}
                    />
                  </div>
                </div>

                <div className="form-actions">
                  <button onClick={saveProfile} className="primary-btn">
                    Save
                  </button>
                  <button
                    onClick={() => {
                      setIsEditingProfile(false);
                      setProfileForm({
                        subject: user.subject || '',
                        pricePerHour: user.pricePerHour || '',
                        university: user.university || '',
                        bio: user.bio || '',
                        telegram: user.telegram || '',
                      });
                    }}
                    className="secondary-btn"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <div className="profile-view">
                <div className="profile-header">
                  <h3>{user.name}</h3>
                  <p className="user-email">{user.email}</p>
                </div>

                <div className="profile-info">
                  <div className="info-item">
                    <div className="info-label">Subject</div>
                    <div className="info-value">{user.subject || 'Not specified'}</div>
                  </div>

                  <div className="info-item">
                    <div className="info-label">Price per Hour</div>
                    <div className="info-value price">{formatPrice(user.pricePerHour || '0')} ₸</div>
                  </div>

                  <div className="info-item">
                    <div className="info-label">University</div>
                    <div className="info-value">{user.university || 'Not specified'}</div>
                  </div>

                  <div className="info-item">
                    <div className="info-label">Bio</div>
                    <div className="info-value">{user.bio || 'Not specified'}</div>
                  </div>

                  <div className="info-item">
                    <div className="info-label">Telegram</div>
                    <div className="info-value">
                      {user.telegram ? (
                        <a
                          href={`https://t.me/${user.telegram.replace('@', '')}`}
                          target="_blank"
                          rel="noreferrer"
                        >
                          {user.telegram}
                        </a>
                      ) : (
                        'Not specified'
                      )}
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => setIsEditingProfile(true)}
                  className="edit-profile-btn"
                >
                  Edit Profile
                </button>
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}