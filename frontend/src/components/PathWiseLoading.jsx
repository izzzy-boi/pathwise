import { PathWiseMark } from './PathWiseBrand';

export default function PathWiseLoading({ children }) {
  return (
    <div className="pw-loading" role="status">
      <div className="pw-loading-track" aria-hidden="true">
        <svg viewBox="0 0 180 62" width="180" height="62">
          <path className="pw-loading-rail" d="M9 48h32l30-31 36 31 31-31h34" />
          <path className="pw-loading-draw" pathLength="1" d="M9 48h32l30-31 36 31 31-31h34" />
          <circle cx="41" cy="48" r="4" /><circle cx="71" cy="17" r="4" />
          <circle cx="107" cy="48" r="4" /><circle cx="138" cy="17" r="4" />
        </svg>
        <span className="pw-loading-brand"><PathWiseMark /></span>
      </div>
      <p>{children}</p>
    </div>
  );
}
