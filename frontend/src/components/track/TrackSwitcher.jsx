import { useEffect, useId, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../lib/api';
import ProgressMeter from '../ProgressMeter';
import { Skeleton } from '../Feedback';
import './track-switcher.css';

export default function TrackSwitcher({ model, requested, onRequestHandled, label = 'Switch track' }) {
  const dialog = useRef(null);
  const opener = useRef(null);
  const title = useId();
  const confirmation = useRef(null);
  const navigate = useNavigate();
  const [catalog, setCatalog] = useState(null);
  const [catalogError, setCatalogError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [open, setOpen] = useState(false);
  const [choice, setChoice] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const savingRef = useRef(false);
  const { tracks, loading, error, refetch, switchTrack } = model;
  const currentTrack = tracks.find((row) => row.isCurrent)?.track;
  const savedIds = new Set(tracks.map((row) => row.track.id));
  const options = [
    ...tracks,
    ...(catalog || []).filter((track) => !savedIds.has(track.id)).map((track) => ({ track })),
  ];

  useEffect(() => {
    if (!open && !requested) return;
    let active = true;
    api.get('/tracks').then(({ tracks }) => {
      if (active) setCatalog(tracks);
    }).catch((failure) => { if (active) setCatalogError(failure.message); });
    return () => { active = false; };
  }, [open, attempt, requested]);

  function show(trigger) {
    opener.current = trigger;
    setChoice(null);
    setSaveError('');
    setCatalogError('');
    setOpen(true);
    dialog.current.showModal();
  }

  useEffect(() => {
    if (!requested) return;
    if (!dialog.current.open) {
      opener.current = requested.trigger;
      dialog.current.showModal();
    }
  }, [requested]);

  const selectedTrack = requested?.track ?? choice;
  const visible = open || Boolean(requested);

  function dismiss() {
    if (!savingRef.current) dialog.current.close();
  }

  useEffect(() => {
    if (visible && selectedTrack) confirmation.current?.focus();
  }, [selectedTrack, visible]);

  async function confirm() {
    if (savingRef.current || !selectedTrack || loading || error) return;
    savingRef.current = true;
    setSaving(true);
    setSaveError('');
    try {
      const track = await switchTrack(selectedTrack.id);
      dialog.current?.close();
      navigate(`/tracks/${track.id}`, { state: { trackNotice: `${track.name} is now your current track.` } });
    } catch (failure) {
      setSaveError(failure.message);
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  return (
      <>
        <button type="button" className="pw-button" aria-haspopup="dialog" onClick={(event) => show(event.currentTarget)}>{label}</button>
        <dialog className="track-switcher" ref={dialog} aria-labelledby={title} closedby={saving ? 'none' : 'any'}
          onCancel={(event) => { event.preventDefault(); dismiss(); }}
          onClose={() => { setOpen(false); setChoice(null); (requested?.trigger || opener.current)?.focus(); onRequestHandled?.(); }}
          onClick={(event) => { if (event.target === event.currentTarget) dismiss(); }}>
          <div className="track-switcher-content">
            <header><h2 id={title}>{selectedTrack ? 'Make this your current track?' : 'Switch track'}</h2>
              <button type="button" className="pw-button" aria-label="Close track switcher" onClick={dismiss} disabled={saving}>×</button>
            </header>
            {selectedTrack ? (
              <div className="track-switcher-confirm" ref={confirmation} tabIndex={-1}>
                <strong>{selectedTrack.name}</strong>
                {currentTrack && <p>Your progress in {currentTrack.name} is saved. You can come back anytime.</p>}
                {loading && <Skeleton label="Checking your current track…" />}
                {error && <p role="alert">{error.message} <button type="button" onClick={refetch}>Try again</button></p>}
                {saveError && <p role="alert">{saveError}</p>}
                <div className="track-switcher-actions">
                  <button type="button" className="pw-button" onClick={() => {
                    if (requested) { setOpen(true); onRequestHandled?.(); }
                    setChoice(null);
                  }} disabled={saving}>Back</button>
                  <button type="button" className="pw-button pw-button--primary" disabled={saving || loading || Boolean(error)}
                    onClick={confirm}>{saving ? 'Switching…' : 'Confirm switch'}</button>
                </div>
              </div>
            ) : (
              <>
                {loading || (!catalog && !catalogError) ? <Skeleton label="Loading tracks…" /> : null}
                {error && <p role="alert">{error.message} <button type="button" onClick={refetch}>Try again</button></p>}
                {catalogError && <p role="alert">{catalogError} <button type="button" onClick={() => {
                  setCatalogError(''); setAttempt((value) => value + 1);
                }}>Retry track list</button></p>}
                {options.length > 0 ? <ul className="track-switcher-list">
                  {options.map(({ track, progress, isCurrent, isRecommended, lastActivityAt }) => (
                    <li key={track.id}>
                      <button type="button" disabled={isCurrent || loading || Boolean(error)} onClick={() => {
                        setSaveError(''); setChoice(track);
                      }}>
                        <strong>{track.name}</strong>
                        <span>{isCurrent ? 'Current' : lastActivityAt || (progress && !isRecommended) ? 'Resume' : 'Start new'}{isRecommended ? ' · Recommended' : ''}</span>
                        {progress && <><span>{progress.percent}% complete</span><ProgressMeter value={progress.percent} label={`${track.name} progress`} /></>}
                      </button>
                    </li>
                  ))}
                </ul> : catalog && !error && <p>No tracks are available yet.</p>}
              </>
            )}
          </div>
        </dialog>
      </>
  );
}
