import { useRef, useState } from 'react';
import {
  AlertTriangle,
  Box,
  Cable,
  Eye,
  EyeOff,
  Maximize2,
  Minimize2,
  RotateCcw,
  Tag,
  Cpu,
  X,
  Sliders,
} from 'lucide-react';
import {
  CircuitLabCanvas,
  type CircuitCanvasHandle,
} from '../components/three/CircuitLabCanvas';
import {
  CIRCUIT_COMPONENTS,
  CONFIGURABLE_GPIO_OPTIONS,
} from '../components/three/circuitMetadata';
import { useTelemetry } from '../context/TelemetryContext';
import type { CircuitComponentId } from '../types';
import { SimulationPanel } from '../components/SimulationPanel';
import { StatusBadge } from '../components/StatusBadge';

const WIRE_LEGEND = [
  { color: 'bg-red-500', label: 'Red = VCC (+5V / +4V GSM)' },
  { color: 'bg-slate-900 border border-slate-500', label: 'Black = GND' },
  { color: 'bg-yellow-400', label: 'Yellow = Analog (MQ-6 AOUT -> A0)' },
  { color: 'bg-emerald-500', label: 'Green = I2C SDA / LED' },
  { color: 'bg-sky-500', label: 'Blue = I2C SCL / Buzzer' },
  { color: 'bg-fuchsia-500', label: 'Magenta/Purple = SIM800L GSM UART' },
];

