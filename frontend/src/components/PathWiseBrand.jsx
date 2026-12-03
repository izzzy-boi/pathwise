import { Link } from 'react-router-dom';

export function PathWiseMark() {
  return (
    <svg aria-hidden="true" width="36" height="24" viewBox="0 0 42 24" fill="none" className="pathwise-mark">
      <path d="M4 19 14 5 24 17 38 4" stroke="currentColor" strokeWidth="3" />
      <circle cx="4" cy="19" r="3.5" fill="currentColor" />
      <circle cx="14" cy="5" r="3.5" fill="currentColor" />
      <circle cx="38" cy="4" r="3.5" fill="currentColor" />
    </svg>
  );
}

export function PathWiseBrand({ linked = true }) {
  if (!linked) return <span className="pathwise-brand"><PathWiseMark />PathWise</span>;
  return <Link to="/" className="pathwise-brand"><PathWiseMark />PathWise</Link>;
}

export function RouteArtwork({ className = '' }) {
  return (
    <svg aria-hidden="true" focusable="false" className={`route-artwork ${className}`} viewBox="0 0 540 320" fill="none">
      <g stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M0 260h152q26 0 44-24l52-70q17-23 43-23h249" />
        <path d="M81 260h80q27 0 45-24l20-27q18-24 45-24h83q25 0 42-23l84-112q15-20 40-20h20" />
        <path d="M160 260h75q32 0 53-26l12-15q18-22 47-22h193" />
        <path d="M269 143h52q29 0 47-24l38-51q18-24 47-24h87" />
      </g>
      <g className="route-artwork-stations" stroke="currentColor" strokeWidth="1.5">
        <circle cx="152" cy="260" r="5" /><circle cx="310" cy="143" r="5" />
        <circle cx="361" cy="185" r="5" /><circle cx="453" cy="44" r="5" />
        <circle cx="476" cy="197" r="5" />
      </g>
    </svg>
  );
}
