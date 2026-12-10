import { Menu, X, Zap } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';

interface PublicLayoutProps {
  children: ReactNode;
}

const PUBLIC_NAV = [
  { to: '/', label: 'Home' },
  { to: '/about', label: 'About' },
  { to: '/features', label: 'Features' },
  { to: '/how-it-works', label: 'How It Works' },
  { to: '/contact', label: 'Contact' },
];

export function PublicLayout({ children }: PublicLayoutProps) {
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#F6F6FC] text-[#14122B] flex flex-col">
      {/* Top Bar Contract: Zone 1 Brand - Zone 2 Nav Links - Zone 3 1 Primary Action */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              className="md:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <Link
              to="/"
              className="flex items-center gap-2.5 text-lg font-display font-bold tracking-tight text-[#14122B] whitespace-nowrap shrink-0"
            >
              <span className="w-8 h-8 rounded-lg bg-[#5B3DF5] text-white flex items-center justify-center">
                <Zap className="w-4 h-4 fill-current" aria-hidden="true" />
              </span>
              <span>SPARK Desk</span>
            </Link>
          </div>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            {PUBLIC_NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 ${
                    isActive
                      ? 'border-[#5B3DF5] text-[#5B3DF5] font-semibold'
                      : 'border-transparent hover:text-[#14122B]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => navigate('/login?role=student')}
              className="px-4 py-2 text-sm font-semibold text-white bg-[#5B3DF5] hover:bg-[#492DE0] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Login
            </button>
          </div>
        </div>

        {mobileOpen && (
          <nav className="md:hidden bg-white border-t border-slate-200 px-4 py-3 space-y-1">
            {PUBLIC_NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `block px-3 py-2 rounded-xl text-sm font-medium ${
                    isActive ? 'bg-indigo-50 text-[#5B3DF5] font-semibold' : 'text-slate-700'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
            <NavLink
              to="/track"
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `block px-3 py-2 rounded-xl text-sm font-medium ${
                  isActive ? 'bg-indigo-50 text-[#5B3DF5] font-semibold' : 'text-slate-700'
                }`
              }
            >
              Track Complaint
            </NavLink>
          </nav>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="bg-[#1B1742] text-indigo-100/80 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm">
          <div className="flex items-center gap-2 font-display font-bold text-white">
            <Zap className="w-4 h-4 text-[#8B75FF] fill-current" aria-hidden="true" />
            <span>SPARK Desk</span>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-xs text-indigo-200/80">
            <Link to="/about" className="hover:text-white">About</Link>
            <Link to="/features" className="hover:text-white">Features</Link>
            <Link to="/how-it-works" className="hover:text-white">How It Works</Link>
            <Link to="/track" className="hover:text-white">Track Complaint</Link>
            <Link to="/contact" className="hover:text-white">Contact</Link>
          </div>
          <p className="text-xs text-indigo-200/70">
            Smart Campus Grievance &amp; Resolution System
          </p>
        </div>
      </footer>
    </div>
  );
}
