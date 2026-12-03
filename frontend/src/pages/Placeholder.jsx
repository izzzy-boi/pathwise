// Temporary page used for every screen that is not built yet.
// Replace the route in App.jsx with the real page when it is ready.
export default function Placeholder({ title, owner }) {
  return (
    <div className="pathwise-glass max-w-2xl p-6 sm:p-9">
      <h1 className="text-2xl font-bold">{title}</h1>
      <p className="mt-2 text-(--muted)">
        This screen has not been built yet{owner ? ` (${owner})` : ''}.
      </p>
    </div>
  );
}
