import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import '../styles/booking.css';
import { formatPrice } from '../utils/formatPrice';

const API_URL = 'http://localhost:5000/api';

export default function Booking() {
  const { tutorId } = useParams();
  const navigate = useNavigate();
  const token = localStorage.getItem('token');

  const [tutor, setTutor] = useState(null);
  const [selectedDate, setSelectedDate] = useState('');
  const [availableSlots, setAvailableSlots] = useState([]);
  const [selectedTime, setSelectedTime] = useState('');
  const [duration, setDuration] = useState(60);
  const [endTime, setEndTime] = useState('');
  const [loading, setLoading] = useState(false);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [toast, setToast] = useState(null);

  //list of dates
  const dates = useMemo(() => {
    const list = [];
    const today = new Date();
    for (let i = 0; i < 30; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() + i);

      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      const dateString = `${year}-${month}-${day}`;

      list.push({
        date: dateString,
        displayDate: d.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric', month: 'short' }),
        fullDate: d.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })
      });
    }
    return list;
  }, []);

  useEffect(() => {
    if (dates.length > 0 && !selectedDate) {
      setSelectedDate(dates[0].date);
    }
  }, [dates, selectedDate]);

  const showToast = (message, type = 'success') => {
    if (!message) return;
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  //load tutor data
  useEffect(() => {
    if (!token) {
      navigate('/login');
      return;
    }

    const fetchTutor = async () => {
      try {
        const res = await fetch(`${API_URL}/sessions/tutors/${tutorId}`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.message || 'Failed to load tutor data');
        }

        setTutor(await res.json());
      } catch (err) {
        showToast(err.message, 'error');
      }
    };

    fetchTutor();
  }, [tutorId, token, navigate]);

  //Load available slots when date changes
  useEffect(() => {
    if (!selectedDate || !tutorId || !token) return;

    const fetchAvailableSlots = async () => {
      setSlotsLoading(true);
      try {
        const res = await fetch(
          `${API_URL}/sessions/tutors/${tutorId}/available-slots?date=${selectedDate}`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );

        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.message || 'Failed to load available slots');
        }

        const slotsData = await res.json();
        setAvailableSlots(slotsData);
        setSelectedTime(slotsData.length > 0 ? slotsData[0] : '');
      } catch (err) {
        setAvailableSlots([]);
        showToast(err.message, 'error');
      } finally {
        setSlotsLoading(false);
      }
    };

    fetchAvailableSlots();
  }, [selectedDate, tutorId, token]);

  useEffect(() => {
    if (selectedTime && duration) {
      const [h, m] = selectedTime.split(':').map(Number);
      const totalMin = h * 60 + m + duration;
      const eh = String(Math.floor(totalMin / 60)).padStart(2, '0');
      const em = String(totalMin % 60).padStart(2, '0');
      setEndTime(`${eh}:${em}`);
    } else {
      setEndTime('');
    }
  }, [selectedTime, duration]);

  const handleBooking = async () => {
    if (!selectedTime) {
      showToast('Please select a time slot', 'error');
      return;
    }

    setLoading(true);

    try {
      const res = await fetch(`${API_URL}/sessions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ tutorId, date: selectedDate, time: selectedTime, duration }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.message || 'Booking failed');
      }

      showToast('Session successfully booked! Waiting for tutor confirmation.', 'success');
      setTimeout(() => {
        navigate('/dashboard');
      }, 2200);

    } catch (err) {
      showToast(err.message || 'An error occurred', 'error');
    } finally {
      setLoading(false);
    }
  };

  const currentFullDate = dates.find(d => d.date === selectedDate);

  return (
    <div className="booking-container">
      <header className="booking-header">
        <h1>Book a Session</h1>
        <button onClick={() => navigate('/dashboard')} className="btn-back-link">
          ← Back
        </button>
      </header>

      {tutor && (
        <div className="tutor-mini-card">
          <h2>{tutor.name}</h2>
          <p>
            {tutor.subject} • <strong>{formatPrice(tutor.pricePerHour)} ₸/hr</strong>
          </p>
        </div>
      )}

      <section className="booking-section">
        <h3>1. Select a Date</h3>
        <div className="date-scroll-container">
          {dates.map(d => (
            <button
              key={d.date}
              onClick={() => setSelectedDate(d.date)}
              className={`date-chip ${selectedDate === d.date ? 'active' : ''}`}
            >
              {d.displayDate}
            </button>
          ))}
        </div>
      </section>

      {selectedDate && (
        <section className="booking-section anim-fade-in">
          <h3>2. Available Time for {currentFullDate?.fullDate}</h3>

          {slotsLoading ? (
            <div className="loader">Loading available slots...</div>
          ) : availableSlots.length === 0 ? (
            <div className="empty-msg">No slots available for this day.</div>
          ) : (
            <div className="time-grid">
              {availableSlots.map(t => (
                <button
                  key={t}
                  onClick={() => setSelectedTime(t)}
                  className={`time-chip ${selectedTime === t ? 'active' : ''}`}
                >
                  {t}
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {selectedTime && !slotsLoading && (
        <section className="booking-section summary-section anim-slide-up">
          <h3>3. Session Details</h3>
          <div className="details-box">
            <div className="detail-item">
              <label>Duration</label>
              <select value={duration} onChange={e => setDuration(Number(e.target.value))}>
                <option value={30}>30 min</option>
                <option value={60}>1 hour</option>
                <option value={90}>1.5 hours</option>
                <option value={120}>2 hours</option>
              </select>
            </div>

            <div className="detail-item">
              <label>Time</label>
              <div className="value-text">
                {selectedTime} — {endTime}
              </div>
            </div>

            <div className="detail-item">
              <label>Total Price</label>
              <div className="value-text price">
                {formatPrice(tutor ? tutor.pricePerHour * (duration / 60) : 0)} ₸
              </div>
            </div>
          </div>

          <button
            onClick={handleBooking}
            disabled={loading || !tutor}
            className="btn-confirm-booking"
          >
            {loading ? 'Processing...' : 'Confirm & Book'}
          </button>
        </section>
      )}

      {toast && (
        <div className={`toast toast-${toast.type}`}>
          {toast.message}
          <button
            className="toast-close"
            onClick={() => setToast(null)}
            aria-label="Close"
          >
            ×
          </button>
        </div>
      )}
    </div>
  );
}