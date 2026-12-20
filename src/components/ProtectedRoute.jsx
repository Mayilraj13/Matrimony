import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function ProtectedRoute() {
  const { user, loading, authError } = useAuth();
  if (loading) return <div className="p-8">Loading…</div>;
  if (authError) return <div role="alert" className="p-8 text-red-700">{authError}</div>;
  if (!user) return <Navigate to="/login" replace />;
  return <Outlet />;
}
