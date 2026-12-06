import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Cpu,
  LayoutDashboard,
  Radio,
  ShieldAlert,
  ShieldCheck,
  Volume2,
  Wifi,
  Zap,
  CheckCircle2,
  Users,
  AlertTriangle,
} from 'lucide-react';
import { HeroCylinderScene } from '../components/three/HeroCylinderScene';
import { useTelemetry } from '../context/TelemetryContext';
import { StatusBadge } from '../components/StatusBadge';
import { SimulationPanel } from '../components/SimulationPanel';

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'MQ-6 Gas Sensing',
    desc: 'SnO2 semiconductor element continuously monitors ambient air for LPG, propane, and isobutane, outputting a proportional analog signal to NodeMCU A0.',
    icon: Radio,
    accent: 'text-amber-400 bg-amber-500/15 border-amber-500/30',
  },
  {
    step: '02',
    title: 'ESP8266 Processing',
    desc: 'NodeMCU samples ADC levels, evaluates SAFE (0–199), WARNING (200–399), and DANGER (400+ PPM) thresholds with sub-second response.',
    icon: Cpu,
    accent: 'text-sky-400 bg-sky-500/15 border-sky-500/30',
  },
  {
    step: '03',
    title: 'Local Buzzer & LCD Alert',
    desc: 'Triggers immediate intermittent or continuous 5V piezo buzzer alerts and updates the 16x2 I2C LCD locally — even offline.',
    icon: Volume2,
    accent: 'text-red-400 bg-red-500/15 border-red-500/30',
  },
  {
    step: '04',
    title: 'Real-Time Cloud Telemetry',
    desc: 'Streams live PPM readings via Wi-Fi & WebSocket to the SmartSniffer Dashboard with instant notifications and historical analytics.',
    icon: Wifi,
    accent: 'text-emerald-400 bg-emerald-500/15 border-emerald-500/30',
  },
];

const HARDWARE_CARDS = [
  {
    name: 'NodeMCU ESP8266',
    role: 'Wi-Fi Microcontroller (ESP-12E)',
    detail: '3.3V RISC MCU with 10-bit ADC (A0), I2C GPIO, and integrated 2.4 GHz 802.11 b/g/n Wi-Fi transceiver.',
  },
  {
    name: 'MQ-6 LPG Gas Sensor',
    role: 'Chemiresistive Gas Module',
    detail: 'High sensitivity to LPG, isobutane, and propane with 5V heater and analog AOUT connected to ESP8266 A0.',
  },
  {
    name: '5V Active Buzzer',
    role: 'Audible Alarm Transducer',
    detail: '85 dB piezo buzzer driven via digital GPIO for intermittent WARNING pulses and continuous DANGER alarms.',
  },
  {
    name: '16x2 I2C LCD Display',
    role: 'Local Status Readout',
    detail: 'PCF8574 I2C display showing SMARTSNIFFER brand, live GAS PPM value, and SAFE/WARNING/DANGER status.',
  },
  {
    name: '5V Power Supply',
    role: 'Regulated DC Rail',
    detail: 'Provides clean 5V DC power for MQ-6 heater current, LCD backlight, buzzer, and NodeMCU VIN.',
  },
  {
    name: 'Breadboard & Jumpers',
    role: 'Prototyping Interconnect',
    detail: '400-point bus with color-coded wiring (Red VCC, Black GND, Yellow Analog, Blue/Green Digital & I2C).',
  },
];

const TECH_SPECS = [
  ['Microcontroller', 'NodeMCU ESP8266 (ESP-12E, 80 MHz, 3.3V logic)'],
  ['Gas Sensor', 'MQ-6 LPG / Propane / Isobutane (AOUT -> A0)'],
  ['SAFE Threshold', '0 – 199 PPM (Green Status, Buzzer OFF)'],
  ['WARNING Threshold', '200 – 399 PPM (Amber Alert, Intermittent Buzzer)'],
  ['DANGER Threshold', '400+ PPM (Red Emergency, Continuous Buzzer)'],
  ['Local Display', '16x2 Alphanumeric LCD via I2C (Configurable SDA/SCL)'],
  ['Telemetry Protocol', 'HTTP REST Ingestion + WebSocket Live Push'],
  ['System Scope', 'Detection, Local Buzzer Alerts & Remote Monitoring Only'],
];

