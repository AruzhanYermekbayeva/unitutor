import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import '../styles/login.css';

export default function Login() {
  const navigate = useNavigate();

  const [credentials, setCredentials] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [modal, setModal] = useState({ show: false, type: '', message: '' });

  const handleChange = (e) => {
    setCredentials({ ...credentials, [e.target.name]: e.target.value });
    if (modal.show) setModal({ show: false, type: '', message: '' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setModal({ show: false, type: '', message: '' });

    if (!credentials.email || !credentials.password) {
      return setModal({ show: true, type: 'error', message: 'Enter email and password' });
    }
    
    try {
      setLoading(true);

      const res = await fetch('http://localhost:5000/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: credentials.email.trim().toLowerCase(),
          password: credentials.password
        })
      });

      const data = await res.json();

      if (!res.ok) {
        return setModal({ 
          show: true, 
          type: 'error', 
          message: data.message || data.error || 'Wrong email/password' 
        });
      }

      if (data.token) localStorage.setItem('token', data.token);
      if (data.user) localStorage.setItem('user', JSON.stringify(data.user));

  
      navigate(
        data.user.role === 'student' ? '/dashboard' : '/tutor-dashboard', 
        { replace: true }
      );

    } catch (err) {
      console.error(err);
      setModal({ 
        show: true, 
        type: 'error', 
        message: 'Server error. Backend on port 5000?' 
      });
    } finally {
      setLoading(false);
    }
  };

  const closeModal = () => setModal({ show: false, type: '', message: '' });

  return (
    <div className="auth-page">
      <div className="auth-container">
        <div className="auth-card">
          <h1>Welcome Back</h1>
          <p>Sign in to your account</p>

        
          {modal.show && (
            <div className={`modal ${modal.type}`}>
              <p>{modal.message}</p>
              <button onClick={closeModal}>×</button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="auth-form">
            <div className="form-group">
              <label>Email</label>
              <input 
                type="email" 
                name="email" 
                value={credentials.email} 
                onChange={handleChange} 
                placeholder="Enter your email" 
                required 
              />
            </div>

            <div className="form-group">
              <label>Password</label>
              <input 
                type="password" 
                name="password" 
                value={credentials.password} 
                onChange={handleChange} 
                placeholder="Enter your password" 
                required 
              />
            </div>

            <button type="submit" className="auth-btn" disabled={loading}>
              {loading ? 'Signing In...' : 'Sign In'}
            </button>
          </form>

          <p className="auth-switch">
            Don't have an account?{' '}
            <Link to="/register" className="auth-link">Sign up</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
