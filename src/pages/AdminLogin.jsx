import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import ForgotPasswordModal from '../components/ForgotPasswordModal';
import AuthPromo from '../components/AuthPromo';

export default function AdminLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);

  const { adminLogin } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError('Please provide both email and password');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      await adminLogin(email.trim(), password);
      navigate('/admin/dashboard', { replace: true });
    } catch (err) {
      const msg = err.response?.data?.message || 'Access Denied: Invalid admin credentials';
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
          <div style={{ fontSize: '2rem', marginBottom: '0.35rem' }}>🛡️</div>
          <h2 className="auth-title">Admin Portal</h2>
          <p className="auth-subtitle">Authorized personnel and store managers only</p>
        </div>

        {error && <div className="alert-box alert-danger">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="admin-email">Admin Email</label>
            <input
              id="admin-email"
              type="email"
              placeholder="e.g. admin@shoestore.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={submitting}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="admin-password">Admin Password</label>
            <input
              id="admin-password"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={submitting}
              required
            />
            <div style={{ textAlign: 'right', marginTop: '0.35rem' }}>
              <button
                type="button"
                className="forgot-password-btn"
                onClick={() => setForgotOpen(true)}
              >
                Forgot Password?
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="btn-primary"
            style={{ background: '#0f172a' }}
            disabled={submitting}
          >
            {submitting ? 'Verifying Credentials...' : 'Authenticate as Admin'}
          </button>
        </form>

        <div className="auth-footer-links">
          <div>
            Need an admin account? <Link to="/admin/register">Create Admin Account</Link>
          </div>
          <div>
            <Link to="/login" style={{ color: '#6366f1' }}>
              Not an admin? Login as user
            </Link>
          </div>
        </div>
      </div>

      <ForgotPasswordModal
        isOpen={forgotOpen}
        onClose={() => setForgotOpen(false)}
        isAdmin={true}
      />
    </div>
  );
}
