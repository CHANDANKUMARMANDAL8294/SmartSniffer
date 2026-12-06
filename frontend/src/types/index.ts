export type SafetyStatus = 'SAFE' | 'WARNING' | 'DANGER';
export type OperatingMode = 'DEMO' | 'HARDWARE';
export type BuzzerMode = 'OFF' | 'INTERMITTENT' | 'CONTINUOUS';
export type TimeRange = '1m' | '5m' | '15m' | '1h' | '24h';

export interface PinConfig {
  mq6Analog: string;
  buzzerPin: string;
  lcdSda: string;
  lcdScl: string;
  statusLedPin: string;
  gsmTx: string;
  gsmRx: string;
}

export type ChannelDeliveryStatus = 'IDLE' | 'PENDING' | 'SENT' | 'CONNECTED' | 'DELIVERED' | 'FAILED' | 'DISABLED';
export type BuzzerChannelStatus = 'ACTIVE' | 'INACTIVE';
export type CallProgressStage = 'IDLE' | 'DIALING' | 'RINGING' | 'CONNECTED' | 'VOICE_PLAYING' | 'COMPLETED' | 'FAILED';

export interface EmergencyChannelsState {
  sos: ChannelDeliveryStatus;
  sms: ChannelDeliveryStatus;
  call: ChannelDeliveryStatus;
  push: ChannelDeliveryStatus;
  buzzer: BuzzerChannelStatus;
}

export interface EmergencyTimelineEntry {
  id: string;
  time: string;
  message: string;
  level?: 'info' | 'warning' | 'danger' | 'success';
}

export interface EmergencyContact {
  id: string;
  name: string;
  phone: string;
  maskedPhone?: string;
  role: 'Primary' | 'Secondary' | 'Family';
  enabled: boolean;
  verified: boolean;
  createdAt?: string;
}

export interface EmergencyEvent {
  id: string;
  eventId: string;
  deviceId: string;
  startedAt: string;
  resolvedAt: string | null;
  peakPpm: number;
  durationSec: number;
  status: 'ACTIVE' | 'RESOLVED';
  source: 'simulation' | 'hardware';
  channels: EmergencyChannelsState;
  maskedRecipients: string[];
  timeline: EmergencyTimelineEntry[];
}

export interface SensorReading {
  id: string;
  deviceId: string;
  ppm: number;
  status: SafetyStatus;
  buzzerMode: BuzzerMode;
  buzzerActive: boolean;
  rssi?: number | null;
  wifiSsid?: string | null;
  source: 'simulation' | 'hardware';
  timestamp: string;
}

export interface AlertEvent {
  id: string;
  deviceId: string;
  level: SafetyStatus;
  ppm: number;
  message: string;
  source: 'simulation' | 'hardware';
  timestamp: string;
  acknowledged?: boolean;
}

export interface DeviceInfo {
  id: string;
  deviceId: string;
  name: string;
  location: string;
  apiKey: string;
  online: boolean;
  lastSeen: string | null;
  wifiSsid: string | null;
  rssi: number | null;
  firmwareVersion: string;
  pinConfig: PinConfig;
  createdAt?: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: string;
}

export type CircuitComponentId =
  | 'nodemcu'
  | 'mq6'
  | 'buzzer'
  | 'lcd'
  | 'power'
  | 'breadboard'
  | 'led'
  | 'gsm'
  | 'gsmPower';
