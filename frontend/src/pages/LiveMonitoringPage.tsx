import { useMemo, useState } from 'react';
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  Minus,
  Radio,
  TrendingUp,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from 'recharts';
import { useTelemetry } from '../context/TelemetryContext';
import type { TimeRange } from '../types';
import { StatusBadge } from '../components/StatusBadge';
import { SimulationPanel } from '../components/SimulationPanel';

const TIME_RANGES: Array<{ value: TimeRange; label: string; ms: number }> = [
  { value: '1m', label: '1 Minute', ms: 60 * 1000 },
  { value: '5m', label: '5 Minutes', ms: 5 * 60 * 1000 },
  { value: '15m', label: '15 Minutes', ms: 15 * 60 * 1000 },
  { value: '1h', label: '1 Hour', ms: 60 * 60 * 1000 },
  { value: '24h', label: '24 Hours', ms: 24 * 60 * 60 * 1000 },
];

export function LiveMonitoringPage() {
  const { readings, currentPpm, currentStatus, mode } = useTelemetry();
  const [range, setRange] = useState<TimeRange>('5m');

  const filteredReadings = useMemo(() => {
    const selected = TIME_RANGES.find((r) => r.value === range)!;
    const cutoff = Date.now() - selected.ms;
    return readings.filter((r) => new Date(r.timestamp).getTime() >= cutoff);
  }, [readings, range]);

  const stats = useMemo(() => {
    if (filteredReadings.length === 0) {
      return { min: 0, max: 0, avg: 0, trend: 'Stable' as 'Rising' | 'Falling' | 'Stable' };
    }
    const vals = filteredReadings.map((r) => r.ppm);
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const avg = Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);

    let trend: 'Rising' | 'Falling' | 'Stable' = 'Stable';
    if (vals.length >= 2) {
      const prev = vals[vals.length - 2];
      const latest = vals[vals.length - 1];
      if (latest - prev >= 5) trend = 'Rising';
      else if (prev - latest >= 5) trend = 'Falling';
    }
    return { min, max, avg, trend };
  }, [filteredReadings]);

  const chartData = useMemo(
    () =>
      filteredReadings.map((r) => ({
        time:
          range === '24h' || range === '1h'
            ? new Date(r.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            : new Date(r.timestamp).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
              }),
        ppm: r.ppm,
        status: r.status,
      })),
    [filteredReadings, range]
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono uppercase tracking-widest text-sky-400">
              Live Telemetry Stream
            </span>
            <span className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-[11px] font-mono text-slate-300">
              {mode === 'DEMO' ? 'SIMULATION MODE' : 'REAL HARDWARE MODE'}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white mt-1">
            Live Gas Concentration Monitoring
          </h1>
        </div>

        {/* Time Range Selector */}
        <div className="flex flex-wrap items-center gap-1.5 bg-slate-900/90 border border-slate-800 p-1 rounded-2xl">
          {TIME_RANGES.map((r) => (
            <button
              key={r.value}
              onClick={() => setRange(r.value)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                range === r.value
                  ? 'bg-sky-500 text-slate-950 shadow'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="glass-card rounded-2xl p-4">
          <div className="text-xs text-slate-400">Current Sensor Value</div>
          <div className="flex items-center justify-between mt-2">
            <span className="text-2xl font-bold font-mono text-white">{currentPpm} PPM</span>
            <StatusBadge status={currentStatus} size="sm" />
          </div>
        </div>

        <div className="glass-card rounded-2xl p-4">
          <div className="text-xs text-slate-400">Maximum Recorded ({range})</div>
          <div className="text-2xl font-bold font-mono text-red-400 mt-2">{stats.max} PPM</div>
        </div>

        <div className="glass-card rounded-2xl p-4">
          <div className="text-xs text-slate-400">Minimum Recorded ({range})</div>
          <div className="text-2xl font-bold font-mono text-emerald-400 mt-2">{stats.min} PPM</div>
        </div>

        <div className="glass-card rounded-2xl p-4">
          <div className="text-xs text-slate-400">Window Average</div>
          <div className="text-2xl font-bold font-mono text-sky-300 mt-2">{stats.avg} PPM</div>
        </div>

        <div className="glass-card rounded-2xl p-4">
          <div className="text-xs text-slate-400">Gas Level Trend</div>
          <div className="flex items-center gap-2 mt-2 text-xl font-bold text-white">
            {stats.trend === 'Rising' ? (
              <ArrowUpRight className="h-5 w-5 text-red-400" />
            ) : stats.trend === 'Falling' ? (
              <ArrowDownRight className="h-5 w-5 text-emerald-400" />
            ) : (
              <Minus className="h-5 w-5 text-sky-400" />
            )}
            {stats.trend}
          </div>
        </div>
      </div>

      {/* Interactive Simulation Controls */}
      <SimulationPanel compact />

      {/* Main Live Chart */}
      <div className="glass-card rounded-2xl p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-sky-400" />
            <h2 className="text-base font-bold text-white">
              Real-Time PPM Time-Series ({chartData.length} samples)
            </h2>
          </div>
          <div className="flex items-center gap-4 text-[11px] font-mono">
            <span className="text-amber-400">--- 200 PPM Warning</span>
            <span className="text-red-400">--- 400 PPM Danger</span>
          </div>
        </div>

        {chartData.length === 0 ? (
          <div className="h-80 flex flex-col items-center justify-center text-center border border-dashed border-slate-700 rounded-2xl p-6">
            <Radio className="h-9 w-9 text-slate-500 mb-3" />
            <h3 className="text-base font-semibold text-white">
              No Telemetry Data in Selected Time Window
            </h3>
            <p className="text-xs text-slate-400 mt-1 max-w-md">
              {mode === 'HARDWARE'
                ? 'Waiting for real ESP8266 POST /api/telemetry readings. No synthetic hardware data is generated.'
                : 'Adjust the simulation slider or wait a few seconds for readings to populate.'}
            </p>
          </div>
        ) : (
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="time" stroke="#64748b" fontSize={11} minTickGap={24} />
                <YAxis stroke="#64748b" fontSize={11} domain={[0, (max: number) => Math.max(450, max + 40)]} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                />
                <ReferenceLine y={200} stroke="#f59e0b" strokeDasharray="5 5" />
                <ReferenceLine y={400} stroke="#ef4444" strokeDasharray="5 5" />
                <Line
                  type="monotone"
                  dataKey="ppm"
                  stroke="#38bdf8"
                  strokeWidth={2.5}
                  dot={false}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Historical Readings Table */}
      <div className="glass-card rounded-2xl p-5">
        <div className="flex items-center gap-2 mb-4">
          <Activity className="h-4 w-4 text-sky-400" />
          <h2 className="text-base font-bold text-white">Recent Sensor Reading Log</h2>
        </div>

        {filteredReadings.length === 0 ? (
          <p className="text-xs text-slate-400 py-6 text-center">No readings available.</p>
        ) : (
          <>
            {/* Mobile Card List */}
            <div className="sm:hidden space-y-2.5">
              {[...filteredReadings]
                .reverse()
                .slice(0, 10)
                .map((r) => (
                  <div
                    key={r.id}
                    className="rounded-xl bg-slate-900/75 border border-slate-800 p-3 flex items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <div className="font-mono font-bold text-white">{r.ppm} PPM</div>
                      <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                        {new Date(r.timestamp).toLocaleTimeString()} • {r.buzzerMode}
                      </div>
                    </div>
                    <div className="text-right space-y-1">
                      <StatusBadge status={r.status} size="sm" />
                      <div className="text-[10px] font-mono uppercase text-sky-300">{r.source}</div>
                    </div>
                  </div>
                ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 uppercase font-mono text-[11px]">
                    <th className="py-2.5 pr-4">Timestamp</th>
                    <th className="py-2.5 pr-4">Device ID</th>
                    <th className="py-2.5 pr-4">Concentration</th>
                    <th className="py-2.5 pr-4">Status</th>
                    <th className="py-2.5 pr-4">Buzzer</th>
                    <th className="py-2.5">Source</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {[...filteredReadings]
                    .reverse()
                    .slice(0, 15)
                    .map((r) => (
                      <tr key={r.id} className="hover:bg-slate-800/35">
                        <td className="py-2.5 pr-4 font-mono text-slate-300">
                          {new Date(r.timestamp).toLocaleTimeString()}
                        </td>
                        <td className="py-2.5 pr-4 font-mono text-slate-300">{r.deviceId}</td>
                        <td className="py-2.5 pr-4 font-mono font-bold text-white">{r.ppm} PPM</td>
                        <td className="py-2.5 pr-4">
                          <StatusBadge status={r.status} size="sm" />
                        </td>
                        <td className="py-2.5 pr-4 font-mono text-slate-300">{r.buzzerMode}</td>
                        <td className="py-2.5 font-mono uppercase text-[10px] text-sky-300">
                          {r.source}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
