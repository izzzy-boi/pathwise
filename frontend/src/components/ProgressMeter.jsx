export default function ProgressMeter({ value, label, ring = false }) {
  const percent = Math.max(0, Math.min(100, Number(value) || 0));
  return (
    <div className={ring ? 'pw-ring' : 'pw-progress'} role="progressbar" aria-label={label}
      aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
      {ring ? (
        <>
          <svg aria-hidden="true" viewBox="0 0 44 44">
            <circle cx="22" cy="22" r="18" />
            <circle className="pw-ring-fill" cx="22" cy="22" r="18" pathLength="100"
              strokeDasharray="100" strokeDashoffset={100 - percent} />
          </svg>
          <span aria-hidden="true">{percent}%</span>
        </>
      ) : <span style={{ '--progress-scale': percent / 100 }} />}
    </div>
  );
}
