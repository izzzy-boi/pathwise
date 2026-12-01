import { Link, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from './AuthContext';

export default function Layout() {
  const { user, loading, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <nav className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
          <Link to="/" className="text-lg font-bold text-indigo-600">
            PathWise
          </Link>
          <div className="flex gap-4 text-sm">
            {!loading && user ? (
              <>
                <Link to="/profile" className="hover:text-indigo-600">
                  Profile
                </Link>
                {user.role === 'ADMIN' && (
                  <Link to="/admin" className="hover:text-indigo-600">
                    Admin
                  </Link>
                )}
                <button type="button" onClick={handleLogout} className="hover:text-indigo-600">
                  Log out
                </button>
              </>
            ) : !loading ? (
              <>
                <Link to="/login" className="hover:text-indigo-600">
                  Log in
                </Link>
                <Link to="/register" className="hover:text-indigo-600">
                  Sign up
                </Link>
              </>
            ) : null}
          </div>
        </nav>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-8">
        <Outlet />
      </main>
    </div>
  );
}