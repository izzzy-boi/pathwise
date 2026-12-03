import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../lib/api';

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

  if (loading) return <p role="status">Loading your tracks…</p>;
  if (error) return (
    <div>
      <p role="alert" className="text-red-700">{error}</p>
      <button type="button" onClick={() => window.location.reload()} className="mt-4 rounded-lg border px-4 py-2">Retry</button>
    </div>
  );

  return (
    <section>
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Your recommended tracks</h1>
        <Link to="/onboarding?redo=1" className="text-sm font-semibold text-indigo-600 underline">Retake the questions</Link>
      </div>
      <p className="mt-2 text-slate-600">These suggestions are a guess and can be ignored.</p>
      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {recommendations.map(({ track, reason }) => (
          <article key={track.id} className="rounded-xl border p-5">
            {current === track.id && <p className="mb-2 text-xs font-bold text-green-700">Current track</p>}
            <h2 className="text-xl font-bold">{track.name}</h2>
            <p className="mt-2 text-sm text-slate-600">{track.description}</p>
            <p className="mt-4">{reason}</p>
            <button type="button" disabled={choosing !== null} onClick={() => choose(track.id)} className="mt-5 rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white disabled:opacity-60">
              {choosing === track.id ? 'Choosing…' : 'Choose this track'}
            </button>
          </article>
        ))}
      </div>
      <h2 className="mt-10 text-2xl font-bold">See all tracks</h2>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {allTracks.map((track) => (
          <article key={track.id} className="rounded-xl border p-5">
            {current === track.id && <p className="mb-2 text-xs font-bold text-green-700">Current track</p>}
            <h3 className="font-bold">{track.name}</h3>
            <p className="mt-2 text-sm text-slate-600">{track.description}</p>
            <button type="button" disabled={choosing !== null} onClick={() => choose(track.id)} className="mt-4 rounded-lg border px-4 py-2 disabled:opacity-60">
              Choose this track
            </button>
          </article>
        ))}
      </div>
    </section>
  );
}
