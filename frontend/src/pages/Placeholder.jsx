// Temporary page used for every screen that is not built yet.
// Replace the route in App.jsx with the real page when it is ready.
export default function Placeholder({ title, owner }) {
  return (
    <div>
      <h1 className="text-2xl font-bold">{title}</h1>
      <p className="mt-2 text-slate-600">
        This screen has not been built yet{owner ? ` (${owner})` : ''}.
      </p>
    </div>
  );
}