const TEAM_MEMBERS = [
  {
    name: 'Lead IoT Architect',
    role: 'Hardware & Firmware Engineering',
    focus: 'ESP8266 ADC sampling, MQ-6 calibration, I2C LCD & buzzer firmware',
  },
  {
    name: 'Circuit & PCB Designer',
    role: 'Embedded Systems & Safety',
    focus: 'Power distribution, voltage-level compatibility, breadboard prototyping',
  },
  {
    name: 'Full-Stack Developer',
    role: 'Backend, WebSocket & Auth',
    focus: 'Node.js telemetry API, real-time WS pipeline, device management',
  },
  {
    name: '3D WebGL & UI/UX Engineer',
    role: 'Three.js Digital Twin & Dashboard',
    focus: 'Interactive 3D Circuit Lab, Recharts analytics, alert UX',
  },
];

export function LandingPage() {
  const { currentPpm, currentStatus, mode, buzzerMode } = useTelemetry();

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-800/80 grid-bg">
        <div className="absolute inset-0 bg-gradient-to-b from-sky-500/5 via-transparent to-[#040812] pointer-events-none" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 lg:py-20 relative">
          <div className="grid lg:grid-cols-12 gap-10 items-center">
            {/* Left Copy */}
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex flex-wrap items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-slate-900/90 border border-slate-700/70 shadow-lg">
                <span className="h-2 w-2 rounded-full bg-sky-400 animate-ping" />
                <span className="text-xs font-mono uppercase tracking-wider text-sky-300">
                  {mode === 'DEMO' ? 'Simulation Mode Active' : 'Hardware Telemetry Mode'}
                </span>
                <span className="text-slate-600">|</span>
                <span className="text-xs font-mono text-slate-200">{currentPpm} PPM</span>
                <StatusBadge status={currentStatus} size="sm" />
              </div>

              <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-[1.08]">
                Intelligent{' '}
                <span className="bg-gradient-to-r from-sky-400 via-cyan-300 to-blue-500 bg-clip-text text-transparent">
                  LPG Gas Leakage
                </span>{' '}
                Detection
              </h1>

              <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl">
                SmartSniffer combines an MQ-6 gas sensor and NodeMCU ESP8266 microcontroller to
                deliver <strong className="text-white">instant leakage detection</strong>,{' '}
                <strong className="text-white">immediate local 5V buzzer & I2C LCD alerts</strong>,
                and <strong className="text-white">real-time Wi-Fi remote monitoring</strong> in one
                unified IoT platform.
              </p>

              <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 pt-1">
                <Link
                  to="/circuit-lab"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm shadow-xl shadow-sky-500/25 transition-all hover:-translate-y-0.5"
                >
                  <Cpu className="h-4 w-4" />
                  Explore 3D Circuit
                  <ArrowRight className="h-4 w-4" />
                </Link>

                <Link
                  to="/dashboard"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700 hover:border-sky-400/50 text-white font-semibold text-sm transition-all"
                >
                  <LayoutDashboard className="h-4 w-4 text-sky-400" />
                  Open Dashboard
                </Link>
              </div>

              {/* Quick Live Telemetry Mini Strip */}
              <div className="grid grid-cols-3 gap-3 pt-2 max-w-lg">
                <div className="glass-card rounded-2xl p-3">
                  <div className="text-[11px] text-slate-400 uppercase font-medium">Gas Level</div>
                  <div className="text-lg font-bold font-mono text-white mt-0.5">
                    {currentPpm} <span className="text-xs text-slate-400">PPM</span>
                  </div>
                </div>
                <div className="glass-card rounded-2xl p-3">
                  <div className="text-[11px] text-slate-400 uppercase font-medium">Buzzer</div>
                  <div className="text-sm font-bold font-mono text-sky-300 mt-1">{buzzerMode}</div>
                </div>
                <div className="glass-card rounded-2xl p-3">
                  <div className="text-[11px] text-slate-400 uppercase font-medium">Controller</div>
                  <div className="text-sm font-bold font-mono text-emerald-400 mt-1">ESP8266</div>
                </div>
              </div>
            </div>

            {/* Right 3D LPG Cylinder + Sensor */}
            <div className="lg:col-span-6 space-y-4">
              <HeroCylinderScene status={currentStatus} ppm={currentPpm} />
              <SimulationPanel compact />
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-xs font-mono uppercase tracking-widest text-sky-400">
            End-to-End Architecture
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold text-white mt-2">How SmartSniffer Works</h2>
          <p className="text-slate-400 mt-3 text-sm sm:text-base">
            From MQ-6 analog voltage sensing to local audible/visual warnings and live WebSocket
            cloud telemetry.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {HOW_IT_WORKS.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.step} className="glass-card-hover rounded-2xl p-6 flex flex-col">
                <div className="flex items-center justify-between mb-4">
                  <div className={`p-2.5 rounded-xl border ${item.accent}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="text-xs font-mono font-bold text-slate-500">STEP {item.step}</span>
                </div>
                <h3 className="text-lg font-semibold text-white">{item.title}</h3>
                <p className="text-sm text-slate-400 mt-2 leading-relaxed">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Hardware Components */}
      <section className="border-y border-slate-800/80 bg-slate-950/40 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
            <div>
              <span className="text-xs font-mono uppercase tracking-widest text-sky-400">
                Bill of Materials
              </span>
              <h2 className="text-3xl font-bold text-white mt-1">Core Hardware Components</h2>
            </div>
            <Link
              to="/circuit-lab"
              className="inline-flex items-center gap-2 text-sm font-semibold text-sky-400 hover:text-sky-300"
            >
              Inspect every part in 3D Circuit Lab
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {HARDWARE_CARDS.map((hw) => (
              <div key={hw.name} className="glass-card-hover rounded-2xl p-5">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-white">{hw.name}</h3>
                  <Zap className="h-4 w-4 text-sky-400" />
                </div>
                <div className="text-xs font-mono text-sky-300/90 mt-1">{hw.role}</div>
                <p className="text-sm text-slate-400 mt-3 leading-relaxed">{hw.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Technical Specifications & Threshold Tiers */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <div className="grid lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 glass-card rounded-3xl p-6 sm:p-8">
            <h2 className="text-2xl font-bold text-white mb-5">Technical Specifications</h2>
            <div className="divide-y divide-slate-800/80">
              {TECH_SPECS.map(([label, value]) => (
                <div key={label} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <span className="text-sm font-medium text-slate-400">{label}</span>
                  <span className="text-sm font-mono text-slate-100">{value}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 space-y-4">
            <div className="glass-card rounded-2xl p-5 border-emerald-500/30">
              <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm">
                <ShieldCheck className="h-5 w-5" />
                SAFE ZONE: 0 – 199 PPM
              </div>
              <p className="text-xs text-slate-300 mt-1.5">
                Normal ambient air. Green status indicator, buzzer OFF, LCD displays SAFE.
              </p>
            </div>
            <div className="glass-card rounded-2xl p-5 border-amber-500/35">
              <div className="flex items-center gap-2 text-amber-300 font-bold text-sm">
                <AlertTriangle className="h-5 w-5" />
                WARNING ZONE: 200 – 399 PPM
              </div>
              <p className="text-xs text-slate-300 mt-1.5">
                Elevated LPG vapor detected. Amber alert, intermittent buzzer pulses, warning toast.
              </p>
            </div>
            <div className="glass-card rounded-2xl p-5 border-red-500/45">
              <div className="flex items-center gap-2 text-red-400 font-bold text-sm">
                <ShieldAlert className="h-5 w-5" />
                DANGER ZONE: 400+ PPM
              </div>
              <p className="text-xs text-slate-300 mt-1.5">
                Critical leakage threshold. Red emergency interface, continuous buzzer alarm, instant notification.
              </p>
            </div>
            <div className="rounded-2xl p-4 bg-slate-900/70 border border-slate-700/60 text-xs text-slate-400 flex items-start gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-sky-400 shrink-0 mt-0.5" />
              <span>
                Scope Notice: SmartSniffer performs gas detection, local buzzer/LCD alerts, and remote
                monitoring only (no automatic gas valve or mains power-cut actuator).
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Project Team */}
      <section className="border-t border-slate-800/80 bg-slate-950/50 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex items-center gap-2 text-sky-400 text-xs font-mono uppercase tracking-widest mb-2">
            <Users className="h-4 w-4" />
            College IoT Project Team
          </div>
          <h2 className="text-3xl font-bold text-white mb-8">Engineering & Development Roles</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {TEAM_MEMBERS.map((m) => (
              <div key={m.name} className="glass-card rounded-2xl p-5">
                <div className="h-10 w-10 rounded-xl bg-sky-500/15 border border-sky-400/30 flex items-center justify-center text-sky-300 font-bold text-sm mb-4">
                  {m.name
                    .split(' ')
                    .map((w) => w[0])
                    .slice(0, 2)
                    .join('')}
                </div>
                <h3 className="font-bold text-white text-base">{m.name}</h3>
                <div className="text-xs text-sky-400 font-medium mt-0.5">{m.role}</div>
                <p className="text-xs text-slate-400 mt-2.5 leading-relaxed">{m.focus}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
