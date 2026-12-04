import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../components/AuthContext';
import { RouteArtwork } from '../components/PathWiseBrand';
import { getTrackStyle } from '../careerTracks';
import { api } from '../lib/api';
import { httpLink, loadRoadmap, studyActivity } from '../lib/roadmap';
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
        const { tracks } = await api.get('/tracks');
        const results = await Promise.allSettled(tracks.map(({ id }) => loadRoadmap(id)));
        if (active) {
          setData({
            partial: results.some((result) => result.status === 'rejected'),
            roadmaps: results.flatMap((result) => result.status === 'fulfilled' ? [result.value] : []),
          });
        }
      } catch { if (active) setFailed(true); }
    }
    load();
    return () => { active = false; };
  }, [retry]);

  if (failed) return <section className="profile-history"><h2>Learning activity</h2><p role="alert">Couldn’t load your activity.</p><button className="profile-quiet-link" type="button" onClick={() => { setFailed(false); setRetry((value) => value + 1); }}>Try again</button></section>;
  if (!data) return <section className="profile-history"><h2>Learning activity</h2><Skeleton label="Loading your activity…" /></section>;
  const started = data.roadmaps.filter((item) => item.progress.completedCount > 0);
  const completed = started.flatMap((item) => item.steps.filter((step) => step.completed).map((step) => ({ ...step, track: item.track })));
  completed.sort((a, b) => Date.parse(b.completedAt) - Date.parse(a.completedAt));
  const xp = started.reduce((sum, item) => sum + item.progress.completedWeight, 0);
  const streak = studyActivity(completed);
  const finished = started.filter((item) => item.progress.totalCount === item.progress.completedCount);
  const achievements = [
    ['CHECK', 'First proof', 'Complete a learning step', completed.length > 0],
    ['PROJECT', 'Project built', 'Complete a project', completed.some((step) => step.type === 'PROJECT')],
    ['FLAME', 'Three-day streak', 'Learn three days in a row', streak >= 3],
    ['STAR', 'Track finisher', 'Complete a full track', finished.length > 0],
  ];

  return (
    <section className="profile-history" aria-labelledby="profile-history-title">
      <h2 id="profile-history-title">Learning activity</h2>
      {data.partial && <p role="status">Some track activity couldn’t be loaded. These totals reflect the tracks available right now.</p>}
      <div className="profile-stats">
        {[['STAR', xp, 'Total XP'], ['CHECK', completed.length, 'Steps completed'], ['FLAME', streak, 'Day streak'], ['MAP', started.length, 'Tracks with progress']].map(([icon, value, label]) => (
          <div key={label}><LearningIcon type={icon} /><strong>{value}</strong><span>{label}</span></div>
        ))}
      </div>
      {!!started.length && <div className="profile-history-grid">
        <section aria-labelledby="profile-progress-title">
          <h3 id="profile-progress-title">Track progress</h3>
          <ul>{started.map(({ track, progress }) => (
            <li key={track.id}><ProgressMeter value={progress.percent} label={`${track.name} progress`} ring /><Link to={`/tracks/${track.id}`}>{track.name}</Link></li>
          ))}</ul>
        </section>
        <section aria-labelledby="profile-proof-title">
          <h3 id="profile-proof-title">Recent completions</h3>
          <ol>{completed.slice(0, 10).map((step) => {
            const link = ['TASK', 'PROJECT'].includes(step.type) ? httpLink(step.proof) : null;
            return <li key={step.id}>
              <LearningIcon type="CHECK" size={17} />
              <div><strong>{step.title}</strong><p>{step.track.name}</p>
                {step.proof && <details><summary>View proof</summary>{link ? <a href={link} target="_blank" rel="noopener noreferrer">Open proof ↗</a> : <p>{step.proof}</p>}</details>}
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
  const { user } = useAuth();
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
