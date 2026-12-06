import {
  Flame,
  ShieldCheck,
  RotateCcw,
  Minus,
  Plus,
  Play,
  Sliders,
  Volume2,
  VolumeX,
  AlertOctagon,
  Siren,
  Wifi,
  Radio,
  Bell,
  MessageSquare,
  PhoneCall,
} from 'lucide-react';
import { useTelemetry } from '../context/TelemetryContext';
import { StatusBadge } from './StatusBadge';

export function SimulationPanel({
  compact = false,
  showChannelToggles = false,
}: {
  compact?: boolean;
  showChannelToggles?: boolean;
}) {
  const {
    mode,
    setMode,
    currentPpm,
    currentStatus,
    buzzerMode,
    buzzerMuted,
    toggleBuzzerMute,
    autoSim,
    setAutoSim,
    leakActive,
    setManualPpm,
    adjustPpm,
    triggerLeak,
    triggerWarningTest,
    triggerDangerEmergency,
    stopLeak,
    resetEmergencyDemo,
    wifiEnabled,
    setWifiEnabled,
    gsmEnabled,
    setGsmEnabled,
    buzzerEnabled,
    setBuzzerEnabled,
    pushChannelEnabled,
    setPushChannelEnabled,
    smsSimEnabled,
    setSmsSimEnabled,
    callSimEnabled,
    setCallSimEnabled,
    activeEmergency,
    setSosOverlayOpen,
  } = useTelemetry();

  const barColor =
    currentStatus === 'DANGER'
      ? 'accent-red-500'
      : currentStatus === 'WARNING'
        ? 'accent-amber-400'
        : 'accent-emerald-400';

  if (mode === 'HARDWARE') {
    return (
      <div className="glass-card rounded-2xl p-5 border border-sky-500/30">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-sky-400">
              Real Hardware Mode Active
            </span>
            <p className="text-sm text-slate-300 mt-1">
              Simulation controls are paused while listening to physical ESP8266 telemetry.
            </p>
          </div>
          <button
            onClick={() => setMode('DEMO')}
            className="px-4 py-2 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-sky-200 text-xs font-semibold transition"
          >
            Switch to Simulation Mode
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`glass-card rounded-2xl ${compact ? 'p-4' : 'p-5'} ${
        currentStatus === 'DANGER'
          ? 'border-red-500/70 shadow-red-900/35'
          : currentStatus === 'WARNING'
            ? 'border-amber-500/50'
            : 'border-slate-700/60'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="px-2.5 py-1 rounded-md bg-sky-500/15 border border-sky-400/35 text-sky-300 text-[11px] font-bold tracking-wider uppercase">
            SIMULATION MODE
          </span>
          <StatusBadge status={currentStatus} size="sm" />
          {activeEmergency && (
            <button
              onClick={() => setSosOverlayOpen(true)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-red-500/25 border border-red-400/60 text-red-200 text-[11px] font-bold animate-pulse"
            >
              <Siren className="h-3 w-3" />
              View Mobile SOS
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setAutoSim(!autoSim)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
              autoSim
                ? 'bg-sky-500/20 border-sky-400/40 text-sky-200'
                : 'bg-slate-800/80 border-slate-600 text-slate-300 hover:text-white'
            }`}
          >
            {autoSim ? <Play className="h-3.5 w-3.5" /> : <Sliders className="h-3.5 w-3.5" />}
            {autoSim ? 'Auto Drift' : 'Manual Control'}
          </button>
          <button
            onClick={toggleBuzzerMute}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
              buzzerMuted
                ? 'bg-slate-800 border-slate-600 text-slate-300'
                : 'bg-indigo-500/20 border-indigo-400/40 text-indigo-200'
            }`}
          >
            {buzzerMuted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
            {buzzerMuted ? 'Muted' : `Buzzer: ${buzzerMode}`}
          </button>
        </div>
      </div>

      {/* Slider + Readout */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="text-xs text-slate-400 uppercase tracking-wider font-medium">
              Gas Concentration Slider (Demo Thresholds)
            </div>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span
                className={`text-3xl font-bold font-mono ${
                  currentStatus === 'DANGER'
                    ? 'text-red-400'
                    : currentStatus === 'WARNING'
                      ? 'text-amber-300'
                      : 'text-emerald-400'
                }`}
              >
                {currentPpm}
              </span>
              <span className="text-sm font-mono text-slate-400">PPM</span>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => adjustPpm(-25)}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 transition"
              title="Decrease by 25 PPM"
            >
              <Minus className="h-4 w-4" />
            </button>
            <button
              onClick={() => adjustPpm(25)}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 transition"
              title="Increase by 25 PPM"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div>
          <input
            type="range"
            min={0}
            max={900}
            step={1}
            value={Math.min(900, currentPpm)}
            onChange={(e) => setManualPpm(Number(e.target.value))}
            className={`w-full h-2.5 bg-slate-800 rounded-lg cursor-pointer ${barColor}`}
          />
          <div className="flex justify-between text-[11px] font-mono text-slate-400 mt-1.5">
            <span className="text-emerald-400">0–199 SAFE</span>
            <span className="text-amber-400">200–399 WARNING</span>
            <span className="text-red-400">400+ DANGER (Triggers SOS/SMS/Call/Push)</span>
          </div>
        </div>

        {/* Action buttons */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-1">
          <button
            onClick={triggerWarningTest}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-semibold bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 transition"
          >
            <AlertOctagon className="h-4 w-4" />
            Trigger WARNING
          </button>

          <button
            onClick={triggerDangerEmergency}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-bold bg-red-600 hover:bg-red-500 border border-red-400/60 text-white transition shadow-lg shadow-red-900/40"
          >
            <Siren className="h-4 w-4" />
            Trigger DANGER
          </button>

          <button
            onClick={triggerLeak}
            disabled={leakActive}
            className={`inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition ${
              leakActive
                ? 'bg-red-500/30 border border-red-400/50 text-red-200 cursor-not-allowed'
                : 'bg-red-500/15 hover:bg-red-500/25 border border-red-500/40 text-red-300'
            }`}
          >
            <Flame className="h-4 w-4" />
            {leakActive ? 'Ramping Leak...' : 'Ramp Gas Leak'}
          </button>

          <button
            onClick={stopLeak}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-semibold bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-300 transition"
          >
            <ShieldCheck className="h-4 w-4" />
            Stop Leak
          </button>

          <button
            onClick={resetEmergencyDemo}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white transition col-span-2 sm:col-span-1"
          >
            <RotateCcw className="h-4 w-4" />
            RESET DEMO
          </button>
        </div>

        {/* Optional Subsystem / Simulation Channel Toggles */}
        {showChannelToggles && (
          <div className="pt-3 mt-2 border-t border-slate-800/80">
            <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-2">
              Hardware & Emergency Channel Controls (Simulation Only — No Real Calls/SMS Sent)
            </div>
            <div className="flex flex-wrap gap-2">
              {[
                { label: 'Wi-Fi', active: wifiEnabled, toggle: () => setWifiEnabled(!wifiEnabled), icon: Wifi },
                { label: 'SIM800L GSM', active: gsmEnabled, toggle: () => setGsmEnabled(!gsmEnabled), icon: Radio },
                { label: 'Buzzer', active: buzzerEnabled, toggle: () => setBuzzerEnabled(!buzzerEnabled), icon: Volume2 },
                { label: 'Mobile Push', active: pushChannelEnabled, toggle: () => setPushChannelEnabled(!pushChannelEnabled), icon: Bell },
                { label: 'SMS Sim', active: smsSimEnabled, toggle: () => setSmsSimEnabled(!smsSimEnabled), icon: MessageSquare },
                { label: 'Call Sim', active: callSimEnabled, toggle: () => setCallSimEnabled(!callSimEnabled), icon: PhoneCall },
              ].map(({ label, active, toggle, icon: Icon }) => (
                <button
                  key={label}
                  onClick={toggle}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                    active
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                      : 'bg-slate-900 border-slate-700 text-slate-400'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {label}: {active ? 'ON' : 'OFF'}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
