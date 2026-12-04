import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { Flip } from 'gsap/Flip';
import { api } from '../lib/api';
import useMyTracks from '../hooks/useMyTracks';
import TrackSwitcher from '../components/track/TrackSwitcher';
import { getTrackStyle } from '../careerTracks';
import { useMotionPreference } from '../hooks/useMotionPreference';
import { RouteArtwork } from '../components/PathWiseBrand';
import LearningIcon from '../components/LearningIcon';
import ProgressMeter from '../components/ProgressMeter';
import PathWiseLoading from '../components/PathWiseLoading';
import { EmptyState } from '../components/Feedback';
import './tracks.css';

gsap.registerPlugin(useGSAP, Flip);

function TrackMap({ tracks, current, progress }) {
  if (!tracks.length) return null;
  return (
    <section className="track-map" aria-labelledby="track-map-title">
      <h2 id="track-map-title">Your track map</h2>
      <ul className="track-map-stations" role="list" tabIndex={0} aria-label="Tracks on the map">
        {tracks.map((track) => {
          const status = progress[track.id];
          const finished = status?.totalCount > 0 && status.completedCount === status.totalCount;
          const active = track.id === current;
          return (
            <li key={track.id} style={{ '--station-color': getTrackStyle(track.name).color }}>
              <Link to={`/tracks/${track.id}`} aria-current={active ? 'true' : undefined}>
                <span className="track-map-stop">
                  <LearningIcon type={finished ? 'PROJECT' : 'MAP'} size={17} />
                </span>
                <strong>{track.name}</strong>
                <span>{active ? 'Current track' : finished ? 'Completed' : status ? `${status.percent}% complete` : 'Preview roadmap'}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function TrackCard({ track, reason, current, progress, choosing, choose, topMatch }) {
  const style = getTrackStyle(track.name);
  return (
    <article className="track-tile" data-track-tile data-current={current} style={{ '--tile-color': style.color }}>
      <RouteArtwork className="track-tile-art" />
      <header>
        <div className="track-tile-icon"><LearningIcon type={progress?.percent === 100 ? 'PROJECT' : 'MAP'} /></div>
        {progress && <ProgressMeter value={progress.percent} label={`${track.name} progress`} ring />}
      </header>
      {current && <span className="pw-badge">Current track</span>}
      {topMatch && <span className="pw-badge">Top match</span>}
      {progress?.percent === 100 && <span className="pw-badge">Track complete</span>}
      <h3>{track.name}</h3>
      <p>{track.description}</p>
      {reason && <details><summary>Why this fits you</summary><p>{reason}</p></details>}
      <div className="track-tile-actions">
        {current ? <Link className="pw-button pw-button--primary" to={`/tracks/${track.id}`}>Continue <span aria-hidden="true">→</span></Link> : (
          <>
            <button type="button" className="pw-button pw-button--primary" disabled={choosing !== null} onClick={(event) => choose({ track, trigger: event.currentTarget })}>
              Start this track
            </button>
            <Link className="pw-button" to={`/tracks/${track.id}`}>Preview</Link>
          </>
        )}
      </div>
    </article>
  );
}

export default function RecommendedTracks() {
  const myTracks = useMyTracks();
  const reduced = useMotionPreference();
  const catalog = useRef(null);
  const flipState = useRef(null);
  const [result, setResult] = useState(null);
  const progress = Object.fromEntries(myTracks.tracks.map((row) => [row.track.id, row.progress]));
  const [error, setError] = useState('');
  const [requested, setRequested] = useState(null);
  const [retry, setRetry] = useState(0);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [recommendation, list] = await Promise.all([api.get('/tracks/recommended'), api.get('/tracks')]);
        if (!active) return;
        setResult({ ...recommendation, tracks: list.tracks });

      } catch (failure) {
        if (active) setError(failure.message);
      }
    }
    load();
    return () => { active = false; };
  }, [retry]);

  useGSAP(() => {
    if (!flipState.current || reduced) return;
    Flip.from(flipState.current, { duration: .3, stagger: .035, ease: 'power2.out', scale: true });
    flipState.current = null;
  }, { scope: catalog, dependencies: [query, filter, reduced], revertOnUpdate: true });

  function captureFlip() {
    if (!reduced && catalog.current) flipState.current = Flip.getState(catalog.current.querySelectorAll('[data-track-tile]'));
  }

  if (!result) return error ? (
    <EmptyState title="Couldn’t load tracks" action={<button className="pw-button" type="button" onClick={() => { setError(''); setRetry((n) => n + 1); }}>Try again</button>}>{error}</EmptyState>
  ) : <PathWiseLoading>Loading your tracks…</PathWiseLoading>;

  const { recommendations, tracks } = result;
  const current = myTracks.loading || myTracks.error ? result.current : myTracks.current;
  const filtered = tracks.filter((track) => {
    const match = `${track.name} ${track.description}`.toLowerCase().includes(query.trim().toLowerCase());
    const status = progress[track.id];
    return match && (filter === 'all' || (filter === 'started' && (track.id === current || status?.completedCount > 0)) ||
      (filter === 'completed' && status?.totalCount > 0 && status.completedCount === status.totalCount));
  });
  const activeTrack = tracks.find((track) => track.id === current);
  const card = (track, reason, topMatch) => <TrackCard key={track.id} track={track} reason={reason} topMatch={topMatch} current={current === track.id}
    choosing={requested?.track.id ?? null} choose={setRequested} progress={progress[track.id]} />;

  return (
    <div className="track-hub">
      <header className="track-hub-hero">
        <RouteArtwork />
        <div><h1>Choose where to go next.</h1><p>Compare career paths, then open a roadmap to see what you’ll learn.</p></div>
        <Link to="/onboarding?redo=1" className="pw-button">Retake questions</Link>
      </header>
      {error && <p className="track-hub-error" role="alert">{error}</p>}
      <section className="track-hub-current">
        {activeTrack ? <div><p>Current track</p><h2>{activeTrack.name}</h2></div> : <h2>Choose a track to begin</h2>}
        <div className="track-tile-actions">
          {activeTrack && <Link className="pw-button pw-button--primary" to={`/tracks/${current}`}>Open roadmap →</Link>}
          <TrackSwitcher model={myTracks} requested={requested} onRequestHandled={() => setRequested(null)} />
        </div>
      </section>
      <TrackMap tracks={tracks} current={current} progress={progress} />
      <section className="track-hub-section" aria-labelledby="recommended-title">
        <h2 id="recommended-title">Recommended for you</h2>
        {recommendations.length ? <div className="track-hub-grid">{recommendations.map(({ track, reason, topMatch }) => card(track, reason, topMatch))}</div> : (
          <EmptyState title="Find your matches" action={<Link to="/onboarding" className="pw-button">Answer the questions</Link>}>Tell us what interests you and we’ll suggest tracks to explore.</EmptyState>
        )}
      </section>
      <section className="track-hub-section" aria-labelledby="catalog-title">
        <h2 id="catalog-title">Browse all tracks</h2>
        <div className="track-filters">
          <label><LearningIcon type="SEARCH" size={19} /><input aria-label="Search career tracks" type="search" placeholder="Search tracks"
            value={query} onChange={(event) => { captureFlip(); setQuery(event.target.value); }} /></label>
          <div className="track-filter-chips" aria-label="Filter by progress" role="group">
            {Object.entries({ all: 'All', started: 'In progress', completed: 'Completed' }).map(([key, label]) => (
              <button className="pw-button" key={key} type="button" aria-pressed={filter === key} onClick={() => { captureFlip(); setFilter(key); }}>{label}</button>
            ))}
          </div>
        </div>
        <div className="track-hub-grid" ref={catalog}>{filtered.map((track) => card(track))}</div>
        {!filtered.length && <EmptyState title="No tracks match" action={<button type="button" className="pw-button" onClick={() => { setQuery(''); setFilter('all'); }}>Clear filters</button>}>Try another search or show all tracks.</EmptyState>}
      </section>
    </div>
  );
}
