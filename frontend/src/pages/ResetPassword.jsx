import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import AuthHero from '../components/AuthHero';
import LearningIcon from '../components/LearningIcon';
import '../components/auth-polish.css';
import { api } from '../lib/api';

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [visible, setVisible] = useState(false);
  const [password, setPassword] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setMessage('');
    setSubmitting(true);

    const formData = new FormData(event.currentTarget);
    const password = formData.get('password');
    const confirmPassword = formData.get('confirmPassword');

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      setSubmitting(false);
      return;
    }

    try {
      const data = await api.post('/auth/reset-password', { token, password });
      setMessage(data.message);
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="recovery-layout">
      <AuthHero photo="/register-photo.png" showNavigation={false} />
    <section className="pathwise-glass auth-panel mx-auto max-w-lg p-5 sm:p-9">
      <h1 className="text-3xl font-bold">Choose a new password</h1>

      {token ? (
        <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
          <label className="block">
            <span className="mb-2 block text-sm font-medium">New password</span>
            <input
              type={visible ? "text" : "password"}
              name="password"
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="new-password"
              minLength={8}
              maxLength={72}
              required
              className="min-h-12 w-full rounded-lg border border-(--control-line) bg-(--canvas) px-3 text-base"
            />
          </label>
          <label className="block">
            <span className="mb-2 block text-sm font-medium">Confirm new password</span>
            <input
              type={visible ? "text" : "password"}
              name="confirmPassword"
              autoComplete="new-password"
              minLength={8}
              maxLength={72}
              required
              className="min-h-12 w-full rounded-lg border border-(--control-line) bg-(--canvas) px-3 text-base"
            />
          </label>

          <div className="recovery-controls">
            <button type="button" className="pw-button" aria-pressed={visible} onClick={() => setVisible(!visible)}>{visible ? 'Hide passwords' : 'Show passwords'}</button>
            {password && <div><meter aria-label="Password length" min={0} max={16} value={Math.min(password.length, 16)} /><p className="text-sm text-(--muted)">{password.length < 8 ? 'Use at least 8 characters' : 'Longer passwords are stronger'}</p></div>}
          </div>
          {error && <p role="alert" className="text-sm text-(--danger)">{error}</p>}
          {message && (
            <p role="status" className="account-success text-sm text-(--success)"><LearningIcon type="CHECK" size={18} />
              {message}{' '}
              <Link to="/login" className="font-semibold underline">Log in</Link>
            </p>
          )}

          <button
            type="submit"
            disabled={submitting || Boolean(message)}
            className="min-h-12 rounded-lg bg-(--accent) px-4 font-semibold text-(--action-ink) disabled:opacity-60"
          >
            {submitting ? 'Updating…' : 'Update password'}
          </button>
        </form>
      ) : (
        <p role="alert" className="mt-4 text-(--danger)">
          This reset link is invalid or has expired.{' '}
          <Link to="/forgot-password" className="font-semibold underline">
            Request another link
          </Link>
          .
        </p>
      )}
    </section>
    </div>
  );
}
