import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../lib/api';

export default function Onboarding() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [index, setIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState('');
  const [fallback, setFallback] = useState(null);
  const [retry, setRetry] = useState(0);
  const [followUpMode, setFollowUpMode] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        if (searchParams.get('redo') !== '1') {
          const existing = await api.get('/tracks/recommended');
          if (existing.recommendations.length > 0) {
            navigate('/tracks', { replace: true });
            return;
          }
        }
        const data = await api.get('/onboarding/questions');
        if (active) setQuestions(data.questions);
      } catch (failure) {
        if (active) setError(failure.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, [retry, navigate, searchParams]);

  async function analyze() {
    setAnalyzing(true);
    setError('');
    try {
      const result = await api.post('/onboarding/analyze', {});
      if (result.status === 'needs_followup') {
        setQuestions(result.questions);
        setAnswers({});
        setIndex(0);
        setFollowUpMode(true);
      } else if (result.status === 'complete') {
        navigate('/tracks', { replace: true });
      } else {
        setFallback(result);
      }
    } catch (failure) {
      setError(failure.message);
    } finally {
      setAnalyzing(false);
    }
  }

  async function saveAndAnalyze() {
    setAnalyzing(true);
    setError('');
    try {
      const answerList = Object.entries(answers).map(([questionId, text]) => ({
        questionId: Number(questionId),
        text,
      }));
      await api.post('/onboarding/answers', followUpMode ? { answers: answerList } : {
        answers: answerList.filter((answer) => answer.questionId <= 6),
        year: questions.find((question) => question.field === 'year')
          ? Number(answers[10]) : undefined,
        weeklyHours: questions.find((question) => question.field === 'weeklyHours')
          ? Number(answers[11]) : undefined,
        hasLaptop: questions.find((question) => question.field === 'hasLaptop')
          ? answers[12] === 'true' : undefined,
      });
      await analyze();
    } catch (failure) {
      setError(failure.message);
      setAnalyzing(false);
    }
  }

  async function chooseFallback(trackId) {
    setAnalyzing(true);
    setError('');
    try {
      await api.post(`/tracks/${trackId}/select`, {});
      navigate(`/tracks/${trackId}`);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setAnalyzing(false);
    }
  }

  if (loading) return <p role="status" className="py-12 text-center">Loading questions…</p>;
  if (analyzing) return <p role="status" className="py-12 text-center text-xl font-semibold">Finding the tracks that fit you...</p>;
  if (error) return (
    <div className="space-y-4 rounded-xl border border-red-200 p-6">
      <p role="alert" className="text-red-700">{error}</p>
      <button type="button" onClick={() => setRetry((value) => value + 1)} className="rounded-lg border px-4 py-2">Retry</button>
    </div>
  );
  if (fallback) return (
    <section>
      <h1 className="text-3xl font-bold">Choose a track</h1>
      <p className="mt-2 text-slate-600">{fallback.message}</p>
      <div className="mt-6 grid gap-4">
        {fallback.tracks.map((track) => (
          <article key={track.id} className="rounded-xl border p-5">
            <h2 className="font-bold">{track.name}</h2>
            <p className="mt-2 text-sm text-slate-600">{track.description}</p>
            <button type="button" disabled={analyzing} onClick={() => chooseFallback(track.id)} className="mt-4 rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white disabled:opacity-60">
              Choose this track
            </button>
          </article>
        ))}
      </div>
    </section>
  );
  if (questions.length === 0) return <p>No questions are available.</p>;

  const question = questions[index];
  const answer = answers[question.id];
  const answered = question.kind === 'select' ? answer !== undefined : typeof answer === 'string' && answer.trim().length > 0;

  function setAnswer(value) {
    setAnswers((current) => ({ ...current, [question.id]: value }));
  }

  async function next() {
    if (index < questions.length - 1) {
      setIndex((value) => value + 1);
    } else {
      await saveAndAnalyze();
    }
  }

  return (
    <section className="mx-auto max-w-2xl">
      <p className="text-sm text-slate-500">Question {index + 1} of {questions.length}</p>
      <div className="mt-2 h-2 rounded bg-slate-200">
        <div className="h-2 rounded bg-indigo-600" style={{ width: `${((index + 1) / questions.length) * 100}%` }} />
      </div>
      <h1 className="mt-8 text-2xl font-bold">{question.prompt}</h1>
      {question.kind === 'open' ? (
        <>
          <textarea
            aria-label={question.prompt}
            value={answer || ''}
            maxLength={1500}
            onChange={(event) => setAnswer(event.target.value)}
            className="mt-6 min-h-40 w-full rounded-xl border border-slate-300 p-4"
          />
          <p className="mt-1 text-right text-xs text-slate-500">{(answer || '').length}/1500</p>
        </>
      ) : question.field === 'hasLaptop' ? (
        <div className="mt-6 flex gap-3">
          {[true, false].map((value) => (
            <button key={String(value)} type="button" onClick={() => setAnswer(String(value))} className={`rounded-lg border px-5 py-3 ${answer === String(value) ? 'border-indigo-600 bg-indigo-50' : ''}`}>
              {value ? 'Yes' : 'No'}
            </button>
          ))}
        </div>
      ) : (
        <select value={answer || ''} onChange={(event) => setAnswer(event.target.value)} className="mt-6 min-h-12 w-full rounded-lg border border-slate-300 px-3">
          <option value="" disabled>Choose one</option>
          {question.options.map((value) => <option key={value} value={value}>{value}</option>)}
        </select>
      )}
      <div className="mt-8 flex justify-between">
        <button type="button" disabled={index === 0} onClick={() => setIndex((value) => value - 1)} className="rounded-lg border px-4 py-3 disabled:opacity-40">Back</button>
        <button type="button" disabled={!answered} onClick={next} className="rounded-lg bg-indigo-600 px-5 py-3 font-semibold text-white disabled:opacity-40">
          {index === questions.length - 1 ? 'Continue' : 'Next'}
        </button>
      </div>
    </section>
  );
}
