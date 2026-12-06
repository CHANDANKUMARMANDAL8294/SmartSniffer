import {
  AlertTriangle,
  BellRing,
  CheckCircle2,
  MapPin,
  MessageSquare,
  PhoneCall,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Siren,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useTelemetry } from '../context/TelemetryContext';

function channelBadge(status: string) {
  if (status === 'SENT' || status === 'CONNECTED' || status === 'DELIVERED' || status === 'ACTIVE') {
    return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40';
  }
  if (status === 'PENDING') {
    return 'bg-amber-500/20 text-amber-300 border-amber-500/40';
  }
  if (status === 'DISABLED' || status === 'INACTIVE') {
    return 'bg-slate-800 text-slate-400 border-slate-700';
  }
  return 'bg-red-500/20 text-red-300 border-red-500/50';
}

export function MobileSosOverlay() {
  const {
    mode,
    currentPpm,
    currentStatus,
    activeEmergency,
    sosOverlayOpen,
    setSosOverlayOpen,
    callStage,
    contacts,
    locationLabel,
    locationPermissionGranted,
    buzzerMuted,
    toggleBuzzerMute,
    retryFailedChannels,
    resetEmergencyDemo,
  } = useTelemetry();

  // Floating reopen pill when DANGER is active but user minimized the full-screen SOS view
  if (currentStatus === 'DANGER' && activeEmergency && !sosOverlayOpen) {
    return (
      <button
        onClick={() => setSosOverlayOpen(true)}
        className="fixed bottom-20 lg:bottom-5 left-3 sm:left-5 z-50 inline-flex items-center gap-2 px-3.5 py-2.5 rounded-2xl bg-red-600 hover:bg-red-500 text-white font-bold text-xs shadow-2xl shadow-red-900/70 border border-red-300/60 animate-bounce"
      >
        <Siren className="h-4 w-4" />
        OPEN SOS ({currentPpm} PPM)
      </button>
    );
  }

  if (!sosOverlayOpen || !activeEmergency) return null;

  const detectedTime = new Date(activeEmergency.startedAt).toLocaleTimeString();
  const enabledContacts = contacts.filter((c) => c.enabled);

  const callStatusLabel: Record<typeof callStage, string> = {
    IDLE: 'Call standby',
    DIALING: 'Calling emergency contact...',
    RINGING: 'Ringing...',
    CONNECTED: 'Call connected (simulation)',
    VOICE_PLAYING: 'Voice message playing (simulation)',
    COMPLETED: 'Call completed',
    FAILED: 'Call delivery failed',
  };

  return (
    <div className="fixed inset-0 z-50 bg-red-950/95 backdrop-blur-2xl overflow-y-auto p-3 sm:p-6 pb-20 sm:pb-6">
      <div className="max-w-5xl mx-auto space-y-4 sm:space-y-5">
        {/* Top Mobile Emergency Header */}
        <div className="rounded-3xl border-2 border-red-500/80 bg-[#140509]/90 p-5 sm:p-6 shadow-2xl shadow-red-950/80">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="h-12 w-12 rounded-2xl bg-red-500/25 border border-red-400/60 flex items-center justify-center text-red-300 animate-pulse shrink-0">
                <ShieldAlert className="h-7 w-7" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-red-500 text-white text-[11px] font-extrabold uppercase tracking-wider">
                    {mode === 'DEMO' ? 'SIMULATION EMERGENCY' : 'LIVE HARDWARE EMERGENCY'}
                  </span>
                  <span className="text-xs font-mono text-red-200">
                    Event ID: {activeEmergency.eventId}
                  </span>
                </div>
                <h1 className="text-xl sm:text-3xl font-extrabold text-white tracking-tight mt-1.5">
                  EMERGENCY! LPG GAS LEAKAGE DETECTED
                </h1>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 mt-2 text-xs text-red-100/90 font-mono">
                  <span>
                    Gas Level: <strong className="text-white text-sm">{currentPpm} PPM</strong>
                  </span>
                  <span>Status: DANGER</span>
                  <span>Device: {activeEmergency.deviceId}</span>
                  <span>Detected: {detectedTime}</span>
                  {locationPermissionGranted && locationLabel.trim() && (
                    <span className="inline-flex items-center gap-1 text-amber-200">
                      <MapPin className="h-3.5 w-3.5" /> {locationLabel}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={toggleBuzzerMute}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-black/45 hover:bg-black/70 border border-red-400/40 text-xs font-semibold text-white"
              >
                {buzzerMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                {buzzerMuted ? 'Unmute Audio' : 'Mute Audio'}
              </button>
              <button
                onClick={() => setSosOverlayOpen(false)}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-black/45 hover:bg-black/70 border border-white/20 text-xs font-semibold text-slate-200"
                title="Minimize SOS overlay to inspect 3D circuit & dashboard"
              >
                <X className="h-4 w-4" />
                Minimize
              </button>
            </div>
          </div>

          {/* Delivery Status Bar */}
          <div className="mt-4 pt-4 border-t border-red-500/30 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
              {(['sos', 'sms', 'call', 'push', 'buzzer'] as const).map((ch) => (
                <span
                  key={ch}
                  className={`px-2.5 py-1 rounded-lg border uppercase font-bold ${channelBadge(
                    activeEmergency.channels[ch]
                  )}`}
                >
                  {ch}: {activeEmergency.channels[ch]}
                </span>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={retryFailedChannels}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-200 text-xs font-semibold"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Retry Failed
              </button>
              <button
                onClick={resetEmergencyDemo}
                className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                RESET DEMO
              </button>
            </div>
          </div>
        </div>

        {/* Three Parallel Emergency Action Cards */}
        <div className="grid md:grid-cols-3 gap-4">
          {/* A. SOS ALERT */}
          <div className="rounded-3xl border border-red-500/60 bg-slate-950/90 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-red-400 font-bold text-sm">
                <Siren className="h-5 w-5 animate-spin" />
                A. SOS ALERT
              </div>
              <span
                className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border ${channelBadge(
                  activeEmergency.channels.sos
                )}`}
              >
                {activeEmergency.channels.sos}
              </span>
            </div>

            <div className="rounded-2xl bg-red-500/15 border border-red-500/40 p-4 text-center space-y-1.5">
              <div className="inline-flex h-12 w-12 rounded-full bg-red-500/30 border-2 border-red-400 items-center justify-center text-white font-extrabold text-sm animate-ping-slow">
                SOS
              </div>
              <div className="text-xs font-mono text-red-200">ID: {activeEmergency.eventId}</div>
              <div className="text-xs text-slate-300">
                Parallel dispatch active for {activeEmergency.deviceId}
              </div>
            </div>

            <div className="space-y-1.5 text-xs">
              <div className="text-slate-400 font-semibold uppercase text-[11px]">
                Emergency Contacts ({enabledContacts.length})
              </div>
              {enabledContacts.length === 0 ? (
                <div className="rounded-xl bg-slate-900 border border-slate-800 p-2.5 text-slate-400">
                  No personal contacts configured yet (Demo mode active). Add contacts in Settings.
                </div>
              ) : (
                enabledContacts.map((c) => (
                  <div
                    key={c.id}
                    className="rounded-xl bg-slate-900 border border-slate-800 px-3 py-2 flex items-center justify-between"
                  >
                    <span className="text-white font-medium">{c.name}</span>
                    <span className="font-mono text-slate-400">{c.maskedPhone || c.phone}</span>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* B. SMS ALERT */}
          <div className="rounded-3xl border border-amber-500/50 bg-slate-950/90 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-amber-300 font-bold text-sm">
                <MessageSquare className="h-5 w-5" />
                B. SMS ALERT
              </div>
              <span
                className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border ${channelBadge(
                  activeEmergency.channels.sms
                )}`}
              >
                {activeEmergency.channels.sms}
              </span>
            </div>

            <div className="rounded-2xl bg-slate-900 border border-slate-700 p-4 font-mono text-xs text-slate-100 whitespace-pre-line leading-relaxed shadow-inner">
              {`URGENT ALERT – SMARTSNIFFER\n\nLPG GAS LEAKAGE DETECTED!\n\nGas Level: ${currentPpm} PPM\nStatus: DANGER\nDevice: ${activeEmergency.deviceId}\nTime: ${detectedTime}\n\nPlease check the location immediately and take appropriate safety precautions.`}
            </div>

            <div className="flex items-center gap-2 text-[11px] text-slate-400">
              <BellRing className="h-3.5 w-3.5 text-amber-400 shrink-0" />
              <span>
                {mode === 'DEMO'
                  ? 'Simulated SMS preview (no real carrier SMS sent in Demo Mode).'
                  : 'Real mode routes via server-side Twilio / SIM800L backup.'}
              </span>
            </div>
          </div>

          {/* C. AUTOMATED PHONE CALL */}
          <div className="rounded-3xl border border-sky-500/50 bg-slate-950/90 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sky-300 font-bold text-sm">
                <PhoneCall className="h-5 w-5" />
                C. AUTOMATED PHONE CALL
              </div>
              <span
                className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border ${channelBadge(
                  activeEmergency.channels.call
                )}`}
              >
                {activeEmergency.channels.call}
              </span>
            </div>

            <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-white">
                  {callStatusLabel[callStage]}
                </span>
                {(callStage === 'DIALING' ||
                  callStage === 'RINGING' ||
                  callStage === 'VOICE_PLAYING') && (
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 animate-ping" />
                )}
                {callStage === 'COMPLETED' && (
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                )}
              </div>

              <div className="space-y-1.5 text-[11px] font-mono">
                {[
                  ['DIALING', 'Calling emergency contact...'],
                  ['RINGING', 'Ringing...'],
                  ['CONNECTED', 'Call connected (simulation)'],
                  ['VOICE_PLAYING', 'Voice message playing (simulation)'],
                  ['COMPLETED', 'Call completed.'],
                ].map(([stage, label]) => {
                  const order = ['DIALING', 'RINGING', 'CONNECTED', 'VOICE_PLAYING', 'COMPLETED'];
                  const currentIdx = order.indexOf(callStage);
                  const stepIdx = order.indexOf(stage);
                  const done = currentIdx >= stepIdx && currentIdx !== -1;
                  return (
                    <div
                      key={stage}
                      className={`px-2.5 py-1 rounded-lg ${
                        done ? 'bg-sky-500/15 text-sky-200' : 'text-slate-500'
                      }`}
                    >
                      {done ? '✓ ' : '○ '}
                      {label}
                    </div>
                  );
                })}
              </div>

              <p className="text-[11px] text-slate-300 italic border-t border-slate-800 pt-2.5">
                &ldquo;Emergency alert from SmartSniffer. LPG gas leakage has been detected at your
                registered location. The gas level is currently in the danger zone. Please take
                immediate safety precautions.&rdquo;
              </p>
            </div>
          </div>
        </div>

        {/* Emergency Safety Instructions */}
        <div className="rounded-2xl border border-amber-500/40 bg-amber-950/50 p-4 flex items-start gap-3 text-xs text-amber-100">
          <AlertTriangle className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="font-bold text-amber-200">
              REAL LPG LEAKAGE SAFETY INSTRUCTIONS
            </div>
            <p className="leading-relaxed">
              During a real suspected LPG leak: avoid open flames, lighters, electrical switches,
              and any ignition sources; do not approach the leaking cylinder or operate electrical
              equipment near the leak; evacuate the affected area immediately and contact your
              appropriate gas emergency service from a safe outdoor location. SmartSniffer is an
              academic prototype and is not a replacement for certified LPG safety equipment.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
