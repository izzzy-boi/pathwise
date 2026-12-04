import { useEffect, useRef, useState } from 'react';
import { RouteArtwork } from './PathWiseBrand';
import { httpLink, levelLabels, stepLabels } from '../lib/roadmap';
import './step-submission.css';

const fields = {
  VIDEO: ['Video takeaway', 'Describe what you learned in at least 20 characters.'],
  ARTICLE: ['Article summary', 'Summarize a key idea in your own words. Use at least 20 characters.'],
  TASK: ['Solution or note', 'Paste a link to your work or describe what you did in at least 30 characters.'],
  PROJECT: ['Project link', 'Share a repository or live demo URL starting with http:// or https://.'],
};

function validate(type, value) {
  if (!value) return 'Add your proof before submitting.';
  if (value.length > 2000) return 'Keep your proof under 2,001 characters.';
  if (type === 'PROJECT' && !httpLink(value)) return 'Enter a valid http:// or https:// URL.';
  if (type === 'TASK' && !httpLink(value) && value.length < 30) return 'Add a web link or a note of at least 30 characters.';
  if ((type === 'VIDEO' || type === 'ARTICLE') && value.length < 20) return 'Write at least 20 characters.';
  return '';
}

export default function StepSubmissionDialog({ step, number, onSave, onClose }) {
  const dialog = useRef(null);
  const heading = useRef(null);
  const input = useRef(null);
  const submitting = useRef(false);
  const [value, setValue] = useState('');
  const [touched, setTouched] = useState(false);
  const [failure, setFailure] = useState('');
  const [saving, setSaving] = useState(false);
  const [label, instructions] = fields[step.type] || ['Proof', 'Describe your work.'];
  const error = touched ? validate(step.type, value.trim()) : '';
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
    if (validate(step.type, value.trim())) {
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
      if (dialog.current) {
        setFailure(error.message || 'Couldn’t save your proof. Try again.');
        setSaving(false);
      }
    }
  }

  const fieldProps = {
    value, id: 'step-proof', ref: input, readOnly: saving, required: true, maxLength: 2000,
    'aria-describedby': error ? 'proof-instructions proof-error' : 'proof-instructions',
    'aria-invalid': error ? true : undefined,
    onChange: (event) => { setValue(event.target.value); setFailure(''); },
    onBlur: () => setTouched(true),
  };

  return (
    <dialog className="proof-dialog" ref={dialog} aria-labelledby="proof-dialog-title"
      closedby={saving ? 'none' : 'closerequest'} onCancel={(event) => { event.preventDefault(); dismiss(); }}>
      <header className="proof-header">
        <RouteArtwork className="proof-route" />
        <div className="proof-heading" tabIndex={-1} ref={heading}>
          <div className="proof-marker"><span>Step {number}</span><span>{stepLabels[step.type]}</span><span>{levelLabels[step.level]}</span></div>
          <h2 id="proof-dialog-title">{step.title}</h2>
          {step.estMinutes > 0 && <p>{step.estMinutes} min</p>}
        </div>
        <button type="button" className="proof-close" aria-label="Close dialog" disabled={saving} onClick={dismiss}>×</button>
      </header>
      <div className="proof-form">
        {resource && <a className="proof-open-resource pw-button" href={resource} target="_blank" rel="noopener noreferrer">Open resource ↗</a>}
        {step.completed ? (
          <section className="proof-saved" aria-label="Submitted proof">
            <p className="pw-badge">Completed</p>
            {step.proof && (proofLink ? <a href={proofLink} target="_blank" rel="noopener noreferrer">View submitted proof ↗</a> : <p>{step.proof}</p>)}
          </section>
        ) : (
          <form onSubmit={submit} noValidate aria-busy={saving}>
            <label htmlFor="step-proof">{label}</label>
            <p id="proof-instructions">{instructions}</p>
            {step.type === 'PROJECT' ? <input type="url" placeholder="https://" {...fieldProps} /> : <textarea rows={4} {...fieldProps} />}
            {error && <p id="proof-error" className="proof-error">{error}</p>}
            {failure && <p className="proof-error" role="alert">{failure}</p>}
            <div className="proof-actions">
              <button type="button" className="pw-button" disabled={saving} onClick={dismiss}>Cancel</button>
              <button type="submit" className="pw-button pw-button--primary" disabled={saving || Boolean(error)}>{saving ? 'Saving…' : 'Submit proof'}</button>
            </div>
          </form>
        )}
      </div>
    </dialog>
  );
}
