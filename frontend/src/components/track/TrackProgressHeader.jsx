import { Skeleton } from '../Feedback';
import LearningIcon from '../LearningIcon';
import ProgressMeter from '../ProgressMeter';
import NextStepButton from './NextStepButton';

export default function TrackProgressHeader({ track, progress, nextStep, onContinue, loading, streak }) {
  if (loading) return <div className="roadmap-toolbar"><Skeleton label="Loading track progress…" /></div>;
  if (!progress.totalCount || !progress.totalWeight) return (
    <section className="roadmap-toolbar" aria-label={`${track.name} progress`}>
      <p>No steps yet</p>
    </section>
  );
  const percent = Math.max(0, Math.min(100, Number(progress.percent) || 0));
  const finished = progress.completedCount === progress.totalCount;
  return (
    <section className="roadmap-toolbar" aria-label={`${track.name} progress`}>
      <div className="roadmap-progress">
        <div><strong>{percent}% complete</strong><span>{progress.completedCount} of {progress.totalCount} steps</span></div>
        <ProgressMeter value={percent} label="Track progress" />
        <span className="sr-only" role="status">Progress {percent} percent</span>
      </div>
      <div className="roadmap-rewards">
        <span><LearningIcon type="STAR" size={17} /> {progress.completedWeight} / {progress.totalWeight} XP</span>
        {streak > 0 && <span><LearningIcon type="FLAME" size={17} /> {streak} {streak === 1 ? 'day' : 'days'}</span>}
        {finished && <span className="pw-badge">Track complete</span>}
      </div>
      <NextStepButton nextStep={nextStep} completedCount={progress.completedCount} finished={finished} onContinue={onContinue} />
    </section>
  );
}
