import { useEffect, useRef } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import ThemeToggle from './ThemeToggle';
import { useAuth } from './AuthContext';
import { PathWiseBrand, RouteArtwork } from './PathWiseBrand';

function SiteLinks({ isHome, user, loading, onSelect, onLogout }) {
  return (
    <>
      {isHome && (
        <>
          <a href="#how-it-works" onClick={onSelect}>How it works</a>
          <a href="#about" onClick={onSelect}>About</a>
        </>
      )}
      {!loading && user && (
        <>
          <NavLink to="/tracks" onClick={onSelect}>Tracks</NavLink>
          <NavLink to="/profile" onClick={onSelect}>Profile</NavLink>
          {user.role === 'ADMIN' && <NavLink to="/admin" onClick={onSelect}>Admin</NavLink>}
          <button type="button" onClick={onLogout}>Log out</button>
        </>
      )}
      {!loading && !user && (
        <>
          <Link to="/login" onClick={onSelect}>Log in</Link>
          <Link to="/register" className="site-signup" onClick={onSelect}>Sign up</Link>
        </>
      )}
    </>
  );
}

export default function Layout({ focused = false }) {
  const { user, loading, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const menu = useRef(null);
  const isHome = pathname === '/';

  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 48rem)');
    function closeOnDesktop(event) {
      if (event.matches) menu.current?.close();
    }
    desktop.addEventListener('change', closeOnDesktop);
    return () => desktop.removeEventListener('change', closeOnDesktop);
  }, []);

  function closeMenu() {
    menu.current?.close();
  }

  function handleLogout() {
    closeMenu();
    logout();
    navigate('/login', { replace: true });
  }

  return (
    <div className="site-shell">
      <a href="#main-content" className="skip-link">Skip to content</a>
      <header className="site-header">
        {focused ? (
          <div className="site-nav focused-nav">
            <PathWiseBrand linked={false} />
            <ThemeToggle />
          </div>
        ) : (
          <>
            <nav aria-label="Main navigation" className="site-nav">
              <PathWiseBrand />
              <div className="site-links desktop-links">
                <SiteLinks isHome={isHome} user={user} loading={loading} onLogout={handleLogout} />
              </div>
              <div className="site-nav-actions">
                <ThemeToggle />
                <button type="button" className="menu-trigger" aria-label="Open menu"
                  aria-haspopup="dialog" aria-controls="mobile-menu" onClick={() => menu.current.showModal()}>
                  <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24"
                    fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
                    <path d="M4 6h16M4 12h16M4 18h16" />
                  </svg>
                </button>
              </div>
            </nav>

            <dialog id="mobile-menu" ref={menu} className="mobile-menu" aria-labelledby="mobile-menu-title"
              onClick={(event) => {
                if (event.target === event.currentTarget && event.clientX < event.currentTarget.getBoundingClientRect().left) closeMenu();
              }}>
              <div className="mobile-menu-heading">
                <h2 id="mobile-menu-title">Menu</h2>
                <button type="button" className="menu-close" aria-label="Close menu" onClick={closeMenu}>
                  <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24"
                    fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
                    <path d="m6 6 12 12M18 6 6 18" />
                  </svg>
                </button>
              </div>
              <nav aria-label="Mobile navigation" className="site-links mobile-links">
                <SiteLinks isHome={isHome} user={user} loading={loading} onSelect={closeMenu} onLogout={handleLogout} />
              </nav>
            </dialog>
          </>
        )}
      </header>

      <main id="main-content" tabIndex={-1} className={`site-content${isHome ? ' site-content-home' : ''}`}>
        <RouteArtwork className="shell-route" />
        <Outlet />
      </main>
    </div>
  );
}
