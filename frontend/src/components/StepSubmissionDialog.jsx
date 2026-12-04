import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { validateProof } from '../lib/proofValidation';
import LearningIcon from './LearningIcon';
import ReportBrokenLink from './track/ReportBrokenLink';
import { RouteArtwork } from './PathWiseBrand';
import { formatStudyTime, httpLink, levelLabels, stepLabels } from '../lib/roadmap';
import './step-submission.css';

const fields = {
  VIDEO: ['Video takeaway', 'Describe what you learned in at least 20 characters.'],
  ARTICLE: ['Article summary', 'Summarize a key idea in your own words. Use at least 20 characters.'],
  TASK: ['Solution or note', 'Paste a link to your work or describe what you did in at least 30 characters.'],
  PROJECT: ['Project link', 'Share a repository or live demo URL starting with http:// or https://.'],
};

export default function StepSubmissionDialog({ step, number, trackId, studyAction, onSave, onClose }) {
  const dialog = useRef(null);
  const heading = useRef(null);
  const input = useRef(null);
  const submitting = useRef(false);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { logout } = useAuth();
  const [mode, setMode] = useState('link');
  const [value, setValue] = useState('');
  const [touched, setTouched] = useState(false);
  const [failure, setFailure] = useState('');
  const [saving, setSaving] = useState(false);
  const isTask = step.type === 'TASK';
  const useLink = step.type === 'PROJECT' || (isTask && mode === 'link');
  const [label, instructions] = isTask
    ? (useLink ? ['Solution link', 'Paste a web link to your code, screenshot, or demo.'] : ['Written note', 'Describe your work in at least 30 characters.'])
    : fields[step.type] || ['Proof', 'Describe your work.'];
  const validation = validateProof(step.type, value, isTask ? mode : undefined);
  const error = touched ? validation.error : '';
  const resource = httpLink(step.url);
  const proofLink = step.type === 'PROJECT' || step.type === 'TASK' ? httpLink(step.proof) : null;

  useEffect(() => {
    const element = dialog.current;
    if (!element.open) {
      element.showModal();
      heading.current.focus();
    }
  }, []);

  function dismiss() {
    if (submitting.current) return;
    dialog.current.close();
    onClose();
  }

  async function submit(event) {
    event.preventDefault();
    if (submitting.current) return;
    setTouched(true);
    setFailure('');
    if (!validation.valid) {
      input.current.focus();
      return;
    }
    submitting.current = true;
    setSaving(true);
    try {
      await onSave(value.trim());
      if (dialog.current) {
        dialog.current.close();
        onClose();
      }
    } catch (error) {
      submitting.current = false;
      if (error.status === 401) {
        logout();
        navigate('/login', { replace: true, state: { from: pathname } });
        return;
      }
      if (dialog.current) {
        setFailure(error.message || 'Couldn’t save your proof. Try again.');
        setSaving(false);
      }
    }
  }

  const fieldProps = {
    value, id: 'step-proof', ref: input, readOnly: saving, required: true, maxLength: 2000,
    'aria-describedby': ['proof-instructions', !useLink && 'proof-count', error && 'proof-error'].filter(Boolean).join(' '),
    'aria-invalid': error ? true : undefined,
    onChange: (event) => { setValue(event.target.value); setFailure(''); },
    onBlur: () => setTouched(true),
  };

  return (
    <dialog className="proof-dialog" ref={dialog} aria-labelledby="proof-dialog-title"
      closedby={saving ? 'none' : 'any'} onCancel={(event) => { event.preventDefault(); dismiss(); }}
      onClose={() => { if (!dialog.current?.open) onClose(); }}
      onClick={(event) => {
        if (event.currentTarget !== event.target) return;
        const box = event.currentTarget.getBoundingClientRect();
        if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dismiss();
      }}>
      <header className="proof-header">
        <RouteArtwork className="proof-route" />
        <div className="proof-heading" tabIndex={-1} ref={heading}>
          <div className="proof-marker"><span>Step {number}</span><LearningIcon type={step.type} size={17} /><span>{stepLabels[step.type]}</span><span>{levelLabels[step.level]}</span></div>
          <h2 id="proof-dialog-title">{step.title}</h2>
          <p>Worth {step.weight} {step.weight === 1 ? 'point' : 'points'}{step.estMinutes > 0 && ` · ${formatStudyTime(step.estMinutes)}`}</p>
        </div>
        <button type="button" className="proof-close" aria-label="Close dialog" disabled={saving} onClick={dismiss}>×</button>
      </header>
      <div className="proof-form">
        {studyAction && <section className="proof-study-action" aria-label="Your study action">
          <strong>Your study action</strong><p>{studyAction}</p>
        </section>}
        <div className="proof-resource-actions">
          {resource && <a className="pw-button" href={resource} target="_blank" rel="noopener noreferrer">Open resource ↗</a>}
          <ReportBrokenLink trackId={trackId} resourceId={step.id} />
        </div>
        {step.completed ? (
          <section className="proof-saved" aria-label="Submitted proof">
            {failure && <p className="proof-error" role="alert">{failure}</p>}
            <p className="pw-badge">Completed{step.completedAt && <> · <time dateTime={step.completedAt}>{new Date(step.completedAt).toLocaleDateString()}</time></>}</p>
            {step.proof && (proofLink ? <a href={proofLink} target="_blank" rel="noopener noreferrer">View submitted proof ↗</a> : <p>{step.proof}</p>)}
          </section>
        ) : (
          <form onSubmit={submit} noValidate aria-busy={saving}>
            {isTask && <fieldset disabled={saving} className="proof-mode">
              <legend>Proof type</legend>
              {Object.entries({ link: 'Link', note: 'Written note' }).map(([option, text]) => (
                <label key={option}><input type="radio" name="proof-type" checked={mode === option}
                  onChange={() => { setMode(option); setValue(''); setTouched(false); setFailure(''); }} />{text}</label>
              ))}
            </fieldset>}
            <label htmlFor="step-proof">{label}</label>
            <p id="proof-instructions">{instructions}</p>
            {useLink ? <input type="url" placeholder="https://" {...fieldProps} /> : <textarea rows={4} {...fieldProps} />}
            {!useLink && <p id="proof-count">{value.length} / 2,000 characters</p>}
            {error && <p id="proof-error" className="proof-error">{error}</p>}
            {failure && <p className="proof-error" role="alert">{failure}</p>}
            <div className="proof-actions">
              <button type="button" className="pw-button" disabled={saving} onClick={dismiss}>Cancel</button>
              <button type="submit" className="pw-button pw-button--primary" disabled={saving || !validation.valid}>{saving ? <><span className="proof-spinner" aria-hidden="true" />Saving…</> : 'Submit proof'}</button>
            </div>
          </form>
        )}
      </div>
    </dialog>
  );
}
