import { Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Home from './pages/Home';
import Placeholder from './pages/Placeholder';
import Login from './pages/Login';
import Register from './pages/Register';
import ResourceManager from './pages/ResourceManager';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import RequireAuth from './components/RequireAuth';
import Onboarding from './pages/Onboarding';
import RecommendedTracks from './pages/RecommendedTracks';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      
      <Route element={<RequireAuth adminOnly />}>
        <Route path="/admin" element={<ResourceManager />} />
      </Route>

      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route element={<RequireAuth />}>
          <Route path="/onboarding" element={<Onboarding />} />
          <Route path="/tracks" element={<RecommendedTracks />} />
        </Route>
        <Route path="/tracks/:id" element={<Placeholder title="Track" owner="Victor" />} />
        <Route element={<RequireAuth />}>
          <Route path="/profile" element={<Placeholder title="Profile" owner="Victor" />} />
        </Route>
        <Route path="*" element={<Placeholder title="Page not found" />} />
      </Route>
    </Routes>
  );
}
