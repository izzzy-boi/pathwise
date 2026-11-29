import { Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Home from './pages/Home';
import Placeholder from './pages/Placeholder';
import Login from './pages/Login';
import Register from './pages/Register';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/reset-password" element={<Placeholder title="Reset password" owner="Victor" />} />
        <Route path="/onboarding" element={<Placeholder title="Onboarding" owner="Taiwo and Victor" />} />
        <Route path="/tracks" element={<Placeholder title="Recommended tracks" owner="Victor" />} />
        <Route path="/tracks/:id" element={<Placeholder title="Track" owner="Victor" />} />
        <Route path="/profile" element={<Placeholder title="Profile" owner="Victor" />} />
        <Route path="/admin" element={<Placeholder title="Admin" owner="Victor" />} />
        <Route path="*" element={<Placeholder title="Page not found" />} />
      </Route>
    </Routes>
  );
}