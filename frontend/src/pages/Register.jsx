import { useState } from 'react';
import '../components/auth-polish.css';
import { Link, useNavigate } from 'react-router-dom';
import AuthHero from '../components/AuthHero';
import { RouteArtwork } from '../components/PathWiseBrand';
import { useAuth } from '../components/AuthContext';

const fields = [
  {
    name: 'name',
    label: 'Full name',
    type: 'text',
    autoComplete: 'name',
  },
  {
    name: 'email',
    label: 'Email',
    type: 'email',
    autoComplete: 'email',
    placeholder: 'you@email.com',
  },
  {
    name: 'password',
    label: 'Password',
    type: 'password',
    autoComplete: 'new-password',
  },
  {
    name: 'confirmPassword',
    label: 'Confirm password',
    type: 'password',
    autoComplete: 'new-password',
  },
  {
    name: 'year',
    label: 'Year of study',
    type: 'select',
    autoComplete: 'off',
    min: 1,
    max: 5,
  },
];

const fieldClass =
  'h-14 w-full rounded-xl border-2 bg-(--canvas) px-4 text-base focus:border-(--accent-text) focus:outline-2 focus:outline-offset-2 focus:outline-(--accent-text)';

export default function Register() {
  const [visiblePasswords, setVisiblePasswords] = useState({});
  const [passwordMismatch, setPasswordMismatch] = useState(false);
  const [passwordLength, setPasswordLength] = useState(0);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();
  const filledNodes = Math.min(4, Math.ceil(passwordLength / 4));

  function toggleVisibility(name) {
    setVisiblePasswords((current) => ({
      ...current,
      [name]: !current[name],
    }));
  }

  function handlePasswordChange(event) {
    const { name, value } = event.currentTarget;

    if (name === 'password') {
      setPasswordLength(value.length);
    }

    setPasswordMismatch(false);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const mismatch = values.get('password') !== values.get('confirmPassword');

    setPasswordMismatch(mismatch);
    setError('');

    if (mismatch) {
      form.elements.namedItem('confirmPassword')?.focus();
      return;
    }

    setSubmitting(true);
    try {
      await register({
        name: values.get('name'),
        email: values.get('email'),
        password: values.get('password'),
        year: values.get('year') || null,
      });
      navigate('/onboarding', { replace: true });
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="grid min-h-dvh bg-(--canvas) text-(--ink) lg:grid-cols-[56fr_44fr]">
      <AuthHero photo="/register-photo.png" />

      <section className="auth-panel relative -mt-4 flex items-center justify-center rounded-t-3xl bg-(--panel) px-6 py-10 lg:mt-0 lg:rounded-none lg:px-10">
        <RouteArtwork className="panel-route" />
        <div className="w-full max-w-105">
          <ol aria-label="Getting started" className="mb-6 flex gap-4 text-sm">
            <li aria-current="step" className="font-semibold text-(--accent-text)">
              Account
            </li>
            <li className="text-(--muted)">Onboarding</li>
            <li className="text-(--muted)">Your track</li>
          </ol>

          <h1 className="text-[32px] leading-tight font-bold">Start your route.</h1>
          <p className="mt-2 text-(--muted)">
            Create your account, then tell us about you.
          </p>

          <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
            {fields.map(({ name, label, type, autoComplete, placeholder, min, max }) => {
              const id = `register-${name}`;
              const isPassword = type === 'password';
              const isMainPassword = name === 'password';
              const isVisible = Boolean(visiblePasswords[name]);
              const isInvalid = name === 'confirmPassword' && passwordMismatch;
              const descriptionId = isInvalid
                ? 'register-password-error'
                : isMainPassword
                  ? 'register-password-length'
                  : undefined;

              return (
                <div key={name}>
                  <label
                    htmlFor={id}
                    className="mb-2 block text-xs font-semibold tracking-widest uppercase"
                  >
                    {label}
                  </label>

                  <div className="relative">
                    {type === 'select' ? (
                      <select
                        id={id}
                        name={name}
                        required
                        defaultValue=""
                        className={`${fieldClass} border-(--control-line)`}
                      >
                        <option value="" disabled>Select your year</option>
                        {[1, 2, 3, 4, 5].map((year) => (
                          <option key={year} value={year}>Year {year}</option>
                        ))}
                      </select>
                    ) : (
                      <input
                        id={id}
                        name={name}
                        type={isVisible ? 'text' : type}
                        autoComplete={autoComplete}
                        placeholder={placeholder}
                        required
                        min={min}
                        max={max}
                        aria-invalid={isInvalid || undefined}
                        aria-describedby={descriptionId}
                        onChange={isPassword ? handlePasswordChange : undefined}
                        className={`${fieldClass} ${isPassword ? 'pr-20' : ''} ${
                          isInvalid ? 'border-(--danger)' : 'border-(--control-line)'
                        }`}
                      />
                    )}

                    {isPassword && (
                      <button
                        type="button"
                        aria-label={`${isVisible ? 'Hide' : 'Show'} ${label.toLowerCase()}`}
                        aria-controls={id}
                        onClick={() => toggleVisibility(name)}
                        className="absolute top-1 right-1 min-h-12 min-w-12 rounded-lg px-3 text-sm text-(--accent-text) focus-visible:outline-2 focus-visible:outline-(--accent-text)"
                      >
                        {isVisible ? 'Hide' : 'Show'}
                      </button>
                    )}
                  </div>

                  {isMainPassword && (
                    <div className="mt-3">
                      <div aria-hidden="true" className="relative flex justify-between">
                        <div className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-(--control-line)" />

                        {[1, 2, 3, 4].map((node) => (
                          <span
                            key={node}
                            className={`relative size-3 rounded-full border-2 ${
                              node <= filledNodes
                                ? 'border-(--accent-text) bg-(--accent)'
                                : 'border-(--control-line) bg-(--panel)'
                            }`}
                          />
                        ))}
                      </div>

                      <p id="register-password-length" className="mt-2 text-sm text-(--muted)">
                        Password length: {passwordLength}{' '}
                        {passwordLength === 1 ? 'character' : 'characters'}
                      </p>
                    </div>
                  )}

                  {isInvalid && (
                    <p
                      id="register-password-error"
                      role="alert"
                      className="mt-2 text-sm text-(--danger)"
                    >
                      Passwords don’t match. Enter the same password in both fields.
                    </p>
                  )}
                </div>
              );
            })}

            {error && (
              <p role="alert" className="text-sm text-(--danger)">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="h-14 w-full rounded-2xl bg-(--accent) font-bold text-(--action-ink) hover:bg-(--accent-hover)"
            >
              {submitting ? 'Creating account…' : 'Create account'}
            </button>
          </form>

          <p className="mt-3 text-center text-sm text-(--muted)">
            Already have an account?{' '}
            <Link
              to="/login"
              className="inline-flex min-h-12 items-center font-semibold text-(--accent-text) hover:underline"
            >
              Log in
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}
