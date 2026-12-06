import { useRef, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Clock,
  Cpu,
  MessageSquare,
  PhoneCall,
  Radio,
  RotateCcw,
  ShieldAlert,
  Siren,
  Users,
  Volume2,
  Wifi,
} from 'lucide-react';
import {
  CircuitLabCanvas,
  type CircuitCanvasHandle,
} from '../components/three/CircuitLabCanvas';
import { useTelemetry } from '../context/TelemetryContext';
import type { CircuitComponentId } from '../types';
import { StatusBadge } from '../components/StatusBadge';
import { SimulationPanel } from '../components/SimulationPanel';

function statusPillClass(val: string) {
  if (val === 'SENT' || val === 'CONNECTED' || val === 'DELIVERED' || val === 'ACTIVE') {
    return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40';
  }
  if (val === 'PENDING') {
    return 'bg-amber-500/20 text-amber-300 border-amber-500/40';
  }
  if (val === 'FAILED') {
    return 'bg-red-500/20 text-red-300 border-red-500/50';
  }
  return 'bg-slate-800/80 text-slate-400 border-slate-700';
}

export function EmergencyControlRoomPage() {
  const canvasRef = useRef<CircuitCanvasHandle>(null);
  const [selectedId, setSelectedId] = useState<CircuitComponentId | null>(null);
  const [hoveredId, setHoveredId] = useState<CircuitComponentId | null>(null);

  const {
    mode,
    currentPpm,
    currentStatus,
    buzzerMode,
    activeDevice,
    pinConfig,
    wifiEnabled,
    gsmEnabled,
    buzzerEnabled,
    lcdEnabled,
    activeEmergency,
    emergencyTimeline,
    contacts,
    callStage,
    setSosOverlayOpen,
  } = useTelemetry();

  const channels = activeEmergency?.channels || {
    sos: 'IDLE',
    sms: 'IDLE',
    call: 'IDLE',
    push: 'IDLE',
    buzzer: buzzerMode !== 'OFF' && buzzerEnabled ? 'ACTIVE' : 'INACTIVE',
  };

  const enabledContactsCount = contacts.filter((c) => c.enabled).length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Command Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-red-500/15 border border-red-400/40 text-red-300 text-xs font-bold uppercase tracking-wider">
              <Siren className="h-3.5 w-3.5" />
              Emergency Control Room
            </span>
            <span className="px-2.5 py-0.5 rounded-md bg-slate-800 border border-slate-700 text-slate-300 text-xs font-mono">
              {mode === 'DEMO' ? 'DEMO MODE' : 'LIVE HARDWARE MODE'}
            </span>
            <StatusBadge status={currentStatus} size="sm" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white mt-2">
            SmartSniffer 2.0 Command Center
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeEmergency && (
            <button
              onClick={() => setSosOverlayOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold animate-pulse"
            >
              <ShieldAlert className="h-4 w-4" />
              Open Full-Screen Mobile SOS
            </button>
          )}
          <button
            onClick={() => canvasRef.current?.resetCamera()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs text-slate-200"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset 3D View
          </button>
        </div>
      </div>

      {/* Top Status Grid (PPM, Device, Wi-Fi, GSM, Buzzer, Contacts) */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="glass-card rounded-2xl p-4">
          <div className="text-[11px] text-slate-400 uppercase font-medium">Current Gas</div>
          <div
            className={`text-2xl font-extrabold font-mono mt-1 ${
              currentStatus === 'DANGER'
                ? 'text-red-400'
                : currentStatus === 'WARNING'
                  ? 'text-amber-300'
                  : 'text-emerald-400'
            }`}
          >
            {currentPpm} PPM
          </div>
          <div className="mt-1.5">
            <StatusBadge status={currentStatus} size="sm" />
          </div>
        </div>

        <div className="glass-card rounded-2xl p-4">
          <div className="text-[11px] text-slate-400 uppercase font-medium flex items-center justify-between">
            <span>Device</span>
            <Cpu className="h-3.5 w-3.5 text-sky-400" />
          </div>
          <div className="text-sm font-bold text-white mt-2">
            {mode === 'DEMO' ? 'SIMULATED' : activeDevice.online ? 'ONLINE' : 'OFFLINE'}
          </div>
          <div className="text-[11px] font-mono text-slate-400 mt-1 truncate">
            {activeDevice.deviceId}
          </div>
        </div>

        <div className="glass-card rounded-2xl p-4">
          <div className="text-[11px] text-slate-400 uppercase font-medium flex items-center justify-between">
            <span>Wi-Fi Link</span>
            <Wifi className={`h-3.5 w-3.5 ${wifiEnabled ? 'text-sky-400' : 'text-slate-500'}`} />
          </div>
          <div className="text-sm font-bold text-white mt-2">
            {wifiEnabled ? (mode === 'DEMO' ? 'CONNECTED (SIM)' : activeDevice.wifiSsid || 'STANDBY') : 'DISABLED'}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">Cloud + Push Path</div>
        </div>

        <div className="glass-card rounded-2xl p-4">
          <div className="text-[11px] text-slate-400 uppercase font-medium flex items-center justify-between">
            <span>GSM SIM800L</span>
            <Radio className={`h-3.5 w-3.5 ${gsmEnabled ? 'text-fuchsia-400' : 'text-slate-500'}`} />
          </div>
          <div className="text-sm font-bold text-white mt-2">
            {!gsmEnabled
              ? 'DISABLED'
              : currentStatus === 'DANGER'
                ? 'TX ACTIVE'
                : 'REGISTERED'}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">Cellular Backup</div>
        </div>

        <div className="glass-card rounded-2xl p-4">
          <div className="text-[11px] text-slate-400 uppercase font-medium flex items-center justify-between">
            <span>5V Buzzer</span>
            <Volume2 className="h-3.5 w-3.5 text-amber-400" />
          </div>
          <div className="text-sm font-bold font-mono text-white mt-2">
            {buzzerEnabled ? buzzerMode : 'DISABLED'}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">Pin {pinConfig.buzzerPin}</div>
        </div>

        <div className="glass-card rounded-2xl p-4">
          <div className="text-[11px] text-slate-400 uppercase font-medium flex items-center justify-between">
            <span>Contacts</span>
            <Users className="h-3.5 w-3.5 text-emerald-400" />
          </div>
          <div className="text-sm font-bold text-white mt-2">
            {enabledContactsCount > 0 ? `${enabledContactsCount} Active` : 'Demo Receiver'}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">Masked in UI</div>
        </div>
      </div>

      {/* Parallel Emergency Channel Delivery Statuses */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {[
          { key: 'SOS', status: channels.sos, icon: Siren, sub: activeEmergency?.eventId || 'Standby' },
          { key: 'SMS', status: channels.sms, icon: MessageSquare, sub: gsmEnabled ? 'SIM800L / Cloud' : 'Cloud Only' },
          { key: 'CALL', status: channels.call, icon: PhoneCall, sub: callStage !== 'IDLE' ? callStage : 'Standby' },
          { key: 'PUSH', status: channels.push, icon: Bell, sub: 'PWA / Web Push' },
          { key: 'BUZZER', status: channels.buzzer, icon: Volume2, sub: buzzerMode },
        ].map(({ key, status, icon: Icon, sub }, idx) => (
          <div
            key={key}
            className={`glass-card rounded-2xl p-3.5 sm:p-4 flex flex-col justify-between gap-2 ${
              idx === 4 ? 'col-span-2 sm:col-span-1' : ''
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                <Icon className="h-4 w-4 text-sky-400" />
                {key}
              </span>
              <span
                className={`px-2 py-0.5 rounded-md border text-[10px] font-mono font-bold ${statusPillClass(
                  status
                )}`}
              >
                {status}
              </span>
            </div>
            <div className="text-[11px] font-mono text-slate-400 truncate">{sub}</div>
          </div>
        ))}
      </div>

      {/* Emergency Simulation Controls */}
      <SimulationPanel showChannelToggles />

      {/* Live 3D Circuit + Live Emergency Activity Timeline */}
      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 rounded-3xl overflow-hidden border border-slate-700/60 bg-[#060b17] shadow-2xl">
          <div className="px-4 py-3 border-b border-slate-800 bg-slate-950/80 flex items-center justify-between">
            <span className="text-xs font-bold text-white">
              Live 3D Hardware Digital Twin (ESP8266 + MQ-6 + Buzzer + LCD + SIM800L GSM)
            </span>
            <span className="text-[11px] font-mono text-slate-400">
              {currentStatus === 'DANGER' ? 'EMERGENCY ANIMATION ACTIVE' : 'Interactive Orbit'}
            </span>
          </div>
          <div className="h-[310px] sm:h-[400px] lg:h-[430px] w-full touch-none">
            <CircuitLabCanvas
              ref={canvasRef}
              selectedId={selectedId}
              hoveredId={hoveredId}
              onSelect={setSelectedId}
              onHover={setHoveredId}
              exploded={false}
              showWires={true}
              showLabels={typeof window !== 'undefined' ? window.innerWidth >= 640 : true}
              showWireLabels={false}
              pinConfig={pinConfig}
              ppm={currentPpm}
              status={currentStatus}
              buzzerMode={buzzerMode}
              wifiEnabled={wifiEnabled}
              gsmEnabled={gsmEnabled}
              buzzerEnabled={buzzerEnabled}
              lcdEnabled={lcdEnabled}
            />
          </div>
        </div>

        {/* Live Emergency Activity Timeline */}
        <div className="lg:col-span-4 glass-card rounded-3xl p-5 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Clock className="h-4 w-4 text-sky-400" />
              Live Emergency Activity Timeline
            </h2>
            <span className="text-[11px] font-mono text-slate-400">
              {emergencyTimeline.length} events
            </span>
          </div>

          {emergencyTimeline.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-10 text-xs text-slate-400 border border-dashed border-slate-800 rounded-2xl p-4">
              <Siren className="h-7 w-7 text-slate-600 mb-2" />
              Press <strong>Trigger DANGER</strong> or move the gas slider above <strong>400 PPM</strong> to watch the parallel emergency timeline execute in real time.
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
              {emergencyTimeline.map((entry) => (
                <div
                  key={entry.id}
                  className={`rounded-xl border px-3 py-2.5 text-xs ${
                    entry.level === 'danger'
                      ? 'bg-red-950/50 border-red-500/40 text-red-100'
                      : entry.level === 'warning'
                        ? 'bg-amber-950/40 border-amber-500/35 text-amber-100'
                        : entry.level === 'success'
                          ? 'bg-emerald-950/40 border-emerald-500/35 text-emerald-100'
                          : 'bg-slate-900/80 border-slate-800 text-slate-200'
                  }`}
                >
                  <div className="font-mono text-[10px] text-slate-400">
                    {new Date(entry.time).toLocaleTimeString()}
                  </div>
                  <div className="mt-0.5 leading-snug">{entry.message}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Clear Emergency Safety Instructions */}
      <div className="rounded-2xl border border-amber-500/35 bg-amber-500/10 p-4 flex items-start gap-3 text-xs text-amber-100">
        <AlertTriangle className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
        <div>
          <strong className="text-amber-300">Safety & Prototype Notice:</strong> During a real
          suspected LPG leak, avoid flames, sparks, and electrical switches, do not approach the
          leaking cylinder or operate electrical equipment near the leak, leave the affected area
          immediately, and contact your gas emergency service from a safe location. SmartSniffer
          is a demonstration prototype and is not a replacement for certified LPG safety equipment.
        </div>
      </div>
    </div>
  );
}
