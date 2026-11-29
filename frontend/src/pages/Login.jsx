import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import AuthHero from '../components/AuthHero';
import { useAuth } from '../components/AuthContext';

const fieldClass =
  'h-14 w-full rounded-xl border-2 border-[#6B7A94] bg-[#0C1017] px-4 text-base text-[#F2EFE8] focus:border-[#C8F135] focus:outline-2 focus:outline-offset-2 focus:outline-[#C8F135]';

export default function Login() {
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSubmitting(true);

    const formData = new FormData(event.currentTarget);
    const email = formData.get('email');
    const password = formData.get('password');

    try {
      const user = await login(email, password);
      navigate(
        location.state?.from || (user.role === 'ADMIN' ? '/admin' : '/onboarding'),
        { replace: true },
      );
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="grid min-h-dvh bg-[#0C1017] text-[#F2EFE8] lg:grid-cols-[56fr_44fr]">
      <AuthHero photo="/login-photo.png" />

      <section className="relative -mt-4 flex items-center justify-center rounded-t-3xl bg-[#151B26] px-6 py-10 lg:mt-0 lg:rounded-none lg:px-10">
        <div className="w-full max-w-105">
          <h1 className="text-[32px] leading-tight font-bold">Find your route.</h1>
          <p className="mt-2 text-[#A9B2C3]">Log in to continue your track.</p>

          <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
            <div>
              <label
                htmlFor="login-email"
                className="mb-2 block text-xs font-semibold tracking-widest"
              >
                EMAIL
              </label>
              <input
                id="login-email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="you@email.com"
                required
                className={fieldClass}
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="mb-2 block text-xs font-semibold tracking-widest"
              >
                PASSWORD
              </label>

              <div className="relative">
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  className={`${fieldClass} pr-20`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute top-1 right-1 min-h-12 min-w-12 rounded-lg px-3 text-sm text-[#C8F135]"
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>

              <div className="flex justify-end">
                <Link
                  to="/forgot-password"
                  className="inline-flex min-h-12 items-center text-sm text-[#A9B2C3] hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
            </div>

            {error && (
              <p role="alert" className="text-sm text-[#FF6F59]">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="h-14 w-full rounded-2xl bg-[#C8F135] font-bold text-[#0C1017] hover:bg-[#D5FA5A]"
            >
              {submitting ? 'Logging in…' : 'Log in'} <span aria-hidden="true">→</span>
            </button>
          </form>

          <p className="mt-3 text-center text-sm text-[#A9B2C3]">
            New here?{' '}
            <Link
              to="/register"
              className="inline-flex min-h-12 items-center font-semibold text-[#C8F135] hover:underline"
            >
              Create account
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}