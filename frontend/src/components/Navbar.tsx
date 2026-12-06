import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  Cpu,
  LayoutDashboard,
  Menu,
  Radio,
  Settings,
  Shield,
  Sliders,
  X,
  LogOut,
  LogIn,
  Info,
  Volume2,
  VolumeX,
  Siren,
} from 'lucide-react';
import { useTelemetry } from '../context/TelemetryContext';
import { useAuth } from '../context/AuthContext';
import { StatusBadge } from './StatusBadge';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/emergency-room', label: 'Emergency Room', icon: Siren },
  { to: '/monitoring', label: 'Live Monitoring', icon: Activity },
  { to: '/circuit-lab', label: '3D Circuit Lab', icon: Cpu },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/devices', label: 'Device Config', icon: Sliders },
  { to: '/settings', label: 'Settings', icon: Settings },
  { to: '/about', label: 'About', icon: Info },
];

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { mode, setMode, currentPpm, currentStatus, buzzerMuted, toggleBuzzerMute } = useTelemetry();
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#040812]/85 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-3">
        {/* Brand */}
        <Link to="/" className="flex items-center gap-2 shrink-0 group min-w-0">
          <div className="h-8 w-8 sm:h-9 sm:w-9 rounded-xl bg-gradient-to-br from-sky-400 to-blue-600 p-0.5 shadow-lg shadow-sky-500/20 shrink-0">
            <div className="h-full w-full rounded-[10px] bg-slate-950 flex items-center justify-center">
              <Shield className="h-4 w-4 sm:h-5 sm:w-5 text-sky-400 group-hover:scale-110 transition-transform" />
            </div>
          </div>
          <div className="leading-tight">
            <span className="font-bold text-sm sm:text-base tracking-tight text-white">
              Smart<span className="text-sky-400">Sniffer</span>
            </span>
            <span className="hidden sm:block text-[10px] font-mono uppercase tracking-widest text-slate-400">
              2.0 Emergency Guard
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-1">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                  isActive
                    ? 'bg-sky-500/15 text-sky-300 border border-sky-500/35 shadow-sm'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/70 border border-transparent'
                }`
              }
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </NavLink>
          ))}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Mode Switch Pill */}
          <button
            onClick={() => setMode(mode === 'DEMO' ? 'HARDWARE' : 'DEMO')}
            className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-bold tracking-wide border transition ${
              mode === 'DEMO'
                ? 'bg-sky-500/15 border-sky-400/35 text-sky-300 hover:bg-sky-500/25'
                : 'bg-emerald-500/15 border-emerald-400/35 text-emerald-300 hover:bg-emerald-500/25'
            }`}
            title="Switch between Demo/Simulation Mode and Real Hardware Mode"
          >
            <Radio className="h-3 w-3" />
            {mode === 'DEMO' ? 'DEMO MODE' : 'HARDWARE'}
          </button>

          {/* Live Status Chip (compact on mobile) */}
          <div className="flex items-center gap-1.5 px-2 py-1 rounded-xl bg-slate-900/90 border border-slate-700/60">
            <span className="text-[11px] sm:text-xs font-mono font-semibold text-slate-200 whitespace-nowrap">
              {currentPpm} <span className="hidden sm:inline">PPM</span>
            </span>
            <StatusBadge status={currentStatus} size="sm" />
          </div>

          <button
            onClick={toggleBuzzerMute}
            className="hidden sm:inline-flex p-2 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700/60 text-slate-300 hover:text-white transition"
            title={buzzerMuted ? 'Unmute buzzer simulation' : 'Mute buzzer simulation'}
          >
            {buzzerMuted ? <VolumeX className="h-4 w-4 text-slate-400" /> : <Volume2 className="h-4 w-4 text-sky-400" />}
          </button>

          {user ? (
            <button
              onClick={() => {
                logout();
                navigate('/');
              }}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-200 transition"
              title={`Signed in as ${user.email}`}
            >
              <LogOut className="h-3.5 w-3.5" />
              Logout
            </button>
          ) : (
            <Link
              to="/login"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold transition shadow-md shadow-sky-500/20"
            >
              <LogIn className="h-3.5 w-3.5" />
              Login
            </Link>
          )}

          <button
            onClick={() => setMobileOpen((o) => !o)}
            className="lg:hidden p-2 rounded-xl bg-slate-900 border border-slate-700/70 text-slate-200"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-slate-800 bg-[#050a16] px-4 py-3 space-y-1.5">
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono text-slate-200">{currentPpm} PPM</span>
              <StatusBadge status={currentStatus} size="sm" />
            </div>
            <button
              onClick={() => setMode(mode === 'DEMO' ? 'HARDWARE' : 'DEMO')}
              className="px-2.5 py-1 rounded-lg bg-sky-500/15 border border-sky-400/35 text-sky-300 text-[11px] font-bold"
            >
              {mode === 'DEMO' ? 'DEMO MODE' : 'HARDWARE MODE'}
            </button>
          </div>
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium ${
                  isActive
                    ? 'bg-sky-500/15 text-sky-300 border border-sky-500/30'
                    : 'text-slate-300 hover:bg-slate-800/70'
                }`
              }
            >
              <Icon className="h-4 w-4" />
              {label}
            </NavLink>
          ))}
          <div className="pt-2 border-t border-slate-800">
            {user ? (
              <button
                onClick={() => {
                  logout();
                  setMobileOpen(false);
                  navigate('/');
                }}
                className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-slate-800 text-slate-200 text-sm font-medium"
              >
                <LogOut className="h-4 w-4" />
                Logout ({user.name})
              </button>
            ) : (
              <Link
                to="/login"
                onClick={() => setMobileOpen(false)}
                className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-sky-500 text-slate-950 text-sm font-bold"
              >
                <LogIn className="h-4 w-4" />
                Login / Register
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
