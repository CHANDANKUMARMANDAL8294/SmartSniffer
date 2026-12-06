import React, { useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Cpu,
  Key,
  Loader2,
  Plus,
  Radio,
  RefreshCw,
  Router,
  Trash2,
  Wifi,
  AlertCircle,
  Code2,
} from 'lucide-react';
import { useTelemetry } from '../context/TelemetryContext';

const SIMULATED_NETWORKS = [
  { ssid: 'Campus-IoT-2.4G', rssi: -48, security: 'WPA2-PSK' },
  { ssid: 'Lab-ESP8266-Net', rssi: -56, security: 'WPA2-PSK' },
  { ssid: 'Home-Fiber-2.4G', rssi: -64, security: 'WPA2/WPA3' },
  { ssid: 'Workshop-Guest', rssi: -75, security: 'WPA2-PSK' },
];

export function DeviceConfigPage() {
  const {
    mode,
    setMode,
    devices,
    activeDevice,
    setActiveDeviceId,
    wsConnected,
    pinConfig,
    refreshHardwareData,
    registerHardwareDevice,
    deleteHardwareDevice,
  } = useTelemetry();

  // Registration state
  const [newName, setNewName] = useState('');
  const [newLocation, setNewLocation] = useState('');
  const [regLoading, setRegLoading] = useState(false);
  const [regError, setRegError] = useState('');
  const [copiedField, setCopiedField] = useState<string | null>(null);

  // Simulated Wi-Fi Captive Portal Setup Flow
  const [setupStep, setSetupStep] = useState<
    'idle' | 'ap_ready' | 'connecting' | 'success' | 'failed'
  >('idle');
  const [selectedSsid, setSelectedSsid] = useState(SIMULATED_NETWORKS[0].ssid);
  const [wifiPassword, setWifiPassword] = useState('');
  const [wifiProgressMsg, setWifiProgressMsg] = useState('');
  const [wifiErrorMsg, setWifiErrorMsg] = useState('');

  const copyText = (label: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedField(label);
    setTimeout(() => setCopiedField(null), 1800);
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setRegLoading(true);
    setRegError('');
    try {
      await registerHardwareDevice(newName.trim(), newLocation.trim());
      setNewName('');
      setNewLocation('');
    } catch (err) {
      setRegError(err instanceof Error ? err.message : 'Failed to register device');
    } finally {
      setRegLoading(false);
    }
  };

  const startSetupMode = () => {
    setSetupStep('ap_ready');
    setWifiErrorMsg('');
    setWifiProgressMsg('');
  };

  const handleSimulatedWifiConnect = (e: React.FormEvent) => {
    e.preventDefault();
    setSetupStep('connecting');
    setWifiErrorMsg('');
    setWifiProgressMsg(`Sending credentials for "${selectedSsid}" to ESP8266 captive portal...`);

    setTimeout(() => {
      setWifiProgressMsg('Connecting NodeMCU station interface & requesting DHCP IP...');
    }, 900);

    setTimeout(() => {
      if (wifiPassword.length < 8) {
        setSetupStep('failed');
        setWifiErrorMsg(
          'Simulated connection failed: Wi-Fi WPA2 passphrase must be at least 8 characters.'
        );
      } else {
        setSetupStep('success');
        setWifiProgressMsg(
          `Simulated provisioning complete! Assigned LAN IP 192.168.4.12 on "${selectedSsid}".`
        );
      }
    }, 2000);
  };

  const apiBase = import.meta.env.VITE_API_URL || 'http://localhost:4000';
  const firmwareSnippet = `// Paste into firmware/SmartSniffer_ESP8266/SmartSniffer_ESP8266.ino
const char* TELEMETRY_URL  = "${apiBase}/api/telemetry";
const char* DEVICE_ID      = "${activeDevice.deviceId}";
const char* DEVICE_API_KEY = "${activeDevice.apiKey}";

#define MQ6_ANALOG_PIN ${pinConfig.mq6Analog}
#define BUZZER_PIN     ${pinConfig.buzzerPin}
#define STATUS_LED_PIN ${pinConfig.statusLedPin}
#define I2C_SDA_PIN    ${pinConfig.lcdSda}
#define I2C_SCL_PIN    ${pinConfig.lcdScl}
#define GSM_TX_PIN     ${pinConfig.gsmTx} // Connect via voltage divider to SIM800L RXD
#define GSM_RX_PIN     ${pinConfig.gsmRx} // Connect to SIM800L TXD`;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-mono uppercase tracking-widest text-sky-400">
            Hardware & Provisioning
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-white mt-1">
            Device Configuration & ESP8266 Setup
          </h1>
        </div>

        {/* Operating Mode Switch */}
        <div className="flex items-center gap-2 bg-slate-900/90 border border-slate-800 p-1.5 rounded-2xl">
          <button
            onClick={() => setMode('DEMO')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
              mode === 'DEMO'
                ? 'bg-sky-500 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            DEMO / SIMULATION MODE
          </button>
          <button
            onClick={() => setMode('HARDWARE')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
              mode === 'HARDWARE'
                ? 'bg-emerald-500 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            REAL HARDWARE MODE
          </button>
        </div>
      </div>

      {/* Hardware Connection Status & Registered Devices */}
      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 glass-card rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Cpu className="h-4 w-4 text-sky-400" />
              Registered ESP8266 Devices
            </h2>
            <button
              onClick={refreshHardwareData}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs text-slate-200"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh Status
            </button>
          </div>

          <div className="flex items-center gap-3 text-xs bg-slate-900/80 border border-slate-800 rounded-xl px-3.5 py-2.5">
            <Radio className={`h-4 w-4 ${wsConnected ? 'text-emerald-400' : 'text-slate-500'}`} />
            <span className="text-slate-300">
              Backend WebSocket Stream:{' '}
              <strong className={wsConnected ? 'text-emerald-400' : 'text-amber-300'}>
                {wsConnected ? 'Connected' : 'Offline (Start backend server for live ESP8266 WS)'}
              </strong>
            </span>
          </div>

          <div className="space-y-3">
            {devices.map((dev) => {
              const isSelected = dev.deviceId === activeDevice.deviceId;
              return (
                <div
                  key={dev.deviceId}
                  onClick={() => setActiveDeviceId(dev.deviceId)}
                  className={`rounded-2xl border p-4 cursor-pointer transition ${
                    isSelected
                      ? 'bg-sky-500/10 border-sky-400/50'
                      : 'bg-slate-900/70 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-white text-sm">{dev.name}</span>
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            dev.online
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                              : 'bg-slate-800 text-slate-400 border border-slate-700'
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              dev.online ? 'bg-emerald-400' : 'bg-red-500'
                            }`}
                          />
                          {dev.online ? 'ONLINE' : 'OFFLINE'}
                        </span>
                      </div>
                      <div className="text-xs text-slate-400 mt-0.5">{dev.location}</div>
                    </div>

                    {devices.length > 1 && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteHardwareDevice(dev.deviceId);
                        }}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10"
                        title="Remove device"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  <div className="grid sm:grid-cols-2 gap-2 mt-3 text-xs font-mono">
                    <div className="flex items-center justify-between bg-slate-950/80 border border-slate-800 rounded-lg px-2.5 py-1.5">
                      <span className="text-slate-300 truncate">ID: {dev.deviceId}</span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          copyText(dev.deviceId, dev.deviceId);
                        }}
                        className="text-sky-400 hover:text-sky-300 ml-2"
                      >
                        {copiedField === dev.deviceId ? 'Copied' : <Copy className="h-3.5 w-3.5" />}
                      </button>
                    </div>
                    <div className="flex items-center justify-between bg-slate-950/80 border border-slate-800 rounded-lg px-2.5 py-1.5">
                      <span className="text-slate-300 truncate flex items-center gap-1">
                        <Key className="h-3 w-3 text-amber-400 shrink-0" />
                        {dev.apiKey}
                      </span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          copyText(dev.apiKey, dev.apiKey);
                        }}
                        className="text-sky-400 hover:text-sky-300 ml-2"
                      >
                        {copiedField === dev.apiKey ? 'Copied' : <Copy className="h-3.5 w-3.5" />}
                      </button>
                    </div>
                  </div>

                  <div className="text-[11px] text-slate-400 mt-2 font-mono">
                    Last seen: {dev.lastSeen ? new Date(dev.lastSeen).toLocaleString() : 'Never (No physical packets received)'}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Register New Device */}
        <div className="lg:col-span-5 glass-card rounded-2xl p-5 space-y-4">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Plus className="h-4 w-4 text-sky-400" />
            Register New ESP8266 Node
          </h2>
          <p className="text-xs text-slate-400">
            Creates a unique Device ID and API Key for authenticating hardware HTTP telemetry.
          </p>

          <form onSubmit={handleRegister} className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Device Name</label>
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g., Kitchen Gas Monitor"
                className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-sky-400"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Installation Location
              </label>
              <input
                type="text"
                value={newLocation}
                onChange={(e) => setNewLocation(e.target.value)}
                placeholder="e.g., Stove Cylinder Bay"
                className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-sky-400"
              />
            </div>
            {regError && <p className="text-xs text-red-400">{regError}</p>}
            <button
              type="submit"
              disabled={regLoading}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm transition disabled:opacity-60"
            >
              {regLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              Generate Device Credentials
            </button>
          </form>
        </div>
      </div>

      {/* Simulated Wi-Fi Provisioning Flow (Captive Portal Preview) */}
      <div className="glass-card rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Router className="h-5 w-5 text-sky-400" />
              <h2 className="text-lg font-bold text-white">
                ESP8266 Wi-Fi Setup Flow (Captive Portal Simulation)
              </h2>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Simulates the ESP8266 SoftAP captive-portal onboarding flow for future hardware
              integration. Web browsers cannot scan local Wi-Fi networks directly; network list
              below is simulated.
            </p>
          </div>
          {setupStep === 'idle' && (
            <button
              onClick={startSetupMode}
              className="px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs transition"
            >
              1. Enter Device Setup Mode
            </button>
          )}
        </div>

        {setupStep !== 'idle' && (
          <div className="rounded-2xl bg-slate-950/80 border border-slate-800 p-5 space-y-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-mono text-emerald-300">
                AP Active: SmartSniffer-Setup-AP (192.168.4.1)
              </span>
              <button
                onClick={() => setSetupStep('idle')}
                className="text-slate-400 hover:text-white"
              >
                Reset Setup Flow
              </button>
            </div>

            <form onSubmit={handleSimulatedWifiConnect} className="grid md:grid-cols-12 gap-4 items-end">
              <div className="md:col-span-5">
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  2. Select Simulated Detected Wi-Fi Network
                </label>
                <select
                  value={selectedSsid}
                  onChange={(e) => setSelectedSsid(e.target.value)}
                  className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2.5 text-sm text-white"
                >
                  {SIMULATED_NETWORKS.map((net) => (
                    <option key={net.ssid} value={net.ssid}>
                      {net.ssid} ({net.rssi} dBm • {net.security})
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-4">
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  3. Wi-Fi Password (min 8 chars for success)
                </label>
                <input
                  type="password"
                  value={wifiPassword}
                  onChange={(e) => setWifiPassword(e.target.value)}
                  placeholder="Enter passphrase..."
                  className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2.5 text-sm text-white"
                />
              </div>

              <div className="md:col-span-3">
                <button
                  type="submit"
                  disabled={setupStep === 'connecting'}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm transition disabled:opacity-60"
                >
                  {setupStep === 'connecting' ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Wifi className="h-4 w-4" />
                  )}
                  4. Connect
                </button>
              </div>
            </form>

            {setupStep === 'connecting' && (
              <div className="flex items-center gap-2.5 text-xs text-sky-300 bg-sky-500/10 border border-sky-500/30 rounded-xl px-4 py-3">
                <Loader2 className="h-4 w-4 animate-spin shrink-0" />
                <span>{wifiProgressMsg}</span>
              </div>
            )}

            {setupStep === 'success' && (
              <div className="flex items-center gap-2.5 text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/35 rounded-xl px-4 py-3">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{wifiProgressMsg}</span>
              </div>
            )}

            {setupStep === 'failed' && (
              <div className="flex items-center gap-2.5 text-xs text-red-300 bg-red-500/10 border border-red-500/35 rounded-xl px-4 py-3">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{wifiErrorMsg}</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ESP8266 Firmware & API Integration Snippet */}
      <div className="glass-card rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Code2 className="h-5 w-5 text-sky-400" />
            <h2 className="text-base font-bold text-white">
              ESP8266 Firmware Configuration & API Endpoint
            </h2>
          </div>
          <button
            onClick={() => copyText('firmware', firmwareSnippet)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200"
          >
            <Copy className="h-3.5 w-3.5" />
            {copiedField === 'firmware' ? 'Copied Config' : 'Copy Firmware Config'}
          </button>
        </div>

        <pre className="rounded-2xl bg-slate-950 border border-slate-800 p-4 text-xs font-mono text-sky-200 overflow-x-auto">
          {firmwareSnippet}
        </pre>

        <div className="text-xs text-slate-400">
          Full Arduino sketch located at{' '}
          <code className="text-slate-200">firmware/SmartSniffer_ESP8266/SmartSniffer_ESP8266.ino</code>.
          Backend ingests JSON payloads via <code className="text-sky-300">POST /api/telemetry</code>{' '}
          and broadcasts immediately to dashboards via WebSocket.
        </div>
      </div>
    </div>
  );
}
