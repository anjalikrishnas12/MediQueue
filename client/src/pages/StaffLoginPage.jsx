import React, { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Lock, Mail, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import AlertMessage from '../components/AlertMessage';

export default function StaffLoginPage() {
  const { isAuthenticated, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectPath = location.state?.from || '/admin';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to={redirectPath} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !password) {
      setError('Please enter both your staff email and password.');
      return;
    }

    setSubmitting(true);
    try {
      await login({ email: email.trim(), password });
      navigate(redirectPath, { replace: true });
    } catch (err) {
      setError(err.message || 'Sign in failed. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container page-container auth-wrapper">
      <div className="card auth-card">
        <div className="auth-header">
          <span className="auth-icon" aria-hidden="true">
            <ShieldCheck size={26} />
          </span>
          <h1>Hospital Staff Login</h1>
          <p>Sign in with your authorized staff account to manage today&apos;s queue.</p>
        </div>

        <AlertMessage type="error" message={error} onClose={() => setError('')} />

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label htmlFor="staff-email">
              <Mail size={15} /> Staff Email
            </label>
            <input
              id="staff-email"
              type="email"
              autoComplete="email"
              placeholder="admin@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="staff-password">
              <Lock size={15} /> Password
            </label>
            <input
              id="staff-password"
              type="password"
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-lg btn-block"
            disabled={submitting}
          >
            {submitting ? 'Signing in...' : 'Sign In to Dashboard'}
          </button>
        </form>

        <div className="auth-hint">
          <strong>Local demo setup:</strong> Configure <code>ADMIN_EMAIL</code> and{' '}
          <code>ADMIN_PASSWORD</code> in your <code>.env</code> file and run{' '}
          <code>npm run seed:admin</code> inside <code>server/</code> to create the first
          staff account.
        </div>
      </div>
    </div>
  );
}
