import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../components/AuthContext';
import { RouteArtwork } from '../components/PathWiseBrand';
import { getTrackStyle } from '../careerTracks';
import { api } from '../lib/api';
import { httpLink, stepLabels, studyActivity } from '../lib/roadmap';
import LearningIcon from '../components/LearningIcon';
import ProgressMeter from '../components/ProgressMeter';
import { Skeleton } from '../components/Feedback';
import './profile.css';

function memberSince(createdAt) {
  if (!createdAt) return 'Not available';
  const date = new Date(createdAt);
  if (Number.isNaN(date.getTime())) return 'Not available';
  return new Intl.DateTimeFormat(undefined, {
    month: 'long', year: 'numeric', timeZone: 'UTC',
  }).format(date);
}

function Arrow() {
  return <span aria-hidden="true">→</span>;
}

function CurrentTrack() {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState({ status: 'loading' });

  useEffect(() => {
    let active = true;
    async function loadTrack() {
      try {
        const { current, recommendations } = await api.get('/tracks/recommended');
        if (!active) return;
        if (current == null) {
          setResult({ status: 'empty' });
          return;
        }

        let track = recommendations.find((item) => item.track.id === current)?.track;
        if (!track) {
          const { tracks } = await api.get('/tracks');
          track = tracks.find((item) => item.id === current);
        }
        if (active) setResult(track ? { status: 'ready', track } : { status: 'error' });
      } catch {
        if (active) setResult({ status: 'error' });
      }
    }
    loadTrack();
    return () => { active = false; };
  }, [attempt]);

  const { status, track } = result;
  const color = track && getTrackStyle(track.name)?.color;
  return (
    <section className="profile-track" aria-labelledby="profile-track-title"
      style={color ? { '--profile-track-color': color } : undefined}>
      <h2 id="profile-track-title">Current track</h2>
      <div className="profile-track-content" aria-busy={status === 'loading'}>
        {status === 'loading' && <p role="status">Loading your track…</p>}
        {status === 'error' && (
          <>
            <p role="alert">Couldn’t load your current track.</p>
            <button type="button" className="profile-quiet-link" onClick={() => {
              setResult({ status: 'loading' });
              setAttempt((value) => value + 1);
            }}>Try again <Arrow /></button>
          </>
        )}
        {status === 'empty' && (
          <>
            <h3>You haven’t chosen a track yet.</h3>
            <p>Explore your recommendations to find a starting point.</p>
            <Link className="pathwise-cta profile-track-cta" to="/tracks">Explore tracks <Arrow /></Link>
          </>
        )}
        {status === 'ready' && (
          <>
            <h3>{track.name}</h3>
            <p>{track.description}</p>
            <Link className="pathwise-cta profile-track-cta" to={`/tracks/${track.id}`}>Open roadmap <Arrow /></Link>
          </>
        )}
      </div>
    </section>
  );
}

