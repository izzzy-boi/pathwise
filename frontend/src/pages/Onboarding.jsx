import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { useMotionPreference } from '../hooks/useMotionPreference';
import { motionSpring } from '../motion/tokens';
import ProgressMeter from '../components/ProgressMeter';
import { api } from '../lib/api';
import { PathWiseMark, RouteArtwork } from '../components/PathWiseBrand';
import PathWiseLoading from '../components/PathWiseLoading';

const guidedAnswers = {
  4: ['I enjoy designing interfaces people see and use.', 'I enjoy building the logic and systems behind an app.', 'I enjoy finding bugs and checking how things work.', 'I enjoy setting up servers and automating deployments.'],
  5: ['I broke the problem into smaller steps and tested each one.', 'I looked up examples and tried different approaches.', 'I asked someone for help and worked through it with them.'],
  6: ['I want to work on a software team and build useful products.', 'I want to build my own product or business.', 'I want to continue studying and specialize in technology.'],
};

export default function Onboarding() {
  const navigate = useNavigate();
  const reducedMotion = useMotionPreference();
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
  const [writeOwn, setWriteOwn] = useState({});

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
      const answerList = Object.entries(answers).filter(([, text]) => text !== undefined).map(([questionId, text]) => ({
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

  if (loading) return <div className="pathwise-journey p-8"><PathWiseLoading>Loading questions…</PathWiseLoading></div>;
  if (analyzing) return <div className="pathwise-journey p-8"><PathWiseLoading>Finding tracks that fit you…</PathWiseLoading></div>;
  if (error) return (
    <div className="pathwise-glass space-y-4 rounded-xl border border-(--line) p-6">
      <p role="alert" className="text-(--danger)">{error}</p>
      <button type="button" onClick={() => setRetry((value) => value + 1)} className="rounded-lg border px-4 py-2">Retry</button>
    </div>
  );
  if (fallback) return (
    <section className="pathwise-journey p-5 sm:p-10">
      <h1 className="text-3xl font-bold">Choose a track</h1>
      <p className="mt-2 text-(--muted)">{fallback.message}</p>
      <div className="mt-6 grid gap-4">
        {fallback.tracks.map((track) => (
          <article key={track.id} className="pathwise-glass p-5">
            <h2 className="font-bold">{track.name}</h2>
            <p className="mt-2 text-sm text-(--muted)">{track.description}</p>
            <button type="button" disabled={analyzing} onClick={() => chooseFallback(track.id)} className="mt-4 rounded-lg bg-(--accent) px-4 py-2 font-semibold text-(--action-ink) disabled:opacity-60">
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
  const suggestions = guidedAnswers[question.id];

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

  const options = question.kind === 'select' ? question.options : suggestions;
  const showWriting = question.kind === 'open' && (!suggestions || writeOwn[question.id]);
  const maxLength = question.maxLength ?? 1500;

  return (
    <section className="pathwise-journey px-4 py-8 sm:px-8 sm:py-14">
      <RouteArtwork className="panel-route" />
      <div className="mx-auto max-w-2xl">
        <div className="journey-top">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-(--accent-text)" aria-live="polite">
            {followUpMode ? 'Follow-up' : 'Question'} {index + 1} of {questions.length}
          </p>
          <motion.span key={answered ? 'answered' : 'waiting'} className="journey-companion" aria-hidden="true"
            initial={reducedMotion ? false : { scale: .8 }} animate={{ scale: 1 }}
            transition={reducedMotion ? { duration: 0 } : motionSpring}>
            <PathWiseMark />
          </motion.span>
        </div>
        <ProgressMeter value={Math.round(index / questions.length * 100)} label="Questionnaire progress" />
        <div aria-hidden="true" className="my-6 flex items-center">
          {questions.map((step, position) => (
            <div key={step.id} className={position ? 'flex flex-1 items-center' : 'flex items-center'}>
              {position > 0 && <span className={`h-px flex-1 ${position <= index ? 'bg-(--accent)' : 'bg-(--control-line)'}`} />}
              <span className={`size-3 rounded-full border ${position === index ? 'border-(--accent-text) bg-(--accent) shadow-[0_0_15px_#c8f13688]' : position < index ? 'border-(--accent-text)' : 'border-(--control-line)'}`} />
            </div>
          ))}
        </div>

        <motion.div
          key={question.id}
          className="pathwise-glass p-5 sm:p-9"
          initial={reducedMotion ? false : { opacity: 0.65, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={reducedMotion ? { duration: 0 } : motionSpring}
        >
          <h1 id="journey-prompt" className="text-2xl font-bold leading-tight tracking-tight sm:text-4xl">{question.prompt}</h1>

          {options && !showWriting && (
            <fieldset aria-labelledby="journey-prompt" className={`mt-6 grid gap-3 ${question.kind === 'select' ? 'grid-cols-2' : ''}`}>
              {options.map((value) => {
                const label = question.field === 'year' ? `Year ${value}`
                  : question.field === 'weeklyHours' ? `${value} hours`
                  : question.field === 'hasLaptop' ? (value ? 'Yes' : 'No') : value;
                return (
                  <label key={String(value)} className="pathwise-option flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl border p-3 sm:p-4">
                    <input type="radio" name="journey-answer" checked={answer === String(value)} onChange={() => setAnswer(String(value))} className="size-4 shrink-0 accent-(--accent-text)" />
                    <span>{label}</span>
                  </label>
                );
              })}
            </fieldset>
          )}

          {showWriting && (
            <div className="mt-6">
              <label htmlFor="journey-answer" className="block text-sm font-semibold">Your answer</label>
              <textarea
                id="journey-answer"
                value={answer ?? ''}
                maxLength={maxLength}
                onChange={(event) => setAnswer(event.target.value)}
                className="mt-2 min-h-36 w-full rounded-2xl border border-(--control-line) bg-(--canvas)/70 p-4 text-base focus-visible:outline-2 focus-visible:outline-(--accent-text)"
              />
              <p className="text-right text-xs text-(--muted)">{(answer ?? '').length} / {maxLength}</p>
            </div>
          )}

          {suggestions && (
            <button type="button" onClick={() => {
              if (showWriting && !suggestions.includes(answer)) setAnswer(undefined);
              setWriteOwn((current) => ({ ...current, [question.id]: !showWriting }));
            }} className="mt-3 min-h-11 text-sm font-semibold text-(--accent-text) underline underline-offset-4">
              {showWriting ? 'See answer options' : 'Write my own answer'}
            </button>
          )}

          <div className="mt-7 flex justify-between gap-3">
            <button type="button" disabled={index === 0} onClick={() => setIndex((value) => value - 1)} className="min-h-12 rounded-xl border border-(--control-line) px-5 disabled:opacity-40">Back</button>
            <button type="button" disabled={!answered} onClick={next} className="min-h-12 rounded-xl bg-(--accent) px-5 font-bold text-(--action-ink) shadow-[0_4px_24px_#c8f13525] hover:bg-(--accent-hover) disabled:opacity-40">
              {index === questions.length - 1 ? 'Find my tracks' : 'Continue'}
            </button>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
