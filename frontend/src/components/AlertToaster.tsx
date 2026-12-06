import { AlertTriangle, ShieldAlert, X, Volume2, VolumeX } from 'lucide-react';
import { useTelemetry } from '../context/TelemetryContext';

export function AlertToaster() {
  const { activeToast, dismissToast, buzzerMuted, toggleBuzzerMute, mode } = useTelemetry();

  if (!activeToast) return null;

  const isDanger = activeToast.level === 'DANGER';

  return (
    <div className="fixed top-20 lg:top-auto lg:bottom-5 right-3 sm:right-5 z-50 max-w-md w-[calc(100%-1.5rem)] sm:w-[calc(100%-2.5rem)] animate-in fade-in slide-in-from-bottom-4">
      <div
        className={`rounded-2xl border p-4 backdrop-blur-xl shadow-2xl ${
          isDanger
            ? 'bg-red-950/90 border-red-500/70 shadow-red-950/60'
            : 'bg-amber-950/90 border-amber-500/70 shadow-amber-950/50'
        }`}
      >
        <div className="flex items-start gap-3">
          <div
            className={`mt-0.5 rounded-xl p-2 ${
              isDanger ? 'bg-red-500/20 text-red-400' : 'bg-amber-500/20 text-amber-400'
            }`}
          >
            {isDanger ? <ShieldAlert className="h-5 w-5" /> : <AlertTriangle className="h-5 w-5" />}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span
                className={`text-xs font-bold uppercase tracking-wider ${
                  isDanger ? 'text-red-300' : 'text-amber-300'
                }`}
              >
                {activeToast.level} ALERT
              </span>
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-black/30 text-slate-300 font-mono">
                {mode === 'DEMO' ? 'SIMULATION' : 'HARDWARE'}
              </span>
            </div>
            <p className="text-sm text-white font-medium mt-1">{activeToast.message}</p>
            <div className="mt-2.5 flex items-center gap-2">
              <button
                onClick={toggleBuzzerMute}
                className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-lg bg-black/35 hover:bg-black/55 text-slate-200 transition"
              >
                {buzzerMuted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                {buzzerMuted ? 'Unmute Buzzer' : 'Mute Buzzer'}
              </button>
              <span className="text-[11px] text-slate-300/80 font-mono">
                {new Date(activeToast.timestamp).toLocaleTimeString()}
              </span>
            </div>
          </div>
          <button
            onClick={dismissToast}
            aria-label="Dismiss notification"
            className="text-slate-300 hover:text-white p-1 rounded-lg hover:bg-white/10 transition"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
