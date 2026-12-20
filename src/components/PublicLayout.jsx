import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { Heart, Menu, X } from 'lucide-react';

const nav = [
  ['About', '/about'],
  ['How it works', '/how-it-works'],
  ['Plans', '/plans'],
  ['Help', '/help'],
  ['Contact', '/contact']
];

export default function PublicLayout() {
  const [menuOpen, setMenuOpen] = useState(false);

  function closeMenu() {
    setMenuOpen(false);
  }

  return (
    <div className="min-h-screen bg-[#fffaf5]">
      <header className="sticky top-0 z-30 border-b border-orange-100 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
          <Link to="/" onClick={closeMenu} className="flex items-center gap-2 text-xl font-bold text-brand-800">
            <Heart className="h-6 w-6 fill-brand-600 text-brand-600" />
            Saathi
          </Link>
          <nav className="hidden items-center gap-6 md:flex" aria-label="Main navigation">
            {nav.map(([label, path]) => (
              <NavLink
                key={path}
                to={path}
                className={({ isActive }) =>
                  `text-sm transition hover:text-brand-800 ${isActive ? 'font-semibold text-brand-800' : 'text-gray-600'}`
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>
          <div className="hidden items-center gap-2 md:flex">
            <Link to="/login" className="rounded-lg px-3 py-2 text-sm font-semibold text-brand-800 transition hover:bg-orange-50">
              Login
            </Link>
            <Link to="/register" className="rounded-lg bg-brand-800 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-900">
              Get started
            </Link>
          </div>
          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-orange-200 text-brand-900 md:hidden"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
        {menuOpen && (
          <nav id="mobile-navigation" className="border-t border-orange-100 bg-white px-4 py-4 md:hidden" aria-label="Mobile navigation">
            <div className="mx-auto flex max-w-7xl flex-col gap-1">
              {nav.map(([label, path]) => (
                <NavLink
                  key={path}
                  to={path}
                  onClick={closeMenu}
                  className={({ isActive }) =>
                    `rounded-lg px-3 py-2.5 text-sm ${isActive ? 'bg-orange-50 font-semibold text-brand-800' : 'text-gray-700 hover:bg-orange-50'}`
                  }
                >
                  {label}
                </NavLink>
              ))}
              <div className="mt-2 grid grid-cols-2 gap-2 border-t border-orange-100 pt-3">
                <Link to="/login" onClick={closeMenu} className="rounded-lg border border-orange-200 px-3 py-2.5 text-center text-sm font-semibold text-brand-800">Login</Link>
                <Link to="/register" onClick={closeMenu} className="rounded-lg bg-brand-800 px-3 py-2.5 text-center text-sm font-semibold text-white">Get started</Link>
              </div>
            </div>
          </nav>
        )}
      </header>
      <Outlet />
      <footer className="border-t border-orange-100 bg-white">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-[1.3fr_1fr_1fr] lg:px-8">
          <div>
            <Link to="/" className="flex items-center gap-2 text-lg font-bold text-brand-800">
              <Heart className="h-5 w-5 fill-brand-600 text-brand-600" /> Saathi
            </Link>
            <p className="mt-3 max-w-sm text-sm leading-6 text-gray-600">
              A respectful space for adults seeking meaningful connections, built to welcome every background.
            </p>
          </div>
          <div>
            <h2 className="text-sm font-semibold text-gray-900">Explore</h2>
            <div className="mt-3 flex flex-col gap-2 text-sm text-gray-600">
              <Link to="/how-it-works" className="hover:text-brand-800">How it works</Link>
              <Link to="/plans" className="hover:text-brand-800">Membership plans</Link>
              <Link to="/help" className="hover:text-brand-800">Help and FAQs</Link>
            </div>
          </div>
          <div>
            <h2 className="text-sm font-semibold text-gray-900">Your information</h2>
            <div className="mt-3 flex flex-col gap-2 text-sm text-gray-600">
              <Link to="/privacy" className="hover:text-brand-800">Privacy</Link>
              <Link to="/terms" className="hover:text-brand-800">Terms</Link>
              <Link to="/contact" className="hover:text-brand-800">Contact</Link>
            </div>
          </div>
        </div>
        <div className="border-t border-orange-100">
          <p className="mx-auto max-w-7xl px-4 py-4 text-xs text-gray-500 sm:px-6 lg:px-8">
            © {new Date().getFullYear()} Saathi. A welcoming space for adults 18 and over.
          </p>
        </div>
      </footer>
    </div>
  );
}