export function CircuitLabPage() {
  const canvasRef = useRef<CircuitCanvasHandle>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const {
    currentPpm,
    currentStatus,
    buzzerMode,
    mode,
    pinConfig,
    updatePinConfig,
    wifiEnabled,
    setWifiEnabled,
    gsmEnabled,
    setGsmEnabled,
    buzzerEnabled,
    setBuzzerEnabled,
    lcdEnabled,
    setLcdEnabled,
  } = useTelemetry();

  const [selectedId, setSelectedId] = useState<CircuitComponentId | null>('nodemcu');
  const [hoveredId, setHoveredId] = useState<CircuitComponentId | null>(null);
  const [exploded, setExploded] = useState(false);
  const [showWires, setShowWires] = useState(true);
  const [showLabels, setShowLabels] = useState(
    () => (typeof window !== 'undefined' ? window.innerWidth >= 640 : true)
  );
  const [showWireLabels, setShowWireLabels] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const selectedMeta = selectedId ? CIRCUIT_COMPONENTS[selectedId] : null;

  const toggleFullscreen = async () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      await containerRef.current.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      await document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-5">
      {/* Header & Safety Warning */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="px-2.5 py-0.5 rounded-md bg-sky-500/15 border border-sky-400/35 text-sky-300 text-xs font-bold uppercase tracking-wider">
              3D Circuit Lab
            </span>
            <span className="px-2.5 py-0.5 rounded-md bg-slate-800 border border-slate-700 text-slate-300 text-xs font-mono">
              {mode === 'DEMO' ? 'SIMULATION MODE' : 'HARDWARE MODE'}
            </span>
            <StatusBadge status={currentStatus} size="sm" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white mt-2">
            Interactive SmartSniffer ESP8266 3D Circuit
          </h1>
        </div>

        {/* Component Quick-Select Pills (horizontal scroll on mobile) */}
        <div className="w-full lg:w-auto flex overflow-x-auto no-scrollbar sm:flex-wrap gap-1.5 pb-1">
          {(Object.keys(CIRCUIT_COMPONENTS) as CircuitComponentId[]).map((id) => (
            <button
              key={id}
              onClick={() => setSelectedId(id)}
              className={`shrink-0 px-2.5 py-1.5 rounded-xl text-xs font-medium border transition ${
                selectedId === id
                  ? 'bg-sky-500 text-slate-950 border-sky-300 font-bold'
                  : 'bg-slate-900/80 text-slate-300 border-slate-700/70 hover:border-sky-400/50'
              }`}
            >
              {CIRCUIT_COMPONENTS[id].shortLabel}
            </button>
          ))}
        </div>
      </div>

      {/* Hardware Voltage Compatibility Disclaimer */}
      <div className="rounded-2xl bg-amber-500/10 border border-amber-500/35 px-4 py-3 flex items-start gap-3">
        <AlertTriangle className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
        <div className="text-xs text-amber-100/90 leading-relaxed">
          <strong className="text-amber-300">Hardware Voltage & Pin Verification Notice:</strong>{' '}
          The reference schematic connects MQ-6 <code className="text-amber-200">AOUT</code> to
          NodeMCU <code className="text-amber-200">A0</code>. Actual NodeMCU ESP8266 GPIO pins
          operate at <strong>3.3V logic</strong> (not 5V tolerant) and <code className="text-amber-200">A0</code>{' '}
          must not exceed its divider rating. Verify voltage-level shifting, resistor dividers, and
          configurable GPIO pin assignments before physical assembly.
        </div>
      </div>

      {/* Main 3D Viewport + Component Inspector */}
      <div
        ref={containerRef}
        className={`grid lg:grid-cols-12 gap-4 ${
          isFullscreen ? 'bg-[#040812] p-4 h-screen overflow-y-auto' : ''
        }`}
      >
        {/* 3D Scene Container */}
        <div
          className={`${
            selectedMeta ? 'lg:col-span-8' : 'lg:col-span-12'
          } flex flex-col rounded-3xl overflow-hidden border border-slate-700/60 bg-[#060b17] shadow-2xl`}
        >
          {/* 3D Controls Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-slate-800 bg-slate-950/80">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                onClick={() => setExploded((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                  exploded
                    ? 'bg-sky-500/20 border-sky-400/50 text-sky-300'
                    : 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white'
                }`}
              >
                <Box className="h-3.5 w-3.5" />
                {exploded ? 'Assemble View' : 'Exploded View'}
              </button>

              <button
                onClick={() => setShowWires((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                  showWires
                    ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                    : 'bg-slate-900 border-slate-700 text-slate-400'
                }`}
              >
                {showWires ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                Wires
              </button>

              <button
                onClick={() => setShowLabels((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                  showLabels
                    ? 'bg-indigo-500/15 border-indigo-400/40 text-indigo-300'
                    : 'bg-slate-900 border-slate-700 text-slate-400'
                }`}
              >
                <Tag className="h-3.5 w-3.5" />
                Part Labels
              </button>

              <button
                onClick={() => setShowWireLabels((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                  showWireLabels
                    ? 'bg-amber-500/15 border-amber-400/40 text-amber-300'
                    : 'bg-slate-900 border-slate-700 text-slate-400'
                }`}
              >
                <Cable className="h-3.5 w-3.5" />
                Wire Labels
              </button>
              <button
                onClick={() => setGsmEnabled(!gsmEnabled)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                  gsmEnabled
                    ? 'bg-fuchsia-500/15 border-fuchsia-400/45 text-fuchsia-300'
                    : 'bg-slate-900 border-slate-700 text-slate-400'
                }`}
              >
                SIM800L GSM: {gsmEnabled ? 'ON' : 'OFF'}
              </button>

              <button
                onClick={() => setWifiEnabled(!wifiEnabled)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                  wifiEnabled
                    ? 'bg-sky-500/15 border-sky-400/45 text-sky-300'
                    : 'bg-slate-900 border-slate-700 text-slate-400'
                }`}
              >
                Wi-Fi: {wifiEnabled ? 'ON' : 'OFF'}
              </button>

              <button
                onClick={() => setBuzzerEnabled(!buzzerEnabled)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                  buzzerEnabled
                    ? 'bg-amber-500/15 border-amber-400/45 text-amber-300'
                    : 'bg-slate-900 border-slate-700 text-slate-400'
                }`}
              >
                Buzzer: {buzzerEnabled ? 'ON' : 'OFF'}
              </button>

              <button
                onClick={() => setLcdEnabled(!lcdEnabled)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                  lcdEnabled
                    ? 'bg-emerald-500/15 border-emerald-400/45 text-emerald-300'
                    : 'bg-slate-900 border-slate-700 text-slate-400'
                }`}
              >
                LCD: {lcdEnabled ? 'ON' : 'OFF'}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(['iso', 'top', 'lcd', 'sensor', 'gsm'] as const).map((preset) => (
                <button
                  key={preset}
                  onClick={() => canvasRef.current?.setPresetView(preset)}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] font-mono uppercase text-slate-300 transition"
                >
                  {preset}
                </button>
              ))}
              <button
                onClick={() => canvasRef.current?.resetCamera()}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs text-slate-200 transition"
                title="Reset Camera"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
              <button
                onClick={toggleFullscreen}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs text-slate-200 transition"
                title="Toggle Fullscreen"
              >
                {isFullscreen ? (
                  <Minimize2 className="h-3.5 w-3.5" />
                ) : (
                  <Maximize2 className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
          </div>

          {/* Interactive 3D Canvas */}
          <div className="relative h-[340px] sm:h-[480px] lg:h-[540px] w-full touch-none">
            <CircuitLabCanvas
              ref={canvasRef}
              selectedId={selectedId}
              hoveredId={hoveredId}
              onSelect={setSelectedId}
              onHover={setHoveredId}
              exploded={exploded}
              showWires={showWires}
              showLabels={showLabels}
              showWireLabels={showWireLabels}
              pinConfig={pinConfig}
              ppm={currentPpm}
              status={currentStatus}
              buzzerMode={buzzerMode}
              wifiEnabled={wifiEnabled}
              gsmEnabled={gsmEnabled}
              buzzerEnabled={buzzerEnabled}
              lcdEnabled={lcdEnabled}
            />

            {/* Floating Live Telemetry Overlay */}
            <div className="absolute top-3 left-3 pointer-events-none flex flex-wrap gap-2">
              <div className="px-3 py-1.5 rounded-xl bg-slate-950/85 border border-slate-700/70 backdrop-blur-md text-xs font-mono text-slate-200">
                LCD: <span className="text-emerald-300">{currentPpm} PPM</span> •{' '}
                <span
                  className={
                    currentStatus === 'DANGER'
                      ? 'text-red-400 font-bold'
                      : currentStatus === 'WARNING'
                        ? 'text-amber-300 font-bold'
                        : 'text-emerald-400 font-bold'
                  }
                >
                  {currentStatus}
                </span>
              </div>
              <div className="px-3 py-1.5 rounded-xl bg-slate-950/85 border border-slate-700/70 backdrop-blur-md text-xs font-mono text-slate-300">
                Buzzer: <span className="text-sky-300">{buzzerMode}</span>
              </div>
            </div>

            <div className="absolute bottom-3 left-3 pointer-events-none">
              <div className="px-3 py-1 rounded-xl bg-slate-950/80 border border-slate-800 text-[10px] sm:text-[11px] text-slate-400">
                <span className="sm:hidden">1-finger: Rotate • 2-finger: Zoom/Pan • Tap part</span>
                <span className="hidden sm:inline">
                  Left-drag: Rotate • Right-drag: Pan • Scroll: Zoom • Click any component to inspect
                </span>
              </div>
            </div>
          </div>

          {/* Wire Color Legend */}
          <div className="px-4 py-2.5 border-t border-slate-800 bg-slate-950/75 flex flex-wrap items-center gap-4 text-[11px] text-slate-300">
            {WIRE_LEGEND.map((item) => (
              <div key={item.label} className="flex items-center gap-1.5">
                <span className={`h-2.5 w-5 rounded-full ${item.color}`} />
                <span>{item.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Component Inspector Side Panel */}
        {selectedMeta && (
          <aside className="lg:col-span-4 glass-card rounded-3xl p-4 sm:p-5 flex flex-col gap-4 lg:max-h-[650px] lg:overflow-y-auto">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-sky-400">
                  <Cpu className="h-3.5 w-3.5" />
                  Component Inspector
                </div>
                <h2 className="text-lg font-bold text-white mt-1">{selectedMeta.name}</h2>
                <p className="text-xs text-sky-300 font-medium">{selectedMeta.role}</p>
              </div>
              <button
                onClick={() => setSelectedId(null)}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
                aria-label="Close inspector"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">{selectedMeta.description}</p>

            {/* Technical Specs */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Technical Details
              </h3>
              <ul className="space-y-1.5">
                {selectedMeta.specs.map((s) => (
                  <li
                    key={s}
                    className="text-xs text-slate-200 bg-slate-900/70 border border-slate-800 rounded-xl px-3 py-2"
                  >
                    {s}
                  </li>
                ))}
              </ul>
            </div>

            {/* Pin Connections */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Wiring & Signal Connections
              </h3>
              <div className="space-y-2">
                {selectedMeta.connections(pinConfig).map((conn, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl bg-slate-900/80 border border-slate-800 p-2.5 text-xs"
                  >
                    <div className="flex items-center justify-between font-mono text-white">
                      <span>{conn.fromPin}</span>
                      <span className="text-slate-500">→</span>
                      <span className="text-sky-300">{conn.toTarget}</span>
                    </div>
                    <div className="flex items-center justify-between mt-1 text-[11px] text-slate-400">
                      <span>{conn.wireLabel}</span>
                      <span className="font-mono text-slate-300">{conn.wireColor}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Configurable GPIO Pin Assignment */}
            <div className="rounded-2xl bg-slate-900/90 border border-sky-500/30 p-3.5 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-sky-300">
                <Sliders className="h-3.5 w-3.5" />
                Configurable Pin Assignments
              </div>
              <p className="text-[11px] text-slate-400">
                MQ-6 Analog is fixed on <code className="text-yellow-300">A0</code>. Digital & I2C
                pins are configurable to match your physical wiring:
              </p>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <label className="space-y-1">
                  <span className="text-[11px] text-slate-400">Buzzer GPIO</span>
                  <select
                    value={pinConfig.buzzerPin}
                    onChange={(e) => updatePinConfig({ buzzerPin: e.target.value })}
                    className="w-full rounded-lg bg-slate-950 border border-slate-700 px-2 py-1.5 text-xs font-mono text-white"
                  >
                    {CONFIGURABLE_GPIO_OPTIONS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-[11px] text-slate-400">Status LED GPIO</span>
                  <select
                    value={pinConfig.statusLedPin}
                    onChange={(e) => updatePinConfig({ statusLedPin: e.target.value })}
                    className="w-full rounded-lg bg-slate-950 border border-slate-700 px-2 py-1.5 text-xs font-mono text-white"
                  >
                    {CONFIGURABLE_GPIO_OPTIONS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-[11px] text-slate-400">I2C LCD SDA</span>
                  <select
                    value={pinConfig.lcdSda}
                    onChange={(e) => updatePinConfig({ lcdSda: e.target.value })}
                    className="w-full rounded-lg bg-slate-950 border border-slate-700 px-2 py-1.5 text-xs font-mono text-white"
                  >
                    {CONFIGURABLE_GPIO_OPTIONS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-[11px] text-slate-400">I2C LCD SCL</span>
                  <select
                    value={pinConfig.lcdScl}
                    onChange={(e) => updatePinConfig({ lcdScl: e.target.value })}
                    className="w-full rounded-lg bg-slate-950 border border-slate-700 px-2 py-1.5 text-xs font-mono text-white"
                  >
                    {CONFIGURABLE_GPIO_OPTIONS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-[11px] text-slate-400">SIM800L RX (ESP TX)</span>
                  <select
                    value={pinConfig.gsmTx}
                    onChange={(e) => updatePinConfig({ gsmTx: e.target.value })}
                    className="w-full rounded-lg bg-slate-950 border border-slate-700 px-2 py-1.5 text-xs font-mono text-white"
                  >
                    {CONFIGURABLE_GPIO_OPTIONS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-[11px] text-slate-400">SIM800L TX (ESP RX)</span>
                  <select
                    value={pinConfig.gsmRx}
                    onChange={(e) => updatePinConfig({ gsmRx: e.target.value })}
                    className="w-full rounded-lg bg-slate-950 border border-slate-700 px-2 py-1.5 text-xs font-mono text-white"
                  >
                    {CONFIGURABLE_GPIO_OPTIONS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>

            {selectedMeta.safetyNote && (
              <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 p-3 text-[11px] text-amber-200 leading-relaxed">
                <strong>Safety Note:</strong> {selectedMeta.safetyNote}
              </div>
            )}
          </aside>
        )}
      </div>

      {/* Live Gas Leakage Simulation Controls directly beneath 3D Circuit */}
      <SimulationPanel showChannelToggles />
    </div>
  );
}
