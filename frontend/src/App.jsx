import { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import NotFound from './pages/NotFound';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import RequireAuth from './components/RequireAuth';
import PathWiseLoading from './components/PathWiseLoading';

const Home = lazy(() => import('./pages/Home'));
const Onboarding = lazy(() => import('./pages/Onboarding'));
const ResourceManager = lazy(() => import('./pages/ResourceManager'));
const RecommendedTracks = lazy(() => import('./pages/RecommendedTracks'));
const TrackRoadmap = lazy(() => import('./pages/TrackRoadmap'));
const Profile = lazy(() => import('./pages/Profile'));

export default function App() {
  return (
    <Suspense fallback={<PathWiseLoading>Loading PathWise…</PathWiseLoading>}>
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      
      <Route element={<RequireAuth adminOnly />}>
        <Route path="/admin" element={<ResourceManager />} />
      </Route>

      <Route element={<Layout focused />}>
        <Route element={<RequireAuth />}>
          <Route path="/onboarding" element={
            <Suspense fallback={<PathWiseLoading>Loading onboarding…</PathWiseLoading>}>
              <Onboarding />
            </Suspense>
          } />
        </Route>
      </Route>

      <Route element={<Layout />}>
        <Route path="/" element={
          <Suspense fallback={<PathWiseLoading>Loading PathWise…</PathWiseLoading>}>
            <Home />
          </Suspense>
        } />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route element={<RequireAuth />}>
          <Route path="/tracks" element={<RecommendedTracks />} />
          <Route path="/tracks/:id" element={<TrackRoadmap />} />
          <Route path="/profile" element={<Profile />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
    </Suspense>
  );
}
