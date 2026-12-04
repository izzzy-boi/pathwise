import { useEffect, useRef, useState } from 'react';
import { api } from '../../lib/api';
import LearningIcon from '../LearningIcon';

export default function PersonalPlan({ trackId, hasSteps, steps, onPlan }) {
  const requestedPlan = useRef(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!hasSteps) return;
    let active = true;
    api.get(`/tracks/${trackId}/plan`).then(({ steps: saved }) => {
      if (!active || requestedPlan.current) return;
      onPlan(saved);
    }).catch(() => { /* Students can still use the standard roadmap or request a plan. */ });
    return () => { active = false; };
  }, [trackId, hasSteps, onPlan]);

  async function generate() {
    requestedPlan.current = true;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const { steps: generated } = await api.post(`/tracks/${trackId}/plan`, {});
      onPlan(generated);
      setMessage('Your plan is ready. Open any step for its study action.');
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  if (!hasSteps) return null;
  return (
    <section className="roadmap-personal-plan" aria-label="Personal study plan" aria-busy={busy}>
      <span className="roadmap-plan-icon"><LearningIcon type="STAR" size={22} /></span>
      <div>
        <h2>Personal study plan</h2>
        <p>{steps.length ? 'Open a step to see your suggested action.' : 'Get an AI study action for every step, tailored to your onboarding answers.'}</p>
        {error && <p role="alert">{error}</p>}
        <span className="sr-only" role="status">{busy ? 'Creating your personal study plan…' : message}</span>
      </div>
      {!steps.length && <button type="button" className="pw-button" disabled={busy} onClick={generate}>
        {busy ? 'Creating plan…' : error ? 'Try again' : 'Create my plan'}
      </button>}
    </section>
  );
}
