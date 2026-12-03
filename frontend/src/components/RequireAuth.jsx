import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext';
import PathWiseLoading from './PathWiseLoading';

// Wrap protected pages in this route.
//   <Route element={<RequireAuth />}>                  any logged-in user
//   <Route element={<RequireAuth adminOnly />}>        admins only
export default function RequireAuth({ adminOnly = false }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <PathWiseLoading>Checking your session…</PathWiseLoading>;

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  // The server checks the role too. This only keeps students out of the admin screens.
  if (adminOnly && user.role !== 'ADMIN') {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
