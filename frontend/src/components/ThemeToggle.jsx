import { useEffect, useState } from 'react';

export default function ThemeToggle() {
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || 'dark');
  const isDark = theme === 'dark';

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem('pathwise-theme', theme);
    } catch {
      // The current theme still works when storage is unavailable.
    }
  }, [theme]);

  return (
    <button type="button" className="theme-toggle" aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      onClick={() => setTheme(isDark ? 'light' : 'dark')}>
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        {!isDark ? <path d="M20.5 15.1A8.6 8.6 0 0 1 8.9 3.5 8.7 8.7 0 1 0 20.5 15.1Z" /> : <><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" /></>}
      </svg>
      <span>{isDark ? 'Light mode' : 'Dark mode'}</span>
    </button>
  );
}
