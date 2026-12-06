import { useMemo } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Calendar,
  CheckCircle2,
  Flame,
  Radio,
  ShieldAlert,
  Siren,
  TrendingUp,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { Link } from 'react-router-dom';
import { useTelemetry } from '../context/TelemetryContext';
import { StatusBadge } from '../components/StatusBadge';

export function AnalyticsPage() {
  const { mode, readings, alerts, emergencyHistory, activeDevice } = useTelemetry();

  const summary = useMemo(() => {
    const warningEvents = alerts.filter((a) => a.level === 'WARNING').length;
    const dangerEvents = Math.max(
      emergencyHistory.length,
      alerts.filter((a) => a.level === 'DANGER').length
    );
    const peakPpm = readings.length ? Math.max(...readings.map((r) => r.ppm)) : 0;
    const avgPpm = readings.length
      ? Math.round(readings.reduce((sum, r) => sum + r.ppm, 0) / readings.length)
      : 0;
    return { warningEvents, dangerEvents, peakPpm, avgPpm };
  }, [readings, alerts, emergencyHistory.length]);

  const distributionData = useMemo(() => {
    const buckets = [
      { range: '0–99', count: 0, color: '#10b981' },
      { range: '100–199', count: 0, color: '#34d399' },
      { range: '200–299', count: 0, color: '#f59e0b' },
      { range: '300–399', count: 0, color: '#fb923c' },
      { range: '400+', count: 0, color: '#ef4444' },
    ];
    readings.forEach((r) => {
      if (r.ppm < 100) buckets[0].count++;
      else if (r.ppm < 200) buckets[1].count++;
      else if (r.ppm < 300) buckets[2].count++;
      else if (r.ppm < 400) buckets[3].count++;
      else buckets[4].count++;
    });
    return buckets;
  }, [readings]);

  const channelSuccessData = useMemo(() => {
    const channels = ['sos', 'sms', 'call', 'push'] as const;
    return channels.map((ch) => {
      const relevant = emergencyHistory.filter(
        (e) => e.channels[ch] !== 'DISABLED' && e.channels[ch] !== 'IDLE'
      );
      const ok = relevant.filter((e) =>
        ['SENT', 'CONNECTED', 'DELIVERED'].includes(e.channels[ch])
      ).length;
      const rate = relevant.length ? Math.round((ok / relevant.length) * 100) : mode === 'DEMO' ? 100 : 0;
      return { channel: ch.toUpperCase(), rate };
    });
  }, [emergencyHistory, mode]);

  const uptimeData = useMemo(() => {
    const onlinePct = mode === 'DEMO' ? 99 : activeDevice.online ? 100 : 0;
    return [
      { metric: 'MCU / Sensor', pct: onlinePct },
      { metric: 'Wi-Fi Link', pct: mode === 'DEMO' ? 98 : activeDevice.online ? 100 : 0 },
      { metric: 'SIM800L GSM', pct: mode === 'DEMO' ? 96 : 0 },
    ];
  }, [mode, activeDevice.online]);

  const historicalSeries = useMemo(
    () =>
      readings.slice(-80).map((r) => ({
        time: new Date(r.timestamp).toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
        ppm: r.ppm,
      })),
    [readings]
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono uppercase tracking-widest text-sky-400">
              Historical Insights & Emergency Logs
            </span>
            <span
              className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                mode === 'DEMO'
                  ? 'bg-sky-500/15 text-sky-300 border border-sky-400/35'
                  : 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/35'
              }`}
            >
              {mode === 'DEMO' ? 'DEMO MODE SAMPLE DATA' : 'REAL HARDWARE DATA ONLY'}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white mt-1">
            Emergency History & Gas Analytics
          </h1>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Warning Events</span>
            <AlertTriangle className="h-4 w-4 text-amber-400" />
          </div>
          <div className="text-3xl font-bold font-mono text-amber-300 mt-2">
            {summary.warningEvents}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">200–399 PPM crossings</div>
        </div>

        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Emergency Events</span>
            <ShieldAlert className="h-4 w-4 text-red-400" />
          </div>
          <div className="text-3xl font-bold font-mono text-red-400 mt-2">
            {summary.dangerEvents}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">400+ PPM DANGER triggers</div>
        </div>

        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Peak Recorded PPM</span>
            <Flame className="h-4 w-4 text-orange-400" />
          </div>
          <div className="text-3xl font-bold font-mono text-white mt-2">{summary.peakPpm}</div>
          <div className="text-[11px] text-slate-400 mt-1">Across {readings.length} samples</div>
        </div>

        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Daily Average PPM</span>
            <Calendar className="h-4 w-4 text-sky-400" />
          </div>
          <div className="text-3xl font-bold font-mono text-sky-300 mt-2">{summary.avgPpm}</div>
          <div className="text-[11px] text-slate-400 mt-1">
            {mode === 'DEMO' ? 'Simulated 24h baseline + drills' : 'Hardware logged average'}
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      {readings.length === 0 ? (
        <div className="glass-card rounded-3xl p-10 text-center">
          <Radio className="h-10 w-10 text-slate-500 mx-auto mb-3" />
          <h2 className="text-lg font-bold text-white">No Real Hardware Analytics Yet</h2>
          <p className="text-sm text-slate-400 mt-2 max-w-md mx-auto">
            You are in <strong>REAL HARDWARE MODE</strong>, so sample demo charts are disabled.
          </p>
          <Link
            to="/devices"
            className="inline-flex mt-5 px-5 py-2.5 rounded-xl bg-sky-500 text-slate-950 text-xs font-bold"
          >
            Go to Device Configuration
          </Link>
        </div>
      ) : (
        <>
          <div className="grid lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 glass-card rounded-2xl p-5">
              <div className="flex items-center gap-2 mb-4">
                <TrendingUp className="h-4 w-4 text-sky-400" />
                <h2 className="text-base font-bold text-white">Historical PPM Trajectory</h2>
              </div>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={historicalSeries}>
                    <defs>
                      <linearGradient id="histGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.45} />
                        <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="time" stroke="#64748b" fontSize={11} minTickGap={24} />
                    <YAxis stroke="#64748b" fontSize={11} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        borderColor: '#334155',
                        borderRadius: '12px',
                        fontSize: '12px',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="ppm"
                      stroke="#38bdf8"
                      strokeWidth={2}
                      fill="url(#histGrad)"
                      isAnimationActive={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-5 glass-card rounded-2xl p-5">
              <div className="flex items-center gap-2 mb-4">
                <BarChart3 className="h-4 w-4 text-sky-400" />
                <h2 className="text-base font-bold text-white">PPM Concentration Distribution</h2>
              </div>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={distributionData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="range" stroke="#64748b" fontSize={11} />
                    <YAxis stroke="#64748b" fontSize={11} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        borderColor: '#334155',
                        borderRadius: '12px',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="count" radius={[8, 8, 0, 0]}>
                      {distributionData.map((entry) => (
                        <Cell key={entry.range} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Notification Success Rate & Device Uptime Charts */}
          <div className="grid md:grid-cols-2 gap-5">
            <div className="glass-card rounded-2xl p-5">
              <h2 className="text-base font-bold text-white mb-4">
                Notification Channel Success Rate (%)
              </h2>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={channelSuccessData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="channel" stroke="#64748b" fontSize={11} />
                    <YAxis stroke="#64748b" fontSize={11} domain={[0, 100]} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        borderColor: '#334155',
                        borderRadius: '12px',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="rate" fill="#10b981" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="glass-card rounded-2xl p-5">
              <h2 className="text-base font-bold text-white mb-4">
                Device & Communication Uptime (%)
              </h2>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={uptimeData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="metric" stroke="#64748b" fontSize={11} />
                    <YAxis stroke="#64748b" fontSize={11} domain={[0, 100]} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        borderColor: '#334155',
                        borderRadius: '12px',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="pct" fill="#38bdf8" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Emergency History Table */}
      <div className="glass-card rounded-2xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Siren className="h-4 w-4 text-red-400" />
            Emergency Event History ({emergencyHistory.length})
          </h2>
        </div>

        {emergencyHistory.length === 0 ? (
          <p className="text-xs text-slate-400 py-6 text-center">
            No emergency events recorded yet. Move the gas slider above 400 PPM or trigger DANGER to
            record an emergency event.
          </p>
        ) : (
          <>
            {/* Mobile Emergency Cards */}
            <div className="md:hidden space-y-3">
              {emergencyHistory.map((ev) => (
                <div
                  key={ev.id}
                  className="rounded-2xl bg-slate-900/80 border border-slate-800 p-3.5 space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-red-300">{ev.eventId}</span>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        ev.status === 'RESOLVED'
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : 'bg-red-500/20 text-red-300 animate-pulse'
                      }`}
                    >
                      {ev.status === 'RESOLVED' && <CheckCircle2 className="h-3 w-3" />}
                      {ev.status}
                    </span>
                  </div>
                  <div className="flex justify-between font-mono text-slate-300">
                    <span>Peak: <strong className="text-white">{ev.peakPpm} PPM</strong></span>
                    <span>Duration: {ev.durationSec}s</span>
                  </div>
                  <div className="text-[11px] text-slate-400 font-mono">
                    {new Date(ev.startedAt).toLocaleString()}
                  </div>
                  <div className="text-[11px] text-slate-300 truncate">
                    Contacts: {ev.maskedRecipients.join(', ')}
                  </div>
                  <div className="flex flex-wrap gap-1.5 text-[10px] font-mono pt-1">
                    <span className="px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-emerald-300">
                      SMS: {ev.channels.sms}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-sky-300">
                      CALL: {ev.channels.call}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-slate-300">
                      SOS: {ev.channels.sos} / PUSH: {ev.channels.push}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 uppercase font-mono text-[11px]">
                    <th className="py-2.5 pr-4">Event ID</th>
                    <th className="py-2.5 pr-4">Date & Time</th>
                    <th className="py-2.5 pr-4">Peak PPM</th>
                    <th className="py-2.5 pr-4">Duration</th>
                    <th className="py-2.5 pr-4">Masked Contacts</th>
                    <th className="py-2.5 pr-4">SMS Result</th>
                    <th className="py-2.5 pr-4">Call Result</th>
                    <th className="py-2.5 pr-4">SOS / Push</th>
                    <th className="py-2.5">Resolution</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {emergencyHistory.map((ev) => (
                    <tr key={ev.id} className="hover:bg-slate-800/35">
                      <td className="py-2.5 pr-4 font-mono font-bold text-red-300">{ev.eventId}</td>
                      <td className="py-2.5 pr-4 font-mono text-slate-300">
                        {new Date(ev.startedAt).toLocaleString()}
                      </td>
                      <td className="py-2.5 pr-4 font-mono font-bold text-white">{ev.peakPpm} PPM</td>
                      <td className="py-2.5 pr-4 font-mono text-slate-300">{ev.durationSec}s</td>
                      <td className="py-2.5 pr-4 text-slate-300 max-w-[200px] truncate">
                        {ev.maskedRecipients.join(', ')}
                      </td>
                      <td className="py-2.5 pr-4 font-mono text-emerald-300">{ev.channels.sms}</td>
                      <td className="py-2.5 pr-4 font-mono text-sky-300">{ev.channels.call}</td>
                      <td className="py-2.5 pr-4 font-mono text-slate-300">
                        {ev.channels.sos} / {ev.channels.push}
                      </td>
                      <td className="py-2.5">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            ev.status === 'RESOLVED'
                              ? 'bg-emerald-500/15 text-emerald-300'
                              : 'bg-red-500/20 text-red-300 animate-pulse'
                          }`}
                        >
                          {ev.status === 'RESOLVED' && <CheckCircle2 className="h-3 w-3" />}
                          {ev.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Device Activity Timeline */}
      <div className="glass-card rounded-2xl p-5">
        <h2 className="text-base font-bold text-white mb-4">Alert & Threshold Timeline</h2>
        {alerts.length === 0 ? (
          <p className="text-xs text-slate-400 py-4 text-center">
            No warning or danger timeline events recorded in this mode.
          </p>
        ) : (
          <div className="space-y-3">
            {alerts.slice(0, 10).map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-900/75 border border-slate-800 px-4 py-3 text-xs"
              >
                <div className="flex items-center gap-3">
                  <StatusBadge status={item.level} size="sm" />
                  <div>
                    <div className="text-white font-medium">{item.message}</div>
                    <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                      Device: {item.deviceId} • Source: {item.source}
                    </div>
                  </div>
                </div>
                <div className="text-[11px] font-mono text-slate-400">
                  {new Date(item.timestamp).toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
