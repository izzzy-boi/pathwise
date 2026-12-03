export default function PathWiseLoading({ children }) {
  return (
    <div role="status" className="grid min-h-56 place-content-center justify-items-center gap-5 text-(--ink)">
      <div aria-hidden="true" className="relative h-14 w-48">
        <div className="absolute inset-x-2 top-7 flex justify-between border-t border-(--control-line)">
          {[0, 1, 2, 3].map((stop) => <span key={stop} className="-mt-1 size-2 rounded-full bg-(--accent)" />)}
        </div>
        <svg className="absolute top-1 size-12 rounded-full bg-(--panel) p-2 text-(--accent-text) motion-safe:animate-[pathwise-travel_2.6s_ease-in-out_infinite_alternate]" viewBox="0 0 42 24" fill="none" stroke="currentColor" strokeWidth="3">
          <path d="M4 19 14 5 24 17 38 4" />
          <circle cx="4" cy="19" r="2" /><circle cx="14" cy="5" r="2" /><circle cx="38" cy="4" r="2" />
        </svg>
      </div>
      <p>{children}</p>
    </div>
  );
}
