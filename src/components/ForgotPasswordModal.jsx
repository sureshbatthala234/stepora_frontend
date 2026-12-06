import React, { useEffect, useState } from 'react';
import api from '../api/axios';
import Modal from './Modal';

const OTP_DURATION_SECONDS = 300;
const RESEND_COOLDOWN_SECONDS = 60;

export default function ForgotPasswordModal({ isOpen, onClose, isAdmin = false }) {
  const [step, setStep] = useState(1); // 1: email, 2: verify OTP, 3: new password, 4: success
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [otpSecondsLeft, setOtpSecondsLeft] = useState(OTP_DURATION_SECONDS);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const prefix = isAdmin ? '/api/auth/admin' : '/api/auth';

  useEffect(() => {
    if (!isOpen || step !== 2) return undefined;
    const timer = setInterval(() => {
      setOtpSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [isOpen, step]);

  const formatTimer = (totalSec) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const resetStateAndClose = () => {
    setStep(1);
    setEmail('');
    setOtp('');
    setResetToken('');
    setNewPassword('');
    setConfirmPassword('');
    setShowNewPass(false);
    setShowConfirmPass(false);
    setOtpSecondsLeft(OTP_DURATION_SECONDS);
    setResendCooldown(0);
    setError('');
    setInfo('');
    setSubmitting(false);
    onClose();
  };

  const handleSendOtp = async (e) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid registered email address.');
      return;
    }

    setError('');
    setInfo('');
    setSubmitting(true);
    try {
      const res = await api.post(`${prefix}/forgot-password`, { email: email.trim() });
      setInfo(res.data?.message || 'If an account is registered with this email, a verification code has been sent.');
      setOtp('');
      setOtpSecondsLeft(OTP_DURATION_SECONDS);
      setResendCooldown(RESEND_COOLDOWN_SECONDS);
      setStep(2);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to send OTP. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    if (resendCooldown > 0 || submitting) return;
    setError('');
    setInfo('');
    setSubmitting(true);
    try {
      const res = await api.post(`${prefix}/resend-otp`, { email: email.trim() });
      setInfo(res.data?.message || 'A new verification code has been sent.');
      setOtp('');
      setOtpSecondsLeft(OTP_DURATION_SECONDS);
      setResendCooldown(RESEND_COOLDOWN_SECONDS);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to resend OTP right now.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(otp.trim())) {
      setError('Please enter the 6-digit OTP.');
      return;
    }
    if (otpSecondsLeft <= 0) {
      setError('This OTP has expired. Please click Resend OTP.');
      return;
    }

    setError('');
    setInfo('');
    setSubmitting(true);
    try {
      const res = await api.post(`${prefix}/verify-otp`, {
        email: email.trim(),
        otp: otp.trim(),
      });
      setResetToken(res.data?.resetToken || '');
      setStep(3);
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid or expired OTP.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('New password and confirm password do not match.');
      return;
    }

    setError('');
    setInfo('');
    setSubmitting(true);
    try {
      await api.post(`${prefix}/reset-password`, {
        email: email.trim(),
        resetToken,
        newPassword,
        confirmPassword,
      });
      setStep(4);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to reset password.');
    } finally {
      setSubmitting(false);
    }
  };

  const primaryBtnStyle = isAdmin ? { background: '#0f172a' } : undefined;

  return (
    <Modal
      isOpen={isOpen}
      onClose={resetStateAndClose}
      title={isAdmin ? 'Admin Password Recovery' : 'Forgot Password'}
    >
      {error && <div className="alert-box alert-danger">{error}</div>}
      {info && step === 2 && <div className="alert-box alert-success">{info}</div>}

      {step === 1 && (
        <form onSubmit={handleSendOtp}>
          <p style={{ fontSize: '0.88rem', color: '#64748b', marginBottom: '1rem' }}>
            Enter your registered email address to receive a 6-digit verification code.
          </p>
          <div className="form-group">
            <label className="form-label" htmlFor="fp-email">Registered Email</label>
            <input
              id="fp-email"
              type="email"
              placeholder={isAdmin ? 'admin@shoestore.com' : 'you@example.com'}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={submitting}
              required
            />
          </div>
          <button type="submit" className="btn-primary" style={primaryBtnStyle} disabled={submitting}>
            {submitting ? 'Sending OTP...' : 'Send OTP'}
          </button>
          <div style={{ textAlign: 'center', marginTop: '0.75rem' }}>
            <button type="button" className="forgot-password-btn" onClick={resetStateAndClose}>
              Back to Login
            </button>
          </div>
        </form>
      )}

      {step === 2 && (
        <form onSubmit={handleVerifyOtp}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', fontSize: '0.85rem', color: '#475569' }}>
            <span>Code sent to <strong>{email}</strong></span>
            <span style={{ fontWeight: 700, color: otpSecondsLeft <= 60 ? '#dc2626' : '#0f172a' }}>
              {otpSecondsLeft > 0 ? `Expires in ${formatTimer(otpSecondsLeft)}` : 'OTP Expired'}
            </span>
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="fp-otp">6-Digit OTP</label>
            <input
              id="fp-otp"
              type="text"
              inputMode="numeric"
              maxLength={6}
              placeholder="Enter 6-digit OTP"
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
              disabled={submitting}
              required
              style={{ letterSpacing: '0.2em', fontWeight: 600 }}
            />
          </div>
          <button
            type="submit"
            className="btn-primary"
            style={primaryBtnStyle}
            disabled={submitting || otpSecondsLeft <= 0}
          >
            {submitting ? 'Verifying...' : 'Verify OTP'}
          </button>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.75rem' }}>
            <button
              type="button"
              className="forgot-password-btn"
              onClick={handleResendOtp}
              disabled={resendCooldown > 0 || submitting}
            >
              {resendCooldown > 0 ? `Resend OTP (${resendCooldown}s)` : 'Resend OTP'}
            </button>
            <button type="button" className="forgot-password-btn" onClick={() => { setStep(1); setError(''); setInfo(''); }}>
              Change Email
            </button>
          </div>
        </form>
      )}

      {step === 3 && (
        <form onSubmit={handleResetPassword}>
          <p style={{ fontSize: '0.88rem', color: '#64748b', marginBottom: '1rem' }}>
            Create a new password for <strong>{email}</strong>.
          </p>
          <div className="form-group">
            <label className="form-label" htmlFor="fp-new-pass">New Password (6+ chars)</label>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <input
                id="fp-new-pass"
                type={showNewPass ? 'text' : 'password'}
                placeholder="Enter new password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                disabled={submitting}
                required
                style={{ flex: 1 }}
              />
              <button
                type="button"
                className="forgot-password-btn"
                onClick={() => setShowNewPass((v) => !v)}
                style={{ whiteSpace: 'nowrap', padding: '0 0.5rem' }}
              >
                {showNewPass ? 'Hide' : 'Show'}
              </button>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="fp-confirm-pass">Confirm Password</label>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <input
                id="fp-confirm-pass"
                type={showConfirmPass ? 'text' : 'password'}
                placeholder="Re-enter new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                disabled={submitting}
                required
                style={{ flex: 1 }}
              />
              <button
                type="button"
                className="forgot-password-btn"
                onClick={() => setShowConfirmPass((v) => !v)}
                style={{ whiteSpace: 'nowrap', padding: '0 0.5rem' }}
              >
                {showConfirmPass ? 'Hide' : 'Show'}
              </button>
            </div>
          </div>
          <button type="submit" className="btn-primary" style={primaryBtnStyle} disabled={submitting}>
            {submitting ? 'Resetting Password...' : 'Reset Password'}
          </button>
        </form>
      )}

      {step === 4 && (
        <div style={{ textAlign: 'center', padding: '0.5rem 0' }}>
          <div className="alert-box alert-success" style={{ marginBottom: '1rem' }}>
            Your password has been reset successfully!
          </div>
          <button type="button" className="btn-primary" style={primaryBtnStyle} onClick={resetStateAndClose}>
            Back to Login
          </button>
        </div>
      )}
    </Modal>
  );
}
