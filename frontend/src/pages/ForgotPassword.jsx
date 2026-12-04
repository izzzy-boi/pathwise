import { useState } from 'react';
import { Link } from 'react-router-dom';
import AuthHero from '../components/AuthHero';
import LearningIcon from '../components/LearningIcon';
import '../components/auth-polish.css';
import { api } from '../lib/api';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setMessage('');
    setSubmitting(true);

    try {
      const data = await api.post('/auth/forgot-password', { email });
      setMessage(data.message);
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="recovery-layout">
      <AuthHero photo="/login-photo.png" showNavigation={false} />
    <section className="pathwise-glass auth-panel mx-auto max-w-lg p-5 sm:p-9">
      <h1 className="text-3xl font-bold">Reset your password</h1>
      <p className="mt-2 text-(--muted)">Enter your email and we’ll send a reset link if an account exists.</p>

      <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
        <label className="block">
          <span className="mb-2 block text-sm font-medium">Email</span>
          <input
            type="email"
            name="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="min-h-12 w-full rounded-lg border border-(--control-line) bg-(--canvas) px-3 text-base"
          />
        </label>

        {error && <p role="alert" className="text-sm text-(--danger)">{error}</p>}
        {message && <p role="status" className="account-success text-sm text-(--success)"><LearningIcon type="CHECK" size={18} />{message}</p>}

        <button
          type="submit"
          disabled={submitting}
          className="min-h-12 rounded-lg bg-(--accent) px-4 font-semibold text-(--action-ink) disabled:opacity-60"
        >
          {submitting ? 'Sending…' : 'Send reset link'}
        </button>
      </form>

      <Link to="/login" className="mt-4 inline-block text-sm text-(--accent-text) hover:underline">
        Back to log in
      </Link>
    </section>
    </div>
  );
}
