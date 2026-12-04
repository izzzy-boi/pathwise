import { useEffect, useRef } from 'react';
import { useMotionPreference } from '../hooks/useMotionPreference';
import LearningIcon from './LearningIcon';
import { PathWiseMark } from './PathWiseBrand';

export default function Celebration({ reward, trackName, onClose }) {
  const reduced = useMotionPreference();
  const modal = useRef(null);
  const finished = reward?.finished;
  useEffect(() => {
    const dialog = modal.current;
    if (finished && dialog && !dialog.open) dialog.showModal();
  }, [finished]);
  if (!reward) return null;
  if (finished) return (
    <dialog ref={modal} className="pw-finish" aria-labelledby="finish-title"
      onCancel={(event) => { event.preventDefault(); modal.current.close(); onClose(); }}>
      <PathWiseMark />
      <LearningIcon type="PROJECT" size={68} />
      <h2 id="finish-title">Track complete</h2>
      <p>You finished {trackName}.</p>
      <p className="pw-badge">+{reward.xp} XP</p>
      <button type="button" className="pw-button pw-button--primary" onClick={() => { modal.current.close(); onClose(); }}>Back to roadmap</button>
    </dialog>
  );
  if (reduced) return null;
  return (
    <div className="pw-celebration" aria-hidden="true">
      <strong>+{reward.xp} XP</strong>
      {Array.from({ length: reward.xp >= 5 ? 20 : 10 }, (_, index) => (
        <i key={index} style={{ '--piece-x': `${(index % 5 - 2) * 36}px`,
          '--piece-y': `${70 + index * 7}px`, '--piece-angle': `${index * 37}deg`,
          background: ['#c8f135', '#ffb020', '#9b8cff', '#35d0c0'][index % 4] }} />
      ))}
    </div>
  );
}
