export function EmptyState({ title, children, action }) {
  return <section className="pw-empty"><h2>{title}</h2>{children && <p>{children}</p>}{action}</section>;
}
export function Toast({ children }) {
  return <div className="pw-toast-region" role="status">{children && <p className="pw-toast">{children}</p>}</div>;
}
export function Skeleton({ label = 'Loading…' }) {
  return <div className="pw-skeleton" role="status"><span />{label}</div>;
}
