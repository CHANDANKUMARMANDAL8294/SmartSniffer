import { Link } from 'react-router-dom';
import { CheckCircle2, Cpu, Shield, ArrowRight } from 'lucide-react';

const OBJECTIVES = [
  'Early gas leakage detection',
  'Instant local buzzer alerts',
  'Real-time remote monitoring',
  'Easy Wi-Fi configuration',
  'Affordable and scalable architecture',
];

const HARDWARE_LIST = [
  'MQ-6 LPG Gas Sensor',
  'NodeMCU ESP8266',
  '5V Buzzer',
  'I2C LCD',
  '5V Power Supply',
  'Jumper Wires',
];

export function AboutPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="glass-card rounded-3xl p-6 sm:p-8 space-y-4">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-500/15 border border-sky-400/35 text-sky-300 text-xs font-bold uppercase tracking-wider">
          <Shield className="h-3.5 w-3.5" />
          About SmartSniffer
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-white">
          SmartSniffer – Smart LPG Gas Leakage Detection & Real-Time Monitoring System
        </h1>
        <p className="text-base text-slate-300 leading-relaxed">
          SmartSniffer is an IoT-based LPG gas leakage detection and remote monitoring system
          designed to detect gas leakage, trigger immediate local alerts through a buzzer, and
          transmit real-time sensor information to a web-based dashboard using ESP8266 Wi-Fi
          connectivity.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-5">
        <div className="glass-card rounded-2xl p-6 space-y-4">
          <h2 className="text-lg font-bold text-white">Project Objectives</h2>
          <ul className="space-y-2.5">
            {OBJECTIVES.map((obj) => (
              <li key={obj} className="flex items-center gap-2.5 text-sm text-slate-200">
                <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                {obj}
              </li>
            ))}
          </ul>
        </div>

        <div className="glass-card rounded-2xl p-6 space-y-4">
          <h2 className="text-lg font-bold text-white">Hardware Architecture</h2>
          <div className="grid grid-cols-2 gap-2.5">
            {HARDWARE_LIST.map((hw) => (
              <div
                key={hw}
                className="rounded-xl bg-slate-900/80 border border-slate-800 px-3 py-2.5 text-xs font-medium text-sky-200 flex items-center gap-2"
              >
                <Cpu className="h-3.5 w-3.5 text-sky-400 shrink-0" />
                {hw}
              </div>
            ))}
          </div>
          <p className="text-xs text-slate-400 leading-relaxed pt-1">
            Project Scope: Gas leakage detection, local buzzer & I2C LCD alerting, and remote web
            monitoring only (no automatic gas valve or mains power-cut actuator).
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <Link
          to="/circuit-lab"
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm"
        >
          Open 3D Circuit Lab <ArrowRight className="h-4 w-4" />
        </Link>
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-sm"
        >
          Open Live Dashboard
        </Link>
      </div>
    </div>
  );
}
