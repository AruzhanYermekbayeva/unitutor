import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import '../styles/register.css';

function Alert({ type, message, onClose }) {
  useEffect(() => {
    const timer = setTimeout(onClose, 3000);
    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <div className={`alert ${type}`}>
      {message}
    </div>
  );
}

export default function Register() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'student',
    telegram: ''
  });

  const [loading, setLoading] = useState(false);
  const [alert, setAlert] = useState(null); 

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const showAlert = (type, message) => {
    setAlert({ type, message });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setAlert(null);

    if (!formData.name || !formData.email || !formData.password) {
      showAlert('error', 'Fill all fields');
      return;
    }
    if (formData.password.length < 6) {
      showAlert('error', 'Password min 6 chars');
      return;
    }
    if (formData.password !== formData.confirmPassword) {
      showAlert('error', 'Passwords do not match');
      return;
    }
    if (formData.role === 'tutor' && !formData.telegram) {
  showAlert('error', 'Telegram is required for tutors');
  return;
}

    const userData = {
      name: formData.name.trim(),
      email: formData.email.trim().toLowerCase(),
      password: formData.password,
      role: formData.role,
      telegram: formData.role === 'tutor' ? formData.telegram.trim() : undefined
    };
    console.log('FormData before sending:', userData);
    try {
      setLoading(true);

      const res = await fetch('http://localhost:5000/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(userData)
      });

      const data = await res.json();

      if (!res.ok) {
        showAlert('error', data.message || data.error || 'Registration failed');
        return;
      }

      showAlert('success', 'Registration successful!');
      setTimeout(() => {
        setFormData({ name:'', email:'', password:'', confirmPassword:'', role:'student', telegram:'' });
        navigate('/login');
      }, 1500);

    } catch {
      showAlert('error', 'Server error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-container">
        <div className="auth-card">
          <h1 className="auth-title">Create Account</h1>

          {alert && (
            <Alert
              type={alert.type}
              message={alert.message}
              onClose={() => setAlert(null)}
            />
          )}

          <form onSubmit={handleSubmit} className="auth-form">
            <div className="form-group">
              <label>Full Name</label>
              <input type="text" name="name" value={formData.name} onChange={handleChange} placeholder="Enter your full name" className="form-input" required />
            </div>

            <div className="form-group">
              <label>Email</label>
              <input type="email" name="email" value={formData.email} onChange={handleChange} placeholder="Enter your email" className="form-input" required />
            </div>

            <div className="form-group">
              <label>Password</label>
              <input type="password" name="password" value={formData.password} onChange={handleChange} placeholder="Create password" className="form-input" required />
            </div>

            <div className="form-group">
              <label>Confirm Password</label>
              <input type="password" name="confirmPassword" value={formData.confirmPassword} onChange={handleChange} placeholder="Confirm password" className="form-input" required />
            </div>

            <div className="form-group">
              <label>Register as</label>
              <select name="role" value={formData.role} onChange={handleChange} className="form-select">
                <option value="student">Student</option>
                <option value="tutor">Tutor</option>
              </select>
            </div>
            {formData.role === 'tutor' && (
  <div className="form-group">
    <label>Telegram Username</label>
    <input
      type="text"
      name="telegram"
      value={formData.telegram}
      onChange={handleChange}
      placeholder="@username"
      className="form-input"
      required
    />
  </div>
)}

            <button type="submit" className="auth-btn" disabled={loading}>
              {loading ? 'Creating...' : 'Create Account'}
            </button>
          </form>

          <p className="auth-switch">
            Already have an account? <Link to="/login" className="auth-link">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
