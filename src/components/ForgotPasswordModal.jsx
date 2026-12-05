import React, { useState } from 'react';
import api from '../api/axios';
import Modal from './Modal';

export default function ForgotPasswordModal({ isOpen, onClose, isAdmin = false }) {
  const [step, setStep] = useState(1); // 1: enter email, 2: enter code + new password
  const [email, setEmail] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [issuedCode, setIssuedCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const resetStateAndClose = () => {
    setStep(1);
    setEmail('');
    setResetCode('');
    setIssuedCode('');
    setNewPassword('');
    setConfirmPassword('');
    setError('');
    setSuccess('');
    setSubmitting(false);
    onClose();
  };

  const handleRequestCode = async (e) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter your registered email address');
      return;
    }

    setError('');
    setSuccess('');
    setSubmitting(true);
    try {
      const endpoint = isAdmin
        ? '/api/auth/admin/forgot-password'
        : '/api/auth/forgot-password';
      const res = await api.post(endpoint, { email: email.trim() });
      setIssuedCode(res.data.resetCode || '');
      setStep(2);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to find an account with that email');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!resetCode.trim()) {
      setError('Please enter the 6-digit reset code');
      return;
    }
    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setError('');
    setSuccess('');
    setSubmitting(true);
    try {
      const endpoint = isAdmin
        ? '/api/auth/admin/reset-password'
        : '/api/auth/reset-password';
      const res = await api.post(endpoint, {
        email: email.trim(),
        resetCode: resetCode.trim(),
        newPassword,
      });
      setSuccess(res.data.message || 'Password reset successfully!');
      setTimeout(() => {
        resetStateAndClose();
      }, 1500);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to reset password');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={resetStateAndClose}
      title={isAdmin ? 'Reset Admin Password' : 'Reset Your Password'}
    >
      {error && <div className="alert-box alert-danger">{error}</div>}
      {success && <div className="alert-box alert-success">{success}</div>}

      {step === 1 ? (
        <form onSubmit={handleRequestCode}>
          <p style={{ fontSize: '0.88rem', color: '#64748b', marginBottom: '1rem' }}>
            Enter your registered email address to receive a password reset code.
          </p>
          <div className="form-group">
            <label className="form-label" htmlFor="fp-email">Registered Email</label>
            <input
              id="fp-email"
              type="email"
              placeholder={isAdmin ? 'admin@shoestore.com' : 'alex@example.com'}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={submitting}
              required
            />
          </div>
          <button
            type="submit"
            className="btn-primary"
            style={isAdmin ? { background: '#0f172a' } : undefined}
            disabled={submitting}
          >
            {submitting ? 'Verifying Email...' : 'Send Reset Code'}
          </button>
        </form>
      ) : (
        <form onSubmit={handleResetPassword}>
          {issuedCode && (
            <div className="alert-box alert-success" style={{ marginBottom: '1rem' }}>
              Reset code for <strong>{email}</strong>: <strong style={{ fontSize: '1.05rem', letterSpacing: '0.1em' }}>{issuedCode}</strong>
            </div>
          )}

          <div className="form-group">
            <label className="form-label" htmlFor="fp-code">6-Digit Reset Code</label>
            <input
              id="fp-code"
              type="text"
              placeholder="Enter 6-digit code"
              value={resetCode}
              onChange={(e) => setResetCode(e.target.value)}
              disabled={submitting}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="fp-new-pass">New Password (6+ chars)</label>
            <input
              id="fp-new-pass"
              type="password"
              placeholder="••••••••"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              disabled={submitting}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="fp-confirm-pass">Confirm New Password</label>
            <input
              id="fp-confirm-pass"
              type="password"
              placeholder="••••••••"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              disabled={submitting}
              required
            />
          </div>

          <div style={{ display: 'flex', gap: '0.65rem' }}>
            <button
              type="button"
              className="btn-primary"
              style={{ background: '#e2e8f0', color: '#0f172a', flex: '0 0 auto', width: 'auto', padding: '0.65rem 1rem' }}
              onClick={() => {
                setStep(1);
                setError('');
              }}
              disabled={submitting}
            >
              Back
            </button>
            <button
              type="submit"
              className="btn-primary"
              style={isAdmin ? { background: '#0f172a' } : undefined}
              disabled={submitting}
            >
              {submitting ? 'Resetting...' : 'Reset Password'}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}
