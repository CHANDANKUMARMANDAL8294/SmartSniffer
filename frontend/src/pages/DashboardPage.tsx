import { Link } from 'react-router-dom';
import {
  Activity,
  Bell,
  Clock,
  Cpu,
  Radio,
  ShieldAlert,
  ShieldCheck,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
  AlertTriangle,
  ArrowUpRight,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceLine,
} from 'recharts';
import { useTelemetry } from '../context/TelemetryContext';
import { StatusBadge } from '../components/StatusBadge';
import { SimulationPanel } from '../components/SimulationPanel';

export function DashboardPage() {
  const {
    mode,
    setMode,
    currentPpm,
    currentStatus,
    buzzerMode,
    buzzerMuted,
    toggleBuzzerMute,
    lastUpdated,
    readings,
    alerts,
    activeDevice,
    acknowledgeAlert,
  } = useTelemetry();

  const chartData = readings.slice(-30).map((r) => ({
    time: new Date(r.timestamp).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }),
    ppm: r.ppm,
  }));

  const isHardwareOnline = mode === 'DEMO' ? true : activeDevice.online;
  const wifiConnected = mode === 'DEMO' ? true : Boolean(activeDevice.online && activeDevice.wifiSsid);
  const wifiLabel =
    mode === 'DEMO'
      ? 'SmartSniffer-Lab-WiFi (Sim)'
      : activeDevice.online && activeDevice.wifiSsid
        ? `${activeDevice.wifiSsid} (${activeDevice.rssi ?? '--'} dBm)`
        : 'Disconnected';

  const formattedUpdated = lastUpdated
    ? new Date(lastUpdated).toLocaleTimeString()
    : 'Awaiting telemetry';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* DANGER / WARNING Top Emergency Banner */}
      {currentStatus === 'DANGER' && (
        <div className="rounded-2xl bg-red-500/20 border-2 border-red-500 p-4 flex flex-wrap items-center justify-between gap-4 animate-pulse">
          <div className="flex items-center gap-3">
            <ShieldAlert className="h-7 w-7 text-red-400 shrink-0" />
            <div>
              <div className="text-sm font-extrabold uppercase tracking-wider text-red-200">
                EMERGENCY DANGER ALERT — {currentPpm} PPM LPG DETECTED
              </div>
              <p className="text-xs text-red-100/90 mt-0.5">
                {mode === 'DEMO' ? 'SIMULATION MODE: ' : ''}
                Continuous buzzer active. Ventilate area immediately and inspect LPG source.
              </p>
            </div>
          </div>
          <button
            onClick={toggleBuzzerMute}
            className="px-4 py-2 rounded-xl bg-red-950/80 hover:bg-red-900 border border-red-400/50 text-xs font-bold text-white"
          >
            {buzzerMuted ? 'Unmute Alarm Audio' : 'Mute Alarm Audio'}
          </button>
        </div>
      )}

      {currentStatus === 'WARNING' && (
        <div className="rounded-2xl bg-amber-500/15 border border-amber-500/50 p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <AlertTriangle className="h-6 w-6 text-amber-400 shrink-0" />
            <div>
              <div className="text-sm font-bold uppercase tracking-wider text-amber-200">
                WARNING: Elevated Gas Concentration ({currentPpm} PPM)
              </div>
              <p className="text-xs text-amber-100/80 mt-0.5">
                {mode === 'DEMO' ? 'SIMULATION MODE: ' : ''}
                Intermittent piezo buzzer active. Threshold range: 200–399 PPM.
              </p>
            </div>
          </div>
          <Link
            to="/monitoring"
            className="px-3.5 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-xs font-semibold text-amber-200"
          >
            Inspect Live Chart
          </Link>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono uppercase tracking-widest text-sky-400">
              Control Center
            </span>
            <span
              className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                mode === 'DEMO'
                  ? 'bg-sky-500/15 text-sky-300 border border-sky-400/35'
                  : 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/35'
              }`}
            >
              {mode === 'DEMO' ? 'DEMO / SIMULATION MODE' : 'REAL HARDWARE MODE'}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white mt-1">
            SmartSniffer System Overview
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setMode(mode === 'DEMO' ? 'HARDWARE' : 'DEMO')}
            className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 transition"
          >
            Switch to {mode === 'DEMO' ? 'Real Hardware Mode' : 'Demo Simulation Mode'}
          </button>
          <Link
            to="/emergency-room"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-500/20 hover:bg-red-500/30 border border-red-400/45 text-red-200 text-xs font-bold transition"
          >
            <ShieldAlert className="h-3.5 w-3.5" />
            Emergency Room
          </Link>
          <Link
            to="/circuit-lab"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold transition"
          >
            <Cpu className="h-3.5 w-3.5" />
            3D Circuit Lab
          </Link>
        </div>
      </div>

      {/* 6 Required Dashboard Cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* 1. Current Gas Level (PPM) */}
        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs uppercase tracking-wider font-medium">
            <span>Current Gas Level</span>
            <Activity className="h-4 w-4 text-sky-400" />
          </div>
          <div className="flex items-baseline gap-2 mt-3">
            <span
              className={`text-4xl font-extrabold font-mono ${
                currentStatus === 'DANGER'
                  ? 'text-red-400'
                  : currentStatus === 'WARNING'
                    ? 'text-amber-300'
                    : 'text-emerald-400'
              }`}
            >
              {mode === 'HARDWARE' && !readings.length ? '--' : currentPpm}
            </span>
            <span className="text-sm font-mono text-slate-400">PPM</span>
          </div>
          <div className="text-xs text-slate-400 mt-2">
            MQ-6 Analog Sensor ({activeDevice.pinConfig.mq6Analog})
          </div>
        </div>

        {/* 2. Current Safety Status */}
        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs uppercase tracking-wider font-medium">
            <span>Current Safety Status</span>
            {currentStatus === 'SAFE' ? (
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
            ) : (
              <ShieldAlert className="h-4 w-4 text-red-400" />
            )}
          </div>
          <div className="mt-3">
            <StatusBadge status={currentStatus} size="lg" />
          </div>
          <div className="text-xs text-slate-400 mt-3">
            {currentStatus === 'SAFE'
              ? 'Within safe baseline (0–199 PPM)'
              : currentStatus === 'WARNING'
                ? 'Elevated threshold (200–399 PPM)'
                : 'Critical leakage level (400+ PPM)'}
          </div>
        </div>

        {/* 3. Wi-Fi Connection Status */}
        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs uppercase tracking-wider font-medium">
            <span>Wi-Fi Connection Status</span>
            {wifiConnected ? (
              <Wifi className="h-4 w-4 text-sky-400" />
            ) : (
              <WifiOff className="h-4 w-4 text-slate-500" />
            )}
          </div>
          <div className="mt-3 text-lg font-bold text-white truncate">{wifiLabel}</div>
          <div className="text-xs text-slate-400 mt-2">
            {mode === 'DEMO'
              ? 'Simulated 802.11n station link'
              : wifiConnected
                ? 'ESP8266 connected to WLAN'
                : 'No active ESP8266 Wi-Fi telemetry'}
          </div>
        </div>

        {/* 4. Device Online / Offline */}
        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs uppercase tracking-wider font-medium">
            <span>Device Online / Offline</span>
            <Radio
              className={`h-4 w-4 ${isHardwareOnline ? 'text-emerald-400' : 'text-slate-500'}`}
            />
          </div>
          <div className="mt-3 flex items-center gap-2.5">
            <span
              className={`h-3 w-3 rounded-full ${
                mode === 'DEMO'
                  ? 'bg-sky-400 animate-pulse'
                  : isHardwareOnline
                    ? 'bg-emerald-400 animate-pulse'
                    : 'bg-red-500'
              }`}
            />
            <span className="text-xl font-bold text-white">
              {mode === 'DEMO' ? 'SIMULATED ONLINE' : isHardwareOnline ? 'ONLINE' : 'OFFLINE'}
            </span>
          </div>
          <div className="text-xs font-mono text-slate-400 mt-2">
            ID: {activeDevice.deviceId}
          </div>
        </div>

        {/* 5. Last Updated */}
        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs uppercase tracking-wider font-medium">
            <span>Last Updated</span>
            <Clock className="h-4 w-4 text-sky-400" />
          </div>
          <div className="mt-3 text-xl font-bold font-mono text-white">{formattedUpdated}</div>
          <div className="text-xs text-slate-400 mt-2">
            {mode === 'DEMO'
              ? 'Simulation sample interval: 1.4s'
              : 'Updates immediately on hardware POST'}
          </div>
        </div>

        {/* 6. Buzzer Status */}
        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs uppercase tracking-wider font-medium">
            <span>Buzzer Status</span>
            {buzzerMuted ? (
              <VolumeX className="h-4 w-4 text-slate-400" />
            ) : (
              <Volume2
                className={`h-4 w-4 ${
                  buzzerMode === 'CONTINUOUS'
                    ? 'text-red-400 animate-bounce'
                    : buzzerMode === 'INTERMITTENT'
                      ? 'text-amber-400'
                      : 'text-slate-400'
                }`}
              />
            )}
          </div>
          <div className="mt-3 flex items-center justify-between gap-2">
            <span className="text-xl font-bold font-mono text-white">{buzzerMode}</span>
            <button
              onClick={toggleBuzzerMute}
              className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200"
            >
              {buzzerMuted ? 'Unmute' : 'Mute'}
            </button>
          </div>
          <div className="text-xs text-slate-400 mt-2">
            5V Active Buzzer on {activeDevice.pinConfig.buzzerPin}
          </div>
        </div>
      </div>

      {/* Simulation Controls */}
      <SimulationPanel />

      {/* Chart + Virtual 16x2 LCD + Recent Alerts */}
      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 glass-card rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-white">Real-Time LPG Trend (PPM)</h2>
              <p className="text-xs text-slate-400">
                Latest {chartData.length} readings ({mode === 'DEMO' ? 'Simulation' : 'Hardware'})
              </p>
            </div>
            <Link
              to="/monitoring"
              className="inline-flex items-center gap-1 text-xs font-semibold text-sky-400 hover:text-sky-300"
            >
              Full Live Monitor <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {chartData.length === 0 ? (
            <div className="h-64 flex flex-col items-center justify-center text-center border border-dashed border-slate-700 rounded-2xl p-6">
              <Radio className="h-8 w-8 text-slate-500 mb-2" />
              <div className="text-sm font-semibold text-slate-300">
                No Hardware Readings Received Yet
              </div>
              <p className="text-xs text-slate-400 mt-1 max-w-sm">
                Connect your NodeMCU ESP8266 via Device Configuration or switch to Demo Mode to test
                simulated readings.
              </p>
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="ppmGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.45} />
                      <stop offset="95%" stopColor="#38bdf8" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="time" stroke="#64748b" fontSize={11} tickLine={false} />
                  <YAxis stroke="#64748b" fontSize={11} tickLine={false} domain={[0, 'auto']} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      borderColor: '#334155',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                  />
                  <ReferenceLine y={200} stroke="#f59e0b" strokeDasharray="4 4" />
                  <ReferenceLine y={400} stroke="#ef4444" strokeDasharray="4 4" />
                  <Area
                    type="monotone"
                    dataKey="ppm"
                    stroke="#38bdf8"
                    strokeWidth={2.5}
                    fill="url(#ppmGrad)"
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Virtual I2C LCD + Alerts */}
        <div className="lg:col-span-5 space-y-5">
          {/* I2C 16x2 LCD Mirror */}
          <div className="glass-card rounded-2xl p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold text-white">I2C LCD Display Output</h2>
              <span className="text-[11px] font-mono text-slate-400">
                SDA:{activeDevice.pinConfig.lcdSda} • SCL:{activeDevice.pinConfig.lcdScl}
              </span>
            </div>
            <div
              className={`rounded-xl p-4 font-mono border-4 border-slate-800 shadow-inner transition-colors ${
                currentStatus === 'DANGER'
                  ? 'bg-red-950 text-red-200'
                  : currentStatus === 'WARNING'
                    ? 'bg-amber-950 text-amber-200'
                    : 'bg-lime-950 text-lime-200'
              }`}
            >
              <div className="text-sm font-bold tracking-widest">SMARTSNIFFER 2.0</div>
              <div className="text-sm font-bold tracking-wider mt-1">
                GAS: {String(currentPpm).padStart(3, ' ')} PPM
              </div>
              <div className="text-sm font-bold tracking-wider mt-0.5">
                {currentStatus === 'DANGER'
                  ? 'GAS LEAKAGE DETECTED'
                  : currentStatus === 'WARNING'
                    ? 'GAS WARNING'
                    : 'STATUS: SAFE'}
              </div>
            </div>
          </div>

          {/* Recent Alerts */}
          <div className="glass-card rounded-2xl p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <Bell className="h-4 w-4 text-sky-400" />
                Recent Alerts
              </h2>
              <Link to="/settings" className="text-xs text-sky-400 hover:text-sky-300">
                Alert Settings
              </Link>
            </div>
            {alerts.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">
                No warning or danger events recorded yet.
              </p>
            ) : (
              <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
                {alerts.slice(0, 5).map((a) => (
                  <div
                    key={a.id}
                    className="rounded-xl bg-slate-900/80 border border-slate-800 p-2.5 flex items-start justify-between gap-2 text-xs"
                  >
                    <div>
                      <span
                        className={`font-bold ${
                          a.level === 'DANGER' ? 'text-red-400' : 'text-amber-300'
                        }`}
                      >
                        {a.level}
                      </span>{' '}
                      <span className="text-slate-200">{a.message}</span>
                      <div className="text-[10px] font-mono text-slate-500 mt-0.5">
                        {new Date(a.timestamp).toLocaleString()}
                      </div>
                    </div>
                    {!a.acknowledged && (
                      <button
                        onClick={() => acknowledgeAlert(a.id)}
                        className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[10px] text-slate-300 shrink-0"
                      >
                        Ack
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
