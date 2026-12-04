import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { RouteArtwork } from '../components/PathWiseBrand';
import PathWiseLoading from '../components/PathWiseLoading';
import StepSubmissionDialog from '../components/StepSubmissionDialog';
import LearningPath from '../components/LearningPath';
import LearningIcon from '../components/LearningIcon';
import ProgressMeter from '../components/ProgressMeter';
import TrackProgressHeader from '../components/track/TrackProgressHeader';
import TrackSwitcher from '../components/track/TrackSwitcher';
import PersonalPlan from '../components/track/PersonalPlan';
import useMyTracks from '../hooks/useMyTracks';
import useTrackSteps from '../hooks/useTrackSteps';
import Celebration from '../components/Celebration';
import { EmptyState, Toast } from '../components/Feedback';
import { getTrackStyle } from '../careerTracks';
import { useMotionPreference } from '../hooks/useMotionPreference';
import { studyActivity, widerRoadmaps } from '../lib/roadmap';
import './track-roadmap.css';

function Roadmap({ id }) {
  const reduced = useMotionPreference();
  const { result, error, retry, submit } = useTrackSteps(id);
  const myTracks = useMyTracks();
  const location = useLocation();
  const [selection, setSelection] = useState(null);
  const [reward, setReward] = useState(null);
  const [notice, setNotice] = useState('');
  const [plan, setPlan] = useState([]);

  useEffect(() => {
    if (!reward || reward.finished) return;
    const timer = window.setTimeout(() => setReward(null), 1300);
    return () => window.clearTimeout(timer);
  }, [reward]);

  async function save(proof) {
    const { step } = selection;
    const data = await submit(step.id, proof);
    const xp = step.weight || 0;
    setReward({ id: step.id, xp, finished: data.trackCompleted });
    setNotice(`Step complete. +${xp} XP`);
  }

  function closeStep() {
    setSelection(null);
  }

  if (error) return (
    <EmptyState title={error.status === 404 ? 'Track not found' : 'Couldn’t load this roadmap'}
      action={<button type="button" className="pw-button" onClick={retry}>Try again</button>}>
      <Link className="roadmap-back" to="/tracks">← All tracks</Link>
    </EmptyState>
  );
  if (!result) return (
    <div className="roadmap-page">
      <TrackProgressHeader loading />
      <PathWiseLoading>Loading your roadmap…</PathWiseLoading>
    </div>
  );

  const { track, steps, progress } = result;
  const style = getTrackStyle(track.name);
  const next = steps.find((step) => step.isNext);
  const wider = widerRoadmaps[style.id];
  const streak = studyActivity(steps);

  function continueToStep() {
    const node = document.getElementById(`roadmap-step-${(next ?? steps[0])?.id}`);
    node?.focus({ preventScroll: true });
    node?.scrollIntoView({ block: 'center', behavior: reduced ? 'instant' : 'smooth' });
  }

  return (
    <div className="roadmap-page" style={{ '--roadmap-color': style.color }}>
      <Link className="roadmap-back" to="/tracks"><span aria-hidden="true">←</span> Explore tracks</Link>
      <header className="roadmap-hero">
        <RouteArtwork className="roadmap-art" />
        <div>
          <p className="pw-badge"><LearningIcon type="MAP" size={15} /> Learning roadmap</p>
          <h1>{track.name}</h1>
          <p>{track.description}</p>
        </div>
        <div className="roadmap-hero-actions">
          <ProgressMeter value={progress.percent} label="Weighted track progress" ring />
          <TrackSwitcher model={myTracks} />
        </div>
      </header>

      <TrackProgressHeader track={track} progress={progress} nextStep={next}
        onContinue={continueToStep} streak={streak} />

      <PersonalPlan trackId={id} hasSteps={steps.length > 0} steps={plan} onPlan={setPlan} />

      <div className="roadmap-grid">
        <section aria-label="Learning path" className="roadmap-board">
          {steps.length ? <LearningPath steps={steps} open={setSelection} reduced={reduced} reward={reward} /> : (
            <EmptyState title="No learning steps yet" action={<Link className="pw-button" to="/tracks">Explore tracks</Link>}>
              When resources are added, they’ll appear here.
            </EmptyState>
          )}
        </section>
        <aside className="roadmap-aside">
          <section className="roadmap-guide">
            <LearningIcon type="TASK" size={27} />
            <h2>Make it count</h2>
            <p>Open a step, work through the resource, then submit proof to record your progress.</p>
            <dl><div><dt>Video or article</dt><dd>1 XP</dd></div><div><dt>Task</dt><dd>2 XP</dd></div><div><dt>Project</dt><dd>5 XP</dd></div></dl>
          </section>
          <details className="roadmap-guide">
            <summary>Big picture</summary>
            <p>{wider?.[1] || 'See how your learning path fits into the wider world of software development.'}</p>
            <a href={`https://roadmap.sh/${wider?.[0] || 'roadmaps'}`} target="_blank" rel="noopener noreferrer">Explore on roadmap.sh <span aria-hidden="true">↗</span></a>
          </details>
        </aside>
      </div>
      <Toast>{notice || location.state?.trackNotice}</Toast>
      {selection && <StepSubmissionDialog key={selection.step.id} {...selection}
        step={steps.find((step) => step.id === selection.step.id) ?? selection.step}
        trackId={id} studyAction={plan.find(({ resourceId }) => resourceId === selection.step.id)?.action}
        onSave={save} onClose={closeStep} />}
      {!selection && <Celebration reward={reward} trackName={track.name} onClose={() => setReward(null)} />}
    </div>
  );
}

export default function TrackRoadmap() {
  const { id } = useParams();
  const trackId = Number(id);
  if (!/^\d+$/.test(id) || !Number.isSafeInteger(trackId) || trackId < 1) {
    return <EmptyState title="Track not found" action={<Link className="pw-button" to="/tracks">Explore tracks</Link>} />;
  }
  return <Roadmap key={trackId} id={trackId} />;
}