function LearningHistory() {
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [saved, history] = await Promise.all([api.get('/tracks/mine'), api.get('/me/progress')]);
        if (active) setData({ ...history, tracks: saved.tracks });
      } catch { if (active) setFailed(true); }
    }
    load();
    return () => { active = false; };
  }, [retry]);

  if (failed) return <section className="profile-history"><h2>Learning activity</h2><p role="alert">Couldn’t load your activity.</p><button className="profile-quiet-link" type="button" onClick={() => { setFailed(false); setRetry((value) => value + 1); }}>Try again</button></section>;
  if (!data) return <section className="profile-history"><h2>Learning activity</h2><Skeleton label="Loading your activity…" /></section>;
  const started = data.tracks.filter((item) => item.isCurrent || item.lastActivityAt || !item.isRecommended);
  const completed = data.completions;
  const xp = data.totals.points;
  const streak = studyActivity(completed);
  const finished = started.some(({ progress }) => progress.totalCount > 0 && progress.totalCount === progress.completedCount);
  const achievements = [
    ['CHECK', 'First proof', 'Complete a learning step', data.totals.completedCount > 0],
    ['PROJECT', 'Project built', 'Complete a project', completed.some((step) => step.type === 'PROJECT')],
    ['FLAME', 'Three-day streak', 'Learn three days in a row', streak >= 3],
    ['STAR', 'Track finisher', 'Complete a full track', finished],
  ];

  return (
    <section className="profile-history" aria-labelledby="profile-history-title">
      <h2 id="profile-history-title">Learning activity</h2>
      <div className="profile-stats">
        {[['STAR', xp, 'Total XP'], ['CHECK', data.totals.completedCount, 'Steps completed'], ['FLAME', streak, 'Day streak'], ['MAP', started.length, 'Tracks started']].map(([icon, value, label]) => (
          <div key={label}><LearningIcon type={icon} /><strong>{value}</strong><span>{label}</span></div>
        ))}
      </div>
      {!started.length && <p>You haven’t started a track yet. <Link className="profile-quiet-link" to="/tracks">Explore tracks</Link></p>}
      {!!(started.length || completed.length) && <div className="profile-history-grid">
        <section aria-labelledby="profile-progress-title">
          <h3 id="profile-progress-title">My tracks</h3>
          <ul>{started.map(({ track, progress, isCurrent }) => (
            <li key={track.id}><ProgressMeter value={progress.percent} label={`${track.name} progress`} ring /><Link to={`/tracks/${track.id}`}>{track.name}</Link>{isCurrent && <span className="pw-badge">Current</span>}</li>
          ))}</ul>
        </section>
        <section aria-labelledby="profile-proof-title">
          <h3 id="profile-proof-title">Recent completions</h3>
          <ol>{completed.slice(0, 10).map((step) => {
            const link = ['TASK', 'PROJECT'].includes(step.type) ? httpLink(step.proof) : null;
            return <li key={step.resourceId}>
              <LearningIcon type="CHECK" size={17} />
              <div><strong>{step.title}</strong><p>{step.track.name} · {stepLabels[step.type]} · <time dateTime={step.completedAt}>{new Date(step.completedAt).toLocaleDateString()}</time></p>
                {step.proof && <details><summary>View full proof</summary>{link ? <a href={link} target="_blank" rel="noopener noreferrer">Open proof ↗</a> : <p>{step.proof}</p>}</details>}
              </div>
            </li>;
          })}</ol>
        </section>
      </div>}
      <section className="profile-achievements" aria-labelledby="profile-achievements-title">
        <h3 id="profile-achievements-title">Achievements</h3>
        <ul>{achievements.map(([icon, title, detail, earned]) => (
          <li key={title} data-earned={earned}><LearningIcon type={icon} /><strong>{title}</strong><span>{earned ? 'Earned' : detail}</span></li>
        ))}</ul>
      </section>
    </section>
  );
}

export default function Profile() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const initials = user.name.trim().split(/\s+/).slice(0, 2)
    .map((part) => [...part][0]).join('').toLocaleUpperCase();
  const rows = [
    ['Email address', user.email],
    ['Year of study', user.year != null ? `Year ${user.year}` : 'Not provided'],
    ['Joined PathWise', memberSince(user.createdAt)],
  ];

  return (
    <div className="profile-page">
      <header className="profile-hero">
        <RouteArtwork className="profile-artwork" />
        <div className="profile-identity">
          <span className="profile-avatar" aria-hidden="true">{initials}</span>
          <div className="profile-name">
            <p>Your profile</p>
            <h1>{user.name}</h1>
          </div>
        </div>
      </header>

      <div className="profile-grid">
        <CurrentTrack />
        <section className="profile-account" aria-labelledby="profile-account-title">
          <h2 id="profile-account-title">Account details</h2>
          <dl>
            {rows.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          <div className="profile-account-actions">
            <p>Profile editing is coming soon.</p>
            <button className="pw-button" type="button" onClick={() => { logout(); navigate('/login', { replace: true }); }}>Log out</button>
          </div>
        </section>
      </div>

      <LearningHistory />

      <section className="profile-matching" aria-labelledby="profile-matching-title">
        <div>
          <h2 id="profile-matching-title">Career recommendations</h2>
          <p>Retake the questions when your interests or goals change.</p>
        </div>
        <Link className="profile-quiet-link" to="/onboarding?redo=1">Retake the questions <Arrow /></Link>
      </section>
    </div>
  );
}
