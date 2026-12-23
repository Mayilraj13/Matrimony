import { Outlet, Link } from 'react-router-dom';
import { Heart, LayoutDashboard, UserRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export default function AppLayout() {
  const { signOut } = useAuth();
  return (
    <div className="min-h-screen bg-[#FAF6F0]">
      <header className="border-b border-orange-100 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4">
          <Link to="/dashboard" className="flex items-center gap-2 font-bold text-brand-800">
            <Heart className="h-5 w-5 fill-brand-600 text-brand-600" /> Saathi
          </Link>
          <nav className="flex flex-wrap items-center justify-end gap-3 text-sm sm:gap-4">
            <Link to="/dashboard" className="flex items-center gap-1"><LayoutDashboard className="h-4 w-4" />Dashboard</Link>
            <Link to="/search" className="text-sm">Search</Link>
            <Link to="/interests" className="text-sm">Interests</Link>
            <Link to="/shortlists" className="text-sm">Shortlists</Link>
            <Link to="/recently-viewed" className="text-sm">Recently viewed</Link>
            <Link to="/profiles/create" className="flex items-center gap-1"><UserRound className="h-4 w-4" />My profile</Link>
            <Link to="/settings" className="text-sm">Settings</Link>
            <button type="button" onClick={signOut} className="rounded-lg border px-3 py-2">Logout</button>
          </nav>
        </div>
      </header>
      <Outlet />
    </div>
  );
}
