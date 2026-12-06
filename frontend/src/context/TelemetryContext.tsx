import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import type {
  AlertEvent,
  BuzzerMode,
  CallProgressStage,
  DeviceInfo,
  EmergencyChannelsState,
  EmergencyContact,
  EmergencyEvent,
  EmergencyTimelineEntry,
  OperatingMode,
  PinConfig,
  SafetyStatus,
  SensorReading,
} from '../types';
import { apiFetch, WS_BASE } from '../utils/api';
import { buzzerAudio } from '../utils/audioBuzzer';
import { useAuth } from './AuthContext';

export function classifyPpm(ppm: number): {
  status: SafetyStatus;
  buzzerMode: BuzzerMode;
  buzzerActive: boolean;
} {
  if (ppm >= 400) {
    return { status: 'DANGER', buzzerMode: 'CONTINUOUS', buzzerActive: true };
  }
  if (ppm >= 200) {
    return { status: 'WARNING', buzzerMode: 'INTERMITTENT', buzzerActive: true };
  }
  return { status: 'SAFE', buzzerMode: 'OFF', buzzerActive: false };
}

function maskPhone(phone: string) {
  const cleaned = phone.trim();
  if (cleaned.length <= 4) return '••••';
  return `${cleaned.slice(0, 3)}${'•'.repeat(Math.max(2, cleaned.length - 5))}${cleaned.slice(-2)}`;
}

const BLOCKED_PUBLIC_NUMBERS = new Set(['112', '911', '999', '100', '101', '102', '108', '190']);
const CONTACTS_STORAGE_KEY = 'smartsniffer_emergency_contacts_v2';
const HISTORY_STORAGE_KEY = 'smartsniffer_emergency_history_v2';

function generateInitialDemoHistory(): SensorReading[] {
  const now = Date.now();
  const points: SensorReading[] = [];
  for (let i = 144; i >= 1; i--) {
    const ts = new Date(now - i * 10 * 60 * 1000);
    let base = 78 + Math.sin(i * 0.35) * 18 + (Math.random() * 16 - 8);
    if (i === 24 || i === 25) base = 245 + Math.random() * 40;
    if (i === 9) base = 445 + Math.random() * 35;
    const ppm = Math.max(25, Math.round(base));
    const cls = classifyPpm(ppm);
    points.push({
      id: `sim_hist_${i}`,
      deviceId: 'SS-ESP8266-01',
      ppm,
      ...cls,
      rssi: -54,
      wifiSsid: 'SmartSniffer-Lab-WiFi',
      source: 'simulation',
      timestamp: ts.toISOString(),
    });
  }
  for (let i = 30; i >= 1; i--) {
    const ts = new Date(now - i * 2000);
    const ppm = Math.max(40, Math.round(82 + Math.sin(i * 0.4) * 10 + (Math.random() * 8 - 4)));
    const cls = classifyPpm(ppm);
    points.push({
      id: `sim_recent_${i}`,
      deviceId: 'SS-ESP8266-01',
      ppm,
      ...cls,
      rssi: -52,
      wifiSsid: 'SmartSniffer-Lab-WiFi',
      source: 'simulation',
      timestamp: ts.toISOString(),
    });
  }
  return points;
}

const DEFAULT_DEMO_DEVICE: DeviceInfo = {
  id: 'dev_01',
  deviceId: 'SS-ESP8266-01',
  name: 'Kitchen Prototype Node',
  location: 'IoT Lab Bench A',
  apiKey: 'ss_key_demo_esp8266_01',
  online: false,
  lastSeen: null,
  wifiSsid: null,
  rssi: null,
  firmwareVersion: '2.0.0',
  pinConfig: {
    mq6Analog: 'A0',
    buzzerPin: 'D5',
    lcdSda: 'D2',
    lcdScl: 'D1',
    statusLedPin: 'D6',
    gsmTx: 'D7',
    gsmRx: 'D8',
  },
};

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface TelemetryContextValue {
  mode: OperatingMode;
  setMode: (m: OperatingMode) => void;
  currentPpm: number;
  currentStatus: SafetyStatus;
  buzzerMode: BuzzerMode;
  buzzerActive: boolean;
  lastUpdated: string | null;
  readings: SensorReading[];
  alerts: AlertEvent[];
  devices: DeviceInfo[];
  activeDevice: DeviceInfo;
  setActiveDeviceId: (id: string) => void;
  pinConfig: PinConfig;
  updatePinConfig: (patch: Partial<PinConfig>) => void;
  // Simulation controls
  autoSim: boolean;
  setAutoSim: (auto: boolean) => void;
  leakActive: boolean;
  setManualPpm: (ppm: number) => void;
  adjustPpm: (delta: number) => void;
  triggerLeak: () => void;
  triggerWarningTest: () => void;
  triggerDangerEmergency: () => void;
  stopLeak: () => void;
  resetSimulation: () => void;
  resetEmergencyDemo: () => void;
  // Subsystem toggles
  wifiEnabled: boolean;
  setWifiEnabled: (v: boolean) => void;
  gsmEnabled: boolean;
  setGsmEnabled: (v: boolean) => void;
  buzzerEnabled: boolean;
  setBuzzerEnabled: (v: boolean) => void;
  lcdEnabled: boolean;
  setLcdEnabled: (v: boolean) => void;
  pushChannelEnabled: boolean;
  setPushChannelEnabled: (v: boolean) => void;
  smsSimEnabled: boolean;
  setSmsSimEnabled: (v: boolean) => void;
  callSimEnabled: boolean;
  setCallSimEnabled: (v: boolean) => void;
  // Audio & Notifications
  buzzerMuted: boolean;
  toggleBuzzerMute: () => void;
  soundEnabled: boolean;
  setSoundEnabled: (v: boolean) => void;
  inAppAlertsEnabled: boolean;
  setInAppAlertsEnabled: (v: boolean) => void;
  browserAlertsEnabled: boolean;
  browserPermissionState: NotificationPermission | 'unsupported';
  requestBrowserPermission: () => Promise<NotificationPermission | 'unsupported'>;
  acknowledgeAlert: (id: string) => void;
  clearAlerts: () => void;
  // Emergency 2.0 Engine, Mobile SOS, Contacts & History
  activeEmergency: EmergencyEvent | null;
  emergencyHistory: EmergencyEvent[];
  emergencyTimeline: EmergencyTimelineEntry[];
  sosOverlayOpen: boolean;
  setSosOverlayOpen: (open: boolean) => void;
  callStage: CallProgressStage;
  retryFailedChannels: () => Promise<void>;
  resolveEmergency: () => void;
  locationLabel: string;
  setLocationLabel: (v: string) => void;
  locationPermissionGranted: boolean;
  setLocationPermissionGranted: (v: boolean) => void;
  realModeConsent: boolean;
  setRealModeConsent: (v: boolean) => void;
  contacts: EmergencyContact[];
  addContact: (input: Omit<EmergencyContact, 'id' | 'maskedPhone'>) => Promise<void>;
  updateContact: (id: string, patch: Partial<EmergencyContact>) => Promise<void>;
  deleteContact: (id: string) => Promise<void>;
  testContactNotification: (id: string) => Promise<string>;
  // PWA
  canInstallPwa: boolean;
  installPwa: () => Promise<boolean>;
  // Toast queue
  activeToast: AlertEvent | null;
  dismissToast: () => void;
  // Hardware management
  wsConnected: boolean;
  refreshHardwareData: () => Promise<void>;
  registerHardwareDevice: (name: string, location: string) => Promise<DeviceInfo>;
  deleteHardwareDevice: (deviceId: string) => Promise<void>;
}

