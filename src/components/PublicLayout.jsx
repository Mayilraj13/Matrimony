import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { Heart, Menu, X } from 'lucide-react';

const nav = [
  ['How it works', '/#how-it-works'],
  ['Safety', '/#safety'],
  ['Plans', '/#membership'],
  ['Help', '/#faq'],
  ['Stories', '/#stories'],
  ['Contact', '/#contact']
];

const footerNav = [
  ['How it works', '/#how-it-works'],
  ['Plans', '/#membership'],
  ['Help', '/#faq'],
  ['Privacy', '/privacy'],
  ['Terms', '/terms'],
  ['Contact', '/#contact']
];

export default function PublicLayout() {
  const [menuOpen, setMenuOpen] = useState(false);

  function closeMenu() {
    setMenuOpen(false);
  }

  return (
    <div className="min-h-screen bg-white">
      <header className="sticky top-0 z-30 border-b border-[#E5E4E2] bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
          <Link to="/" onClick={closeMenu} className="flex items-center gap-2 text-xl font-extrabold tracking-tight text-[#6F4E37]">
            <Heart className="h-6 w-6 fill-[#6F4E37] text-[#6F4E37]" />
            Saathi
          </Link>
          <nav className="hidden items-center gap-6 md:flex" aria-label="Main navigation">
            {nav.map(([label, path]) => path.startsWith('/#') ? (
              <a key={path} href={path} className="text-sm font-semibold text-[#51443D] transition hover:text-[#6F4E37]">
                {label}
              </a>
            ) : (
              <NavLink
                key={path}
                to={path}
                className={({ isActive }) =>
                  `text-sm font-semibold transition hover:text-[#6F4E37] ${isActive ? 'text-[#6F4E37]' : 'text-[#51443D]'}`
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>
          <div className="hidden items-center gap-2 md:flex">
            <Link to="/login" className="rounded-lg px-3 py-2 text-sm font-bold text-[#6F4E37] transition hover:bg-[#F7F5F3]">
              Login
            </Link>
            <Link to="/register" className="rounded-lg bg-[#6F4E37] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#523923]">
              Create a profile
            </Link>
          </div>
          <button
            type="button"
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-[#CBC6C1] text-[#2E211A] md:hidden"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
        {menuOpen && (
          <nav id="mobile-navigation" className="border-t border-[#E5E4E2] bg-white px-4 py-4 md:hidden" aria-label="Mobile navigation">
            <div className="mx-auto flex max-w-7xl flex-col gap-1">
              {nav.map(([label, path]) => path.startsWith('/#') ? (
                <a
                  key={path}
                  href={path}
                  onClick={closeMenu}
                  className="rounded-lg px-3 py-3 text-sm text-[#40362F] hover:bg-[#F7F5F3]"
                >
                  {label}
                </a>
              ) : (
                <NavLink
                  key={path}
                  to={path}
                  onClick={closeMenu}
                  className={({ isActive }) =>
                    `rounded-lg px-3 py-3 text-sm ${isActive ? 'bg-[#E6E0F0] font-bold text-[#3F334B]' : 'text-[#40362F] hover:bg-[#F7F5F3]'}`
                  }
                >
                  {label}
                </NavLink>
              ))}
              <div className="mt-2 grid grid-cols-2 gap-2 border-t border-[#E5E4E2] pt-3">
                <Link to="/login" onClick={closeMenu} className="rounded-lg border border-[#CBC6C1] px-3 py-3 text-center text-sm font-bold text-[#6F4E37]">Login</Link>
                <Link to="/register" onClick={closeMenu} className="rounded-lg bg-[#6F4E37] px-3 py-3 text-center text-sm font-bold text-white">Create a profile</Link>
              </div>
            </div>
          </nav>
        )}
      </header>
      <Outlet />
      <footer className="border-t border-[#E5E4E2] bg-[#F7F5F3]">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-5 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
          <div className="flex items-center gap-3">
            <Link to="/" className="flex shrink-0 items-center gap-2 text-base font-extrabold text-[#6F4E37]">
              <Heart className="h-5 w-5 fill-[#6F4E37] text-[#6F4E37]" /> Saathi
            </Link>
            <span className="hidden text-sm text-[#51443D] sm:inline">A thoughtful path to marriage.</span>
          </div>
          <nav aria-label="Footer navigation" className="flex flex-wrap gap-x-4 gap-y-2 text-xs font-semibold text-[#51443D] sm:text-sm">
            {footerNav.map(([label, path]) => path.startsWith('/#') ? (
              <a key={path} href={path} className="hover:text-[#6F4E37]">{label}</a>
            ) : (
              <NavLink
                key={path}
                to={path}
                className={({ isActive }) =>
                  `hover:text-[#6F4E37] ${isActive ? 'text-[#6F4E37]' : ''}`
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>
          <p className="text-xs text-[#51443D]">© {new Date().getFullYear()} Saathi</p>
        </div>
      </footer>
    </div>
  );
}
