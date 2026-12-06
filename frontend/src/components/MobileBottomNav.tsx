import { NavLink } from 'react-router-dom';
import { Cpu, Home, LayoutDashboard, Settings, Siren } from 'lucide-react';
import { useTelemetry } from '../context/TelemetryContext';

const MOBILE_TABS = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/emergency-room', label: 'Emergency', icon: Siren },
  { to: '/circuit-lab', label: '3D Lab', icon: Cpu },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function MobileBottomNav() {
  const { currentStatus } = useTelemetry();

  return (
    <nav
      aria-label="Mobile quick navigation"
      className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-slate-800/90 bg-[#040812]/95 backdrop-blur-xl px-2 py-1.5"
    >
      <div className="grid grid-cols-5 gap-1 max-w-md mx-auto">
        {MOBILE_TABS.map(({ to, label, icon: Icon }) => {
          const isEmergencyDanger = to === '/emergency-room' && currentStatus === 'DANGER';
          return (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl text-[10px] font-semibold transition ${
                  isActive
                    ? isEmergencyDanger
                      ? 'bg-red-500/20 text-red-300'
                      : 'bg-sky-500/15 text-sky-300'
                    : isEmergencyDanger
                      ? 'text-red-400 animate-pulse'
                      : 'text-slate-400 hover:text-slate-200'
                }`
              }
            >
              <Icon className="h-4 w-4" />
              <span>{label}</span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
