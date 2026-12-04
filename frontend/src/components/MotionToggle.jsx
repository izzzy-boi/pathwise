import { setReduceMotion, useMotionSetting } from '../hooks/useMotionPreference';

export default function MotionToggle() {
  const reduced = useMotionSetting();
  return (
    <label className="pw-motion-setting">
      <input type="checkbox" checked={reduced} onChange={(event) => setReduceMotion(event.target.checked)} />
      <span>Reduce motion</span>
    </label>
  );
}
