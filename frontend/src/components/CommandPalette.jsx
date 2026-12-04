import { useState } from 'react';
import { Link } from 'react-router-dom';
import LearningIcon from './LearningIcon';
import MotionToggle from './MotionToggle';

export default function CommandPalette({ dialog, user }) {
  const [query, setQuery] = useState('');
  const routes = user
    ? [['Home', '/'], ['Career tracks', '/tracks'], ['Profile', '/profile'], ['Onboarding', '/onboarding?redo=1']]
    : [['Home', '/'], ['Log in', '/login'], ['Create account', '/register']];
  if (user?.role === 'ADMIN') routes.push(['Resource manager', '/admin']);
  const matches = routes.filter(([label]) => label.toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <dialog ref={dialog} className="command-palette" aria-labelledby="command-title" onClose={() => setQuery('')}>
      <div className="command-heading">
        <h2 id="command-title">Quick navigation</h2>
        <button type="button" className="menu-close" aria-label="Close quick navigation" onClick={() => dialog.current.close()}>×</button>
      </div>
      <label className="command-search">
        <LearningIcon type="SEARCH" size={20} />
        <input type="search" aria-label="Search pages" placeholder="Search pages" value={query} onChange={(event) => setQuery(event.target.value)} />
      </label>
      <nav aria-label="Quick navigation results">
        {matches.map(([label, url]) => <Link key={url} to={url} onClick={() => dialog.current.close()}>{label}<span aria-hidden="true">↗</span></Link>)}
        {!matches.length && <p role="status">No matching pages.</p>}
      </nav>
      <MotionToggle />
    </dialog>
  );
}