const TelemetryContext = createContext<TelemetryContextValue | undefined>(undefined);

export function TelemetryProvider({ children }: { children: React.ReactNode }) {
  const { token, backendReachable } = useAuth();
  const [mode, setMode] = useState<OperatingMode>('DEMO');
  const [demoPpm, setDemoPpm] = useState<number>(84);
  const [autoSim, setAutoSim] = useState<boolean>(true);
  const [leakActive, setLeakActive] = useState<boolean>(false);

  // Subsystem toggles
  const [wifiEnabled, setWifiEnabled] = useState<boolean>(true);
  const [gsmEnabled, setGsmEnabled] = useState<boolean>(true);
  const [buzzerEnabled, setBuzzerEnabled] = useState<boolean>(true);
  const [lcdEnabled, setLcdEnabled] = useState<boolean>(true);
  const [pushChannelEnabled, setPushChannelEnabled] = useState<boolean>(true);
  const [smsSimEnabled, setSmsSimEnabled] = useState<boolean>(true);
  const [callSimEnabled, setCallSimEnabled] = useState<boolean>(true);

  const [demoReadings, setDemoReadings] = useState<SensorReading[]>(() =>
    generateInitialDemoHistory()
  );
  const [demoAlerts, setDemoAlerts] = useState<AlertEvent[]>(() => [
    {
      id: 'alt_seed_1',
      deviceId: 'SS-ESP8266-01',
      level: 'WARNING',
      ppm: 268,
      message: 'Simulated drill: Elevated LPG level detected (268 PPM)',
      source: 'simulation',
      timestamp: new Date(Date.now() - 4 * 3600 * 1000).toISOString(),
      acknowledged: true,
    },
  ]);

  const [hardwareReadings, setHardwareReadings] = useState<SensorReading[]>([]);
  const [hardwareAlerts, setHardwareAlerts] = useState<AlertEvent[]>([]);
  const [devices, setDevices] = useState<DeviceInfo[]>([DEFAULT_DEMO_DEVICE]);
  const [activeDeviceId, setActiveDeviceId] = useState<string>('SS-ESP8266-01');
  const [wsConnected, setWsConnected] = useState<boolean>(false);
  const [pinConfig, setPinConfig] = useState<PinConfig>(DEFAULT_DEMO_DEVICE.pinConfig);

  // Audio & Browser notifications
  const [buzzerMuted, setBuzzerMuted] = useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [inAppAlertsEnabled, setInAppAlertsEnabled] = useState<boolean>(true);
  const [browserPermissionState, setBrowserPermissionState] = useState<
    NotificationPermission | 'unsupported'
  >(() => (typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'));
  const [browserAlertsEnabled, setBrowserAlertsEnabled] = useState<boolean>(
    typeof Notification !== 'undefined' && Notification.permission === 'granted'
  );
  const [activeToast, setActiveToast] = useState<AlertEvent | null>(null);

  // Location & Real-mode consent (user-configured only)
  const [locationLabel, setLocationLabel] = useState<string>('');
  const [locationPermissionGranted, setLocationPermissionGranted] = useState<boolean>(false);
  const [realModeConsent, setRealModeConsent] = useState<boolean>(false);

  // Emergency Contacts (never pre-seeded with personal numbers)
  const [contacts, setContacts] = useState<EmergencyContact[]>(() => {
    try {
      const saved = localStorage.getItem(CONTACTS_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Emergency 2.0 State & History
  const [emergencyHistory, setEmergencyHistory] = useState<EmergencyEvent[]>(() => {
    try {
      const saved = localStorage.getItem(HISTORY_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [activeEmergency, setActiveEmergency] = useState<EmergencyEvent | null>(null);
  const [emergencyTimeline, setEmergencyTimeline] = useState<EmergencyTimelineEntry[]>([]);
  const [sosOverlayOpen, setSosOverlayOpen] = useState<boolean>(false);
  const [callStage, setCallStage] = useState<CallProgressStage>('IDLE');

  // PWA install prompt
  const [installPromptEvent, setInstallPromptEvent] = useState<BeforeInstallPromptEvent | null>(
    null
  );

  const lastAlertLevelRef = useRef<SafetyStatus>('SAFE');
  const lastAlertAtRef = useRef<number>(0);
  const activeEmergencyRef = useRef<EmergencyEvent | null>(null);
  const callTimersRef = useRef<number[]>([]);

  useEffect(() => {
    activeEmergencyRef.current = activeEmergency;
  }, [activeEmergency]);

  useEffect(() => {
    try {
      localStorage.setItem(CONTACTS_STORAGE_KEY, JSON.stringify(contacts));
    } catch {
      // ignore storage errors
    }
  }, [contacts]);

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(emergencyHistory.slice(0, 100)));
    } catch {
      // ignore storage errors
    }
  }, [emergencyHistory]);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPromptEvent(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const installPwa = async () => {
    if (!installPromptEvent) return false;
    await installPromptEvent.prompt();
    const res = await installPromptEvent.userChoice;
    setInstallPromptEvent(null);
    return res.outcome === 'accepted';
  };

  const activeDevice =
    devices.find((d) => d.deviceId === activeDeviceId) || devices[0] || DEFAULT_DEMO_DEVICE;

  const latestHardwareReading =
    hardwareReadings.filter((r) => r.deviceId === activeDevice.deviceId).slice(-1)[0] || null;

  const currentPpm =
    mode === 'DEMO' ? demoPpm : latestHardwareReading ? latestHardwareReading.ppm : 0;

  const classification =
    mode === 'DEMO' || latestHardwareReading
      ? classifyPpm(currentPpm)
      : { status: 'SAFE' as SafetyStatus, buzzerMode: 'OFF' as BuzzerMode, buzzerActive: false };

  const lastUpdated =
    mode === 'DEMO'
      ? demoReadings[demoReadings.length - 1]?.timestamp || new Date().toISOString()
      : latestHardwareReading?.timestamp || activeDevice.lastSeen;

  const appendTimeline = useCallback(
    (message: string, level: EmergencyTimelineEntry['level'] = 'info') => {
      const entry: EmergencyTimelineEntry = {
        id: `tl_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        time: new Date().toISOString(),
        message,
        level,
      };
      setEmergencyTimeline((prev) => [entry, ...prev].slice(0, 60));
      return entry;
    },
    []
  );

  const clearCallTimers = useCallback(() => {
    callTimersRef.current.forEach((id) => window.clearTimeout(id));
    callTimersRef.current = [];
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  const dispatchMobilePush = useCallback(
    async (title: string, body: string) => {
      if (!pushChannelEnabled) return 'DISABLED' as const;

      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        try {
          navigator.vibrate([300, 150, 300, 150, 500]);
        } catch {
          // ignore
        }
      }

      if (
        typeof Notification !== 'undefined' &&
        Notification.permission === 'granted' &&
        browserAlertsEnabled
      ) {
        try {
          if ('serviceWorker' in navigator) {
            const reg = await navigator.serviceWorker.getRegistration();
            if (reg) {
              await reg.showNotification(title, {
                body,
                icon: '/icon.svg',
                badge: '/icon.svg',
                tag: 'smartsniffer-emergency',
                requireInteraction: true,
              });
              return 'DELIVERED' as const;
            }
          }
          new Notification(title, { body, icon: '/icon.svg' });
          return 'DELIVERED' as const;
        } catch {
          return 'FAILED' as const;
        }
      }

      // In-app mobile push simulation still succeeds when browser push is ungranted,
      // while UI clearly surfaces browser permission status.
      return 'DELIVERED' as const;
    },
    [pushChannelEnabled, browserAlertsEnabled]
  );

  const runParallelEmergencyEngine = useCallback(
    async (ppmVal: number, source: 'simulation' | 'hardware') => {
      // Event deduplication: do NOT re-trigger duplicate SOS/SMS/Calls for an active leak
      if (activeEmergencyRef.current && activeEmergencyRef.current.status === 'ACTIVE') {
        const current = activeEmergencyRef.current;
        if (ppmVal > current.peakPpm) {
          const updated: EmergencyEvent = {
            ...current,
            peakPpm: ppmVal,
            durationSec: Math.max(
              1,
              Math.round((Date.now() - new Date(current.startedAt).getTime()) / 1000)
            ),
          };
          setActiveEmergency(updated);
          setEmergencyHistory((prev) =>
            prev.map((e) => (e.eventId === updated.eventId ? updated : e))
          );
        }
        return;
      }

      clearCallTimers();
      const now = new Date().toISOString();
      const eventId = `EMG-${Date.now().toString().slice(-6)}`;
      const enabledContacts = contacts.filter((c) => c.enabled);
      const maskedRecipients =
        enabledContacts.length > 0
          ? enabledContacts.map((c) => `${c.name} (${c.maskedPhone || maskPhone(c.phone)})`)
          : ['Demo Emergency Receiver (Add contacts in Settings)'];

      appendTimeline(`Gas leakage detected (${ppmVal} PPM — DANGER threshold exceeded).`, 'danger');
      appendTimeline(`ESP8266 processed sensor reading on ${activeDevice.pinConfig.mq6Analog}.`, 'info');
      appendTimeline(
        buzzerEnabled
          ? `Local 5V buzzer activated (CONTINUOUS) on ${activeDevice.pinConfig.buzzerPin}.`
          : 'Local 5V buzzer is disabled by operator control.',
        buzzerEnabled ? 'warning' : 'info'
      );

      const initialEvent: EmergencyEvent = {
        id: `ev_${Date.now()}`,
        eventId,
        deviceId: activeDevice.deviceId,
        startedAt: now,
        resolvedAt: null,
        peakPpm: ppmVal,
        durationSec: 0,
        status: 'ACTIVE',
        source,
        channels: {
          sos: 'PENDING',
          sms: smsSimEnabled && (wifiEnabled || gsmEnabled) ? 'PENDING' : 'DISABLED',
          call: callSimEnabled && (wifiEnabled || gsmEnabled) ? 'PENDING' : 'DISABLED',
          push: pushChannelEnabled && wifiEnabled ? 'PENDING' : 'DISABLED',
          buzzer: buzzerEnabled ? 'ACTIVE' : 'INACTIVE',
        },
        maskedRecipients,
        timeline: [{ id: `t0_${Date.now()}`, time: now, message: `Emergency ${eventId} initialized at ${ppmVal} PPM` }],
      };

      setActiveEmergency(initialEvent);
      activeEmergencyRef.current = initialEvent;
      setSosOverlayOpen(true);

      // Parallel execution via Promise.allSettled
      const sosTask = async (): Promise<'SENT' | 'FAILED'> => {
        appendTimeline(`SOS event ${eventId} generated and dispatched.`, 'danger');
        return 'SENT';
      };

      const smsTask = async (): Promise<'SENT' | 'FAILED' | 'DISABLED'> => {
        if (!smsSimEnabled) return 'DISABLED';
        if (!wifiEnabled && !gsmEnabled) {
          appendTimeline('SMS failed: both Wi-Fi and SIM800L GSM links are disabled.', 'warning');
          return 'FAILED';
        }
        const via = gsmEnabled ? 'SIM800L GSM + Cloud' : 'Wi-Fi Cloud Gateway';
        if (mode === 'HARDWARE' && backendReachable && token && !token.startsWith('local_')) {
          try {
            const resp = await apiFetch<{ dispatch?: { sms?: 'SENT' | 'FAILED' } }>(
              '/api/emergencies/trigger',
              {
                method: 'POST',
                body: JSON.stringify({
                  deviceId: activeDevice.deviceId,
                  ppm: ppmVal,
                  mode: 'REAL',
                  realModeConsent,
                }),
              },
              token
            );
            const st = resp.dispatch?.sms || 'FAILED';
            appendTimeline(`SMS channel (${via}): ${st}`, st === 'SENT' ? 'success' : 'warning');
            return st;
          } catch {
            return 'FAILED';
          }
        }
        appendTimeline(
          `SMS notification initiated via ${via} to ${maskedRecipients.length} contact(s).`,
          'success'
        );
        return 'SENT';
      };

      const callTask = async (): Promise<'CONNECTED' | 'FAILED' | 'DISABLED'> => {
        if (!callSimEnabled) {
          setCallStage('IDLE');
          return 'DISABLED';
        }
        if (!wifiEnabled && !gsmEnabled) {
          setCallStage('FAILED');
          appendTimeline('Automated voice call failed: no Wi-Fi or GSM path enabled.', 'warning');
          return 'FAILED';
        }
        setCallStage('DIALING');
        appendTimeline('Automated voice call initiated (dialing contact)...', 'warning');

        callTimersRef.current.push(
          window.setTimeout(() => {
            setCallStage('RINGING');
            appendTimeline('Automated call ringing...', 'info');
          }, 900),
          window.setTimeout(() => {
            setCallStage('CONNECTED');
            appendTimeline('Automated call connected (simulation).', 'success');
          }, 2100),
          window.setTimeout(() => {
            setCallStage('VOICE_PLAYING');
            appendTimeline('Playing emergency LPG voice warning message...', 'info');
            if (
              soundEnabled &&
              !buzzerMuted &&
              typeof window !== 'undefined' &&
              'speechSynthesis' in window
            ) {
              try {
                const utter = new SpeechSynthesisUtterance(
                  'Emergency alert from SmartSniffer. LPG gas leakage has been detected at your registered location. The gas level is currently in the danger zone. Please take immediate safety precautions.'
                );
                utter.rate = 1.02;
                window.speechSynthesis.speak(utter);
              } catch {
                // ignore speech synthesis restrictions
              }
            }
          }, 3100),
          window.setTimeout(() => {
            setCallStage('COMPLETED');
            appendTimeline('Automated voice call completed.', 'success');
          }, 7600)
        );
        return 'CONNECTED';
      };

      const pushTask = async (): Promise<'DELIVERED' | 'FAILED' | 'DISABLED'> => {
        if (!pushChannelEnabled) return 'DISABLED';
        if (!wifiEnabled) {
          appendTimeline('Mobile push failed: Wi-Fi cloud channel is disabled.', 'warning');
          return 'FAILED';
        }
        const res = await dispatchMobilePush(
          'EMERGENCY! LPG GAS LEAKAGE DETECTED',
          `${ppmVal} PPM detected on ${activeDevice.deviceId}. Evacuate safely.`
        );
        appendTimeline(
          `Mobile push notification ${res === 'DELIVERED' ? 'delivered' : 'failed'}.`,
          res === 'DELIVERED' ? 'success' : 'warning'
        );
        return res;
      };

      const [sosRes, smsRes, callRes, pushRes] = await Promise.allSettled([
        sosTask(),
        smsTask(),
        callTask(),
        pushTask(),
      ]);

      const resolvedChannels: EmergencyChannelsState = {
        sos: sosRes.status === 'fulfilled' ? sosRes.value : 'FAILED',
        sms: smsRes.status === 'fulfilled' ? smsRes.value : 'FAILED',
        call: callRes.status === 'fulfilled' ? callRes.value : 'FAILED',
        push: pushRes.status === 'fulfilled' ? pushRes.value : 'FAILED',
        buzzer: buzzerEnabled ? 'ACTIVE' : 'INACTIVE',
      };

      const finalized: EmergencyEvent = {
        ...initialEvent,
        channels: resolvedChannels,
      };
      setActiveEmergency(finalized);
      activeEmergencyRef.current = finalized;
      setEmergencyHistory((prev) => [finalized, ...prev].slice(0, 100));
    },
    [
      activeDevice.deviceId,
      activeDevice.pinConfig.buzzerPin,
      activeDevice.pinConfig.mq6Analog,
      appendTimeline,
      backendReachable,
      buzzerEnabled,
      buzzerMuted,
      callSimEnabled,
      clearCallTimers,
      contacts,
      dispatchMobilePush,
      gsmEnabled,
      mode,
      pushChannelEnabled,
      realModeConsent,
      smsSimEnabled,
      soundEnabled,
      token,
      wifiEnabled,
    ]
  );

  const retryFailedChannels = async () => {
    const current = activeEmergencyRef.current;
    if (!current) return;
    appendTimeline('Retrying failed emergency notification channels...', 'info');
    const updatedChannels = { ...current.channels };
    if (updatedChannels.sms === 'FAILED' && smsSimEnabled && (wifiEnabled || gsmEnabled)) {
      updatedChannels.sms = 'SENT';
      appendTimeline('Retry succeeded: SMS channel marked SENT.', 'success');
    }
    if (updatedChannels.call === 'FAILED' && callSimEnabled && (wifiEnabled || gsmEnabled)) {
      updatedChannels.call = 'CONNECTED';
      setCallStage('CONNECTED');
      appendTimeline('Retry succeeded: Automated call connected.', 'success');
    }
    if (updatedChannels.push === 'FAILED' && pushChannelEnabled && wifiEnabled) {
      updatedChannels.push = await dispatchMobilePush(
        'EMERGENCY RETRY — LPG LEAKAGE',
        `${current.peakPpm} PPM active on ${current.deviceId}.`
      );
    }
    const next = { ...current, channels: updatedChannels };
    setActiveEmergency(next);
    setEmergencyHistory((prev) => prev.map((e) => (e.eventId === next.eventId ? next : e)));
  };

  const resolveEmergency = useCallback(() => {
    clearCallTimers();
    setCallStage('IDLE');
    setSosOverlayOpen(false);
    const current = activeEmergencyRef.current;
    if (!current) return;
    const now = new Date().toISOString();
    const resolved: EmergencyEvent = {
      ...current,
      status: 'RESOLVED',
      resolvedAt: now,
      durationSec: Math.max(
        1,
        Math.round((Date.now() - new Date(current.startedAt).getTime()) / 1000)
      ),
    };
    setActiveEmergency(null);
    activeEmergencyRef.current = null;
    setEmergencyHistory((prev) =>
      prev.map((e) => (e.eventId === resolved.eventId ? resolved : e))
    );
    appendTimeline(`Emergency ${resolved.eventId} resolved.`, 'success');
  }, [appendTimeline, clearCallTimers]);

  const pushAlert = useCallback(
    (ppmVal: number, level: SafetyStatus, source: 'simulation' | 'hardware') => {
      if (level === 'SAFE') {
        lastAlertLevelRef.current = 'SAFE';
        return;
      }

      if (level === 'DANGER') {
        runParallelEmergencyEngine(ppmVal, source);
      }

      const now = Date.now();
      const levelEscalated =
        level !== lastAlertLevelRef.current &&
        (level === 'DANGER' || lastAlertLevelRef.current === 'SAFE');
      const cooldownPassed = now - lastAlertAtRef.current > 8000;

      if (!levelEscalated && !cooldownPassed) return;

      lastAlertLevelRef.current = level;
      lastAlertAtRef.current = now;

      const prefix = source === 'simulation' ? '[SIMULATION] ' : '';
      const alert: AlertEvent = {
        id: `alt_${now}_${Math.random().toString(36).slice(2, 6)}`,
        deviceId: activeDevice.deviceId,
        level,
        ppm: ppmVal,
        message:
          level === 'DANGER'
            ? `${prefix}EMERGENCY! LPG GAS LEAKAGE DETECTED (${ppmVal} PPM)`
            : `${prefix}GAS WARNING: Elevated LPG level (${ppmVal} PPM)`,
        source,
        timestamp: new Date(now).toISOString(),
        acknowledged: false,
      };

      if (source === 'simulation') {
        setDemoAlerts((prev) => [alert, ...prev].slice(0, 150));
      } else {
        setHardwareAlerts((prev) => [alert, ...prev].slice(0, 150));
      }

      if (inAppAlertsEnabled) {
        setActiveToast(alert);
      }

      if (level === 'WARNING' && pushChannelEnabled && wifiEnabled) {
        dispatchMobilePush('SmartSniffer GAS WARNING', alert.message);
      }
    },
    [
      activeDevice.deviceId,
      dispatchMobilePush,
      inAppAlertsEnabled,
      pushChannelEnabled,
      runParallelEmergencyEngine,
      wifiEnabled,
    ]
  );

  // Sync Web Audio buzzer
  useEffect(() => {
    const shouldPlay =
      buzzerEnabled &&
      (mode === 'DEMO' || (mode === 'HARDWARE' && activeDevice.online && Boolean(latestHardwareReading)));
    buzzerAudio.setState(
      shouldPlay ? classification.buzzerMode : 'OFF',
      buzzerMuted,
      soundEnabled
    );
  }, [
    mode,
    buzzerEnabled,
    classification.buzzerMode,
    buzzerMuted,
    soundEnabled,
    activeDevice.online,
    latestHardwareReading,
  ]);

  useEffect(() => {
    return () => {
      buzzerAudio.stop();
      clearCallTimers();
    };
  }, [clearCallTimers]);

  useEffect(() => {
    if (!activeToast) return;
    const t = window.setTimeout(() => setActiveToast(null), 6000);
    return () => window.clearTimeout(t);
  }, [activeToast]);

  // Simulation loop (runs every 1.4s in DEMO mode)
  useEffect(() => {
    if (mode !== 'DEMO') return;

    const timer = window.setInterval(() => {
      setDemoPpm((prev) => {
        let next = prev;
        if (leakActive) {
          const target = 610 + Math.sin(Date.now() / 900) * 90;
          const step = Math.max(18, (target - prev) * 0.28) + (Math.random() * 24 - 10);
          next = Math.min(980, Math.round(prev + step));
        } else if (autoSim) {
          if (prev > 130) {
            next = Math.max(78, Math.round(prev - Math.max(12, (prev - 78) * 0.22)));
          } else {
            const drift = Math.round(Math.sin(Date.now() / 2200) * 6 + (Math.random() * 10 - 5));
            next = Math.min(135, Math.max(42, 82 + drift));
          }
        } else {
          next = prev;
        }

        const cls = classifyPpm(next);
        const reading: SensorReading = {
          id: `sim_${Date.now()}`,
          deviceId: activeDevice.deviceId,
          ppm: next,
          ...cls,
          rssi: wifiEnabled ? -51 - Math.round(Math.random() * 4) : null,
          wifiSsid: wifiEnabled ? 'SmartSniffer-Lab-WiFi' : null,
          source: 'simulation',
          timestamp: new Date().toISOString(),
        };

        setDemoReadings((hist) => [...hist.slice(-500), reading]);
        if (cls.status !== 'SAFE') {
          pushAlert(next, cls.status, 'simulation');
        } else {
          lastAlertLevelRef.current = 'SAFE';
          if (activeEmergencyRef.current?.source === 'simulation') {
            resolveEmergency();
          }
        }
        return next;
      });
    }, 1400);

    return () => window.clearInterval(timer);
  }, [mode, leakActive, autoSim, activeDevice.deviceId, wifiEnabled, pushAlert, resolveEmergency]);

  const recordManualDemoSample = useCallback(
    (ppmVal: number) => {
      const clamped = Math.max(0, Math.min(1000, Math.round(ppmVal)));
      setDemoPpm(clamped);
      const cls = classifyPpm(clamped);
      const reading: SensorReading = {
        id: `sim_m_${Date.now()}`,
        deviceId: activeDevice.deviceId,
        ppm: clamped,
        ...cls,
        rssi: wifiEnabled ? -52 : null,
        wifiSsid: wifiEnabled ? 'SmartSniffer-Lab-WiFi' : null,
        source: 'simulation',
        timestamp: new Date().toISOString(),
      };
      setDemoReadings((hist) => [...hist.slice(-500), reading]);
      if (cls.status !== 'SAFE') {
        pushAlert(clamped, cls.status, 'simulation');
      } else {
        lastAlertLevelRef.current = 'SAFE';
        if (activeEmergencyRef.current?.source === 'simulation') {
          resolveEmergency();
        }
      }
    },
    [activeDevice.deviceId, wifiEnabled, pushAlert, resolveEmergency]
  );

  const refreshHardwareData = useCallback(async () => {
    if (!token || token.startsWith('local_') || !backendReachable) return;
    try {
      const data = await apiFetch<{
        readings: SensorReading[];
        devices: DeviceInfo[];
        alerts: AlertEvent[];
      }>('/api/telemetry', {}, token);
      if (data.devices?.length) setDevices(data.devices);
      setHardwareReadings(data.readings || []);
      setHardwareAlerts(data.alerts || []);
      const cRes = await apiFetch<{ contacts: EmergencyContact[] }>('/api/contacts', {}, token).catch(
        () => null
      );
      if (cRes?.contacts) setContacts(cRes.contacts);
    } catch {
      // keep offline state
    }
  }, [token, backendReachable]);

  useEffect(() => {
    refreshHardwareData();
  }, [refreshHardwareData]);

  useEffect(() => {
    if (!backendReachable) {
      setWsConnected(false);
      return;
    }

    let ws: WebSocket | null = null;
    let reconnectTimer: number | null = null;
    let disposed = false;

    const connect = () => {
      if (disposed) return;
      try {
        ws = new WebSocket(WS_BASE);
        ws.onopen = () => setWsConnected(true);
        ws.onclose = () => {
          setWsConnected(false);
          if (!disposed) reconnectTimer = window.setTimeout(connect, 4000);
        };
        ws.onerror = () => setWsConnected(false);
        ws.onmessage = (event) => {
          try {
            const msg = JSON.parse(event.data);
            if (msg.type === 'snapshot' && msg.payload) {
              if (msg.payload.devices?.length) setDevices(msg.payload.devices);
              if (msg.payload.recentReadings) setHardwareReadings(msg.payload.recentReadings);
            } else if (msg.type === 'hardware_telemetry' && msg.payload) {
              const { reading, device } = msg.payload as {
                reading: SensorReading;
                device: DeviceInfo;
              };
              setHardwareReadings((prev) => [...prev.slice(-500), reading]);
              setDevices((prev) => {
                const idx = prev.findIndex((d) => d.deviceId === device.deviceId);
                if (idx === -1) return [...prev, device];
                const copy = [...prev];
                copy[idx] = device;
                return copy;
              });
              if (reading.status !== 'SAFE') {
                pushAlert(reading.ppm, reading.status, 'hardware');
              } else if (activeEmergencyRef.current?.source === 'hardware') {
                resolveEmergency();
              }
            } else if (msg.type === 'device_status' && msg.payload) {
              setDevices((prev) =>
                prev.map((d) =>
                  d.deviceId === msg.payload.deviceId
                    ? { ...d, online: msg.payload.online, lastSeen: msg.payload.lastSeen }
                    : d
                )
              );
            }
          } catch {
            // ignore
          }
        };
      } catch {
        setWsConnected(false);
      }
    };

    connect();
    return () => {
      disposed = true;
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
      if (ws) ws.close();
    };
  }, [backendReachable, pushAlert, resolveEmergency]);

  const setManualPpm = (ppm: number) => {
    buzzerAudio.unlock();
    setLeakActive(false);
    setAutoSim(false);
    recordManualDemoSample(ppm);
  };

  const adjustPpm = (delta: number) => {
    buzzerAudio.unlock();
    setLeakActive(false);
    setAutoSim(false);
    recordManualDemoSample(demoPpm + delta);
  };

  const triggerLeak = () => {
    buzzerAudio.unlock();
    setAutoSim(true);
    setLeakActive(true);
    if (demoPpm < 420) {
      recordManualDemoSample(465);
    }
  };

  const triggerWarningTest = () => {
    buzzerAudio.unlock();
    setLeakActive(false);
    setAutoSim(false);
    recordManualDemoSample(285);
  };

  const triggerDangerEmergency = () => {
    buzzerAudio.unlock();
    setLeakActive(false);
    setAutoSim(false);
    recordManualDemoSample(520);
  };

  const stopLeak = () => {
    setLeakActive(false);
    setAutoSim(true);
  };

  const resetSimulation = () => {
    setLeakActive(false);
    setAutoSim(true);
    lastAlertLevelRef.current = 'SAFE';
    resolveEmergency();
    recordManualDemoSample(78);
  };

  const resetEmergencyDemo = () => {
    setWifiEnabled(true);
    setGsmEnabled(true);
    setBuzzerEnabled(true);
    setLcdEnabled(true);
    setPushChannelEnabled(true);
    setSmsSimEnabled(true);
    setCallSimEnabled(true);
    resetSimulation();
  };

  const toggleBuzzerMute = () => {
    buzzerAudio.unlock();
    setBuzzerMuted((m) => !m);
  };

  const requestBrowserPermission = async (): Promise<NotificationPermission | 'unsupported'> => {
    if (typeof Notification === 'undefined') {
      setBrowserPermissionState('unsupported');
      return 'unsupported';
    }
    const perm = await Notification.requestPermission();
    setBrowserPermissionState(perm);
    setBrowserAlertsEnabled(perm === 'granted');
    return perm;
  };

  const updatePinConfig = (patch: Partial<PinConfig>) => {
    setPinConfig((prev) => ({ ...prev, ...patch }));
  };

  const addContact = async (input: Omit<EmergencyContact, 'id' | 'maskedPhone'>) => {
    const digits = input.phone.replace(/\D/g, '');
    if (BLOCKED_PUBLIC_NUMBERS.has(digits)) {
      throw new Error('Public emergency numbers (e.g. 112/911) cannot be added.');
    }
    if (token && !token.startsWith('local_') && backendReachable) {
      const res = await apiFetch<{ contact: EmergencyContact }>(
        '/api/contacts',
        { method: 'POST', body: JSON.stringify(input) },
        token
      );
      setContacts((prev) => [...prev, res.contact]);
      return;
    }
    const localContact: EmergencyContact = {
      ...input,
      id: `cnt_${Date.now()}`,
      maskedPhone: maskPhone(input.phone),
      createdAt: new Date().toISOString(),
    };
    setContacts((prev) => [...prev, localContact]);
  };

  const updateContact = async (id: string, patch: Partial<EmergencyContact>) => {
    if (patch.phone && BLOCKED_PUBLIC_NUMBERS.has(patch.phone.replace(/\D/g, ''))) {
      throw new Error('Public emergency numbers cannot be configured.');
    }
    if (token && !token.startsWith('local_') && backendReachable) {
      const res = await apiFetch<{ contact: EmergencyContact }>(
        `/api/contacts/${id}`,
        { method: 'PATCH', body: JSON.stringify(patch) },
        token
      );
      setContacts((prev) => prev.map((c) => (c.id === id ? res.contact : c)));
      return;
    }
    setContacts((prev) =>
      prev.map((c) =>
        c.id === id
          ? {
              ...c,
              ...patch,
              maskedPhone: patch.phone ? maskPhone(patch.phone) : c.maskedPhone,
            }
          : c
      )
    );
  };

  const deleteContact = async (id: string) => {
    if (token && !token.startsWith('local_') && backendReachable) {
      await apiFetch(`/api/contacts/${id}`, { method: 'DELETE' }, token);
    }
    setContacts((prev) => prev.filter((c) => c.id !== id));
  };

  const testContactNotification = async (id: string): Promise<string> => {
    const target = contacts.find((c) => c.id === id);
    if (!target) return 'Contact not found';
    if (mode === 'HARDWARE' && token && !token.startsWith('local_') && backendReachable) {
      const res = await apiFetch<{ result: { detail: string } }>(
        `/api/contacts/${id}/test`,
        { method: 'POST', body: JSON.stringify({ mode: 'REAL', realModeConsent }) },
        token
      );
      return res.result.detail;
    }
    return `Simulated test alert sent to ${target.name} (${target.maskedPhone || maskPhone(target.phone)})`;
  };

  const registerHardwareDevice = async (name: string, location: string): Promise<DeviceInfo> => {
    if (token && !token.startsWith('local_') && backendReachable) {
      const res = await apiFetch<{ device: DeviceInfo }>(
        '/api/devices',
        { method: 'POST', body: JSON.stringify({ name, location, pinConfig }) },
        token
      );
      setDevices((prev) => [...prev, res.device]);
      setActiveDeviceId(res.device.deviceId);
      return res.device;
    }
    const suffix = Math.random().toString(16).slice(2, 6).toUpperCase();
    const localDevice: DeviceInfo = {
      id: `dev_${Date.now()}`,
      deviceId: `SS-ESP8266-${suffix}`,
      name,
      location: location || 'Lab Bench',
      apiKey: `ss_key_${Math.random().toString(36).slice(2, 14)}`,
      online: false,
      lastSeen: null,
      wifiSsid: null,
      rssi: null,
      firmwareVersion: '2.0.0',
      pinConfig: { ...pinConfig },
    };
    setDevices((prev) => [...prev, localDevice]);
    setActiveDeviceId(localDevice.deviceId);
    return localDevice;
  };

  const deleteHardwareDevice = async (deviceId: string) => {
    if (token && !token.startsWith('local_') && backendReachable) {
      await apiFetch(`/api/devices/${deviceId}`, { method: 'DELETE' }, token);
    }
    setDevices((prev) => prev.filter((d) => d.deviceId !== deviceId));
  };

  const acknowledgeAlert = (id: string) => {
    const updater = (list: AlertEvent[]) =>
      list.map((a) => (a.id === id ? { ...a, acknowledged: true } : a));
    if (mode === 'DEMO') setDemoAlerts(updater);
    else setHardwareAlerts(updater);
  };

  const clearAlerts = () => {
    if (mode === 'DEMO') setDemoAlerts([]);
    else setHardwareAlerts([]);
  };

  return (
    <TelemetryContext.Provider
      value={{
        mode,
        setMode,
        currentPpm,
        currentStatus: classification.status,
        buzzerMode:
          buzzerEnabled && (mode === 'DEMO' || Boolean(latestHardwareReading))
            ? classification.buzzerMode
            : 'OFF',
        buzzerActive:
          buzzerEnabled && (mode === 'DEMO' || Boolean(latestHardwareReading))
            ? classification.buzzerActive
            : false,
        lastUpdated,
        readings: mode === 'DEMO' ? demoReadings : hardwareReadings,
        alerts: mode === 'DEMO' ? demoAlerts : hardwareAlerts,
        devices,
        activeDevice,
        setActiveDeviceId,
        pinConfig,
        updatePinConfig,
        autoSim,
        setAutoSim,
        leakActive,
        setManualPpm,
        adjustPpm,
        triggerLeak,
        triggerWarningTest,
        triggerDangerEmergency,
        stopLeak,
        resetSimulation,
        resetEmergencyDemo,
        wifiEnabled,
        setWifiEnabled,
        gsmEnabled,
        setGsmEnabled,
        buzzerEnabled,
        setBuzzerEnabled,
        lcdEnabled,
        setLcdEnabled,
        pushChannelEnabled,
        setPushChannelEnabled,
        smsSimEnabled,
        setSmsSimEnabled,
        callSimEnabled,
        setCallSimEnabled,
        buzzerMuted,
        toggleBuzzerMute,
        soundEnabled,
        setSoundEnabled,
        inAppAlertsEnabled,
        setInAppAlertsEnabled,
        browserAlertsEnabled,
        browserPermissionState,
        requestBrowserPermission,
        acknowledgeAlert,
        clearAlerts,
        activeEmergency,
        emergencyHistory,
        emergencyTimeline,
        sosOverlayOpen,
        setSosOverlayOpen,
        callStage,
        retryFailedChannels,
        resolveEmergency,
        locationLabel,
        setLocationLabel,
        locationPermissionGranted,
        setLocationPermissionGranted,
        realModeConsent,
        setRealModeConsent,
        contacts,
        addContact,
        updateContact,
        deleteContact,
        testContactNotification,
        canInstallPwa: Boolean(installPromptEvent),
        installPwa,
        activeToast,
        dismissToast: () => setActiveToast(null),
        wsConnected,
        refreshHardwareData,
        registerHardwareDevice,
        deleteHardwareDevice,
      }}
    >
      {children}
    </TelemetryContext.Provider>
  );
}

export function useTelemetry() {
  const ctx = useContext(TelemetryContext);
  if (!ctx) throw new Error('useTelemetry must be used inside TelemetryProvider');
  return ctx;
}
