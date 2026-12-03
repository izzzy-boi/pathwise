import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import PathWiseLoading from '../components/PathWiseLoading';
import { RouteArtwork } from '../components/PathWiseBrand';
import { getTrackStyle } from '../careerTracks';

export default function RecommendedTracks() {
  const navigate = useNavigate();
  const [recommendations, setRecommendations] = useState([]);
  const [allTracks, setAllTracks] = useState([]);
  const [current, setCurrent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [choosing, setChoosing] = useState(null);

  useEffect(() => {
    let active = true;
    Promise.all([api.get('/tracks/recommended'), api.get('/tracks')])
      .then(([recommended, all]) => {
        if (!active) return;
        if (recommended.recommendations.length === 0) {
          navigate('/onboarding', { replace: true });
          return;
        }
        setRecommendations(recommended.recommendations);
        setCurrent(recommended.current);
        setAllTracks(all.tracks);
      })
      .catch((failure) => { if (active) setError(failure.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [navigate]);

  async function choose(trackId) {
    setChoosing(trackId);
    setError('');
    try {
      await api.post(`/tracks/${trackId}/select`, {});
      navigate(`/tracks/${trackId}`);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setChoosing(null);
    }
  }

  if (loading) return <div className="pathwise-journey"><PathWiseLoading>Loading your tracks…</PathWiseLoading></div>;
  if (error) return (
    <div>
      <p role="alert" className="text-(--danger)">{error}</p>
      <button type="button" onClick={() => window.location.reload()} className="mt-4 min-h-12 rounded-lg border border-(--control-line) px-4">Retry</button>
    </div>
  );

  return (
    <section className="pathwise-journey p-5 sm:p-10">
      <RouteArtwork className="panel-route" />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">Your recommended tracks</h1>
        <Link to="/onboarding?redo=1" className="text-sm font-semibold text-(--accent-text) underline">Retake the questions</Link>
      </div>
      <p className="mt-2 text-(--muted)">Explore your matches or <a href="#all-tracks" className="text-(--accent-text) underline">see all tracks</a>.</p>
      <div className="mt-7 grid gap-4 md:grid-cols-2">
        {recommendations.map(({ track, reason }) => (
          <article key={track.id} className="pathwise-glass track-result p-5" style={{ '--track-color': getTrackStyle(track.name)?.color }}>
            {current === track.id && <p className="mb-2 text-xs font-bold text-(--accent-text)">Current track</p>}
            <h2 className="text-xl font-bold">{track.name}</h2>
            <p className="mt-2 text-sm text-(--muted)">{track.description}</p>
            <h3 className="mt-4 text-sm font-semibold text-(--accent-text)">Why this fits you</h3>
            <p className="mt-1">{reason}</p>
            <button type="button" disabled={choosing !== null} onClick={() => choose(track.id)} className="mt-5 min-h-12 rounded-lg bg-(--accent) px-4 font-semibold text-(--action-ink) disabled:opacity-60">
              {choosing === track.id ? 'Choosing…' : 'Choose this track'}
            </button>
          </article>
        ))}
      </div>
      <h2 id="all-tracks" className="mt-10 text-2xl font-bold">See all tracks</h2>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {allTracks.map((track) => (
          <article key={track.id} className="pathwise-glass track-result p-5" style={{ '--track-color': getTrackStyle(track.name)?.color }}>
            {current === track.id && <p className="mb-2 text-xs font-bold text-(--accent-text)">Current track</p>}
            <h3 className="font-bold">{track.name}</h3>
            <p className="mt-2 text-sm text-(--muted)">{track.description}</p>
            <button type="button" disabled={choosing !== null} onClick={() => choose(track.id)} className="mt-4 min-h-12 rounded-lg border border-(--control-line) px-4 disabled:opacity-60">
              Choose this track
            </button>
          </article>
        ))}
      </div>
    </section>
  );
}
