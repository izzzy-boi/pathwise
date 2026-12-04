import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useOutlet, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { useMotionPreference } from '../hooks/useMotionPreference';
import { motionEase, motionDuration } from '../motion/tokens';
import CommandPalette from './CommandPalette';
import LearningIcon from './LearningIcon';
import MotionToggle from './MotionToggle';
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
  const outlet = useOutlet();
  const palette = useRef(null);
  const [headerHidden, setHeaderHidden] = useState(false);
  const reduced = useMotionPreference();

  useEffect(() => {
    if (focused) return;
    let previous = window.scrollY;
    let frame = 0;
    function onScroll() {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        const position = window.scrollY;
        if (Math.abs(position - previous) > 7 || position < 45) {
          setHeaderHidden(position > 160 && position > previous);
          previous = position;
        }
        frame = 0;
      });
    }
    function shortcut(event) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        if (document.querySelector('dialog[open]')) return;
        event.preventDefault();
        palette.current?.showModal();
      }
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('keydown', shortcut);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('keydown', shortcut);
      cancelAnimationFrame(frame);
    };
  }, [focused]);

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
    <div className={`site-shell${!focused && user ? " site-shell-tabs" : ""}`}>
      <a href="#main-content" className="skip-link">Skip to content</a>
      <header className="site-header" data-hidden={!focused && headerHidden && !reduced}>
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
                <button type="button" className="site-search" aria-label="Quick navigation" aria-haspopup="dialog" onClick={() => palette.current.showModal()}><LearningIcon type="SEARCH" size={18} /></button>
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
                <MotionToggle />
              </nav>
            </dialog>
          </>
        )}
      </header>

      <main id="main-content" tabIndex={-1} className={`site-content${isHome ? ' site-content-home' : ''}`}>
        <RouteArtwork className="shell-route" />
        <AnimatePresence initial={false} mode="wait">
          <motion.div key={pathname} initial={reduced ? false : { opacity: 0, y: 9, scale: .995 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduced ? undefined : { opacity: 0, y: -5 }}
            transition={{ duration: reduced ? 0 : motionDuration.quick, ease: motionEase }}>
            {outlet}
          </motion.div>
        </AnimatePresence>
      </main>
      {!focused && <CommandPalette dialog={palette} user={user} />}
      {!focused && user && (
        <nav className="mobile-tab-bar" aria-label="Learning navigation">
          <NavLink to="/" end><LearningIcon type="HOME" size={20} /> Home</NavLink>
          <NavLink to="/tracks"><LearningIcon type="MAP" size={20} /> Tracks</NavLink>
          <NavLink to="/profile"><LearningIcon type="USER" size={20} /> Profile</NavLink>
        </nav>
      )}
    </div>
  );
}
