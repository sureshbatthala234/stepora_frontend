import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import AuthPromo from '../components/AuthPromo';

export default function AdminRegister() {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { adminRegister } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (username.trim().length < 3) {
      setError('Username must be at least 3 characters long');
      return;
    }
    if (!email.includes('@')) {
      setError('Please provide a valid email address');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters long');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setError('');
    setSuccess('');
    setSubmitting(true);

    try {
      await adminRegister(username.trim(), email.trim(), password);
      setSuccess('Administrator registered successfully! Redirecting to admin sign in...');
      setTimeout(() => {
        navigate('/admin/login');
      }, 1500);
    } catch (err) {
      const msg = err.response?.data?.message || 'Admin registration failed';
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <AuthPromo />
      <div className="auth-card" style={{ borderColor: '#cbd5e1' }}>
        <div className="auth-header">
          <div style={{ fontSize: '2rem', marginBottom: '0.35rem' }}>🔐</div>
          <h2 className="auth-title">Register Administrator</h2>
          <p className="auth-subtitle">Create a store administration account</p>
        </div>

        {error && <div className="alert-box alert-danger">{error}</div>}
        {success && <div className="alert-box alert-success">{success}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="username">Admin Username</label>
            <input
              id="username"
              type="text"
              placeholder="e.g. lead_admin"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              disabled={submitting}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="email">Official Email</label>
            <input
              id="email"
              type="email"
              placeholder="admin@shoestore.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={submitting}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="password">Password (6+ chars)</label>
            <input
              id="password"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={submitting}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="confirmPassword">Confirm Password</label>
            <input
              id="confirmPassword"
              type="password"
              placeholder="••••••••"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              disabled={submitting}
              required
            />
          </div>

          <button
            type="submit"
            className="btn-primary"
            style={{ background: '#0f172a' }}
            disabled={submitting}
          >
            {submitting ? 'Registering Admin...' : 'Create Admin Account'}
          </button>
        </form>

        <div className="auth-footer-links">
          <div>
            Already an administrator? <Link to="/admin/login">Admin Sign In</Link>
          </div>
          <div>
            <Link to="/login" style={{ color: '#6366f1' }}>
              Not an admin? Login as user
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
