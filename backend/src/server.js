import 'dotenv/config';
import http from 'node:http';
import crypto from 'node:crypto';
import express from 'express';
import cors from 'cors';
import { WebSocketServer } from 'ws';
import { loadDb, saveDb, hashPassword, verifyPassword } from './storage.js';
import { signToken, requireAuth } from './auth.js';
import {
  dispatchParallelEmergency,
  isBlockedEmergencyNumber,
  maskPhoneNumber,
  sendEmergencySMS,
  sendPushNotification,
} from './services/emergencyService.js';

const PORT = Number(process.env.PORT || 4000);
const CORS_ORIGIN = process.env.CORS_ORIGIN || '*';
const HEARTBEAT_TIMEOUT_MS = Number(process.env.HEARTBEAT_TIMEOUT_MS || 15000);

const app = express();
app.use(cors({ origin: CORS_ORIGIN === '*' ? true : CORS_ORIGIN.split(',') }));
app.use(express.json());

function classifyGasLevel(ppm) {
  if (ppm >= 400) {
    return { status: 'DANGER', buzzerMode: 'CONTINUOUS', buzzerActive: true };
  }
  if (ppm >= 200) {
    return { status: 'WARNING', buzzerMode: 'INTERMITTENT', buzzerActive: true };
  }
  return { status: 'SAFE', buzzerMode: 'OFF', buzzerActive: false };
}

function sanitizeUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  };
}

function computeDeviceOnline(device) {
  if (!device.lastSeen) return false;
  return Date.now() - new Date(device.lastSeen).getTime() <= HEARTBEAT_TIMEOUT_MS;
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'smartsniffer-backend',
    timestamp: new Date().toISOString(),
    heartbeatTimeoutMs: HEARTBEAT_TIMEOUT_MS,
  });
});

// Auth routes
app.post('/api/auth/register', (req, res) => {
  const { name, email, password } = req.body || {};
  if (!name || !email || !password || password.length < 6) {
    return res.status(400).json({ error: 'Name, valid email, and password (min 6 chars) are required' });
  }
  const db = loadDb();
  const normalizedEmail = String(email).trim().toLowerCase();
  if (db.users.some((u) => u.email === normalizedEmail)) {
    return res.status(409).json({ error: 'An account with this email already exists' });
  }

  const user = {
    id: `usr_${crypto.randomBytes(6).toString('hex')}`,
    name: String(name).trim(),
    email: normalizedEmail,
    passwordHash: hashPassword(password),
    role: 'engineer',
    createdAt: new Date().toISOString(),
  };
  db.users.push(user);
  saveDb(db);

  const token = signToken({ sub: user.id, email: user.email, name: user.name });
  res.status(201).json({ token, user: sanitizeUser(user) });
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }
  const db = loadDb();
  const normalizedEmail = String(email).trim().toLowerCase();
  const user = db.users.find((u) => u.email === normalizedEmail);
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }
  const token = signToken({ sub: user.id, email: user.email, name: user.name });
  res.json({ token, user: sanitizeUser(user) });
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  const db = loadDb();
  const user = db.users.find((u) => u.id === req.user.sub);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json({ user: sanitizeUser(user) });
});

// Devices routes
app.get('/api/devices', requireAuth, (req, res) => {
  const db = loadDb();
  const devices = db.devices.map((d) => ({
    ...d,
    online: computeDeviceOnline(d),
  }));
  res.json({ devices });
});

app.post('/api/devices', requireAuth, (req, res) => {
  const { name, location, pinConfig } = req.body || {};
  if (!name || !String(name).trim()) {
    return res.status(400).json({ error: 'Device name is required' });
  }
  const db = loadDb();
  const suffix = crypto.randomBytes(2).toString('hex').toUpperCase();
  const device = {
    id: `dev_${crypto.randomBytes(5).toString('hex')}`,
    deviceId: `SS-ESP8266-${suffix}`,
    name: String(name).trim(),
    location: String(location || 'Unassigned Location').trim(),
    apiKey: `ss_key_${crypto.randomBytes(12).toString('hex')}`,
    ownerId: req.user.sub,
    online: false,
    lastSeen: null,
    wifiSsid: null,
    rssi: null,
    gsmEnabled: true,
    firmwareVersion: '2.0.0',
    pinConfig: pinConfig || {
      mq6Analog: 'A0',
      buzzerPin: 'D5',
      lcdSda: 'D2',
      lcdScl: 'D1',
      statusLedPin: 'D6',
      gsmTx: 'D7',
      gsmRx: 'D8',
    },
    createdAt: new Date().toISOString(),
  };
  db.devices.push(device);
  saveDb(db);
  res.status(201).json({ device });
});

app.patch('/api/devices/:deviceId', requireAuth, (req, res) => {
  const db = loadDb();
  const device = db.devices.find((d) => d.deviceId === req.params.deviceId);
  if (!device) return res.status(404).json({ error: 'Device not found' });
  const { name, location, pinConfig, gsmEnabled } = req.body || {};
  if (name) device.name = String(name).trim();
  if (location !== undefined) device.location = String(location).trim();
  if (typeof gsmEnabled === 'boolean') device.gsmEnabled = gsmEnabled;
  if (pinConfig) device.pinConfig = { ...device.pinConfig, ...pinConfig };
  saveDb(db);
  res.json({ device: { ...device, online: computeDeviceOnline(device) } });
});

app.delete('/api/devices/:deviceId', requireAuth, (req, res) => {
  const db = loadDb();
  const idx = db.devices.findIndex((d) => d.deviceId === req.params.deviceId);
  if (idx === -1) return res.status(404).json({ error: 'Device not found' });
  const [removed] = db.devices.splice(idx, 1);
  saveDb(db);
  res.json({ deleted: removed.deviceId });
});

// Real hardware telemetry ingestion (ESP8266 -> HTTP POST -> WebSocket broadcast)
app.post('/api/telemetry', async (req, res) => {
  const body = req.body || {};
  const deviceId = req.headers['x-device-id'] || body.deviceId;
  const apiKey = req.headers['x-api-key'] || body.apiKey;
  const rawPpm = Number(body.ppm);

  if (!deviceId || !apiKey) {
    return res.status(401).json({ error: 'Missing deviceId or apiKey' });
  }
  if (!Number.isFinite(rawPpm) || rawPpm < 0 || rawPpm > 10000) {
    return res.status(400).json({ error: 'Invalid ppm value (expected 0..10000)' });
  }

  const db = loadDb();
  const device = db.devices.find((d) => d.deviceId === deviceId && d.apiKey === apiKey);
  if (!device) {
    return res.status(403).json({ error: 'Invalid device credentials' });
  }

  const ppm = Math.round(rawPpm);
  const now = new Date().toISOString();
  const classification = classifyGasLevel(ppm);

  device.lastSeen = now;
  device.online = true;
  if (body.wifiSsid) device.wifiSsid = String(body.wifiSsid);
  if (Number.isFinite(Number(body.rssi))) device.rssi = Number(body.rssi);
  if (body.firmwareVersion) device.firmwareVersion = String(body.firmwareVersion);

  const reading = {
    id: `rd_${crypto.randomBytes(6).toString('hex')}`,
    deviceId: device.deviceId,
    ppm,
    status: classification.status,
    buzzerMode: classification.buzzerMode,
    buzzerActive: classification.buzzerActive,
    rssi: device.rssi,
    wifiSsid: device.wifiSsid,
    source: 'hardware',
    timestamp: now,
  };

  db.readings.push(reading);
  if (db.readings.length > 2000) {
    db.readings = db.readings.slice(-2000);
  }

  if (classification.status === 'WARNING' || classification.status === 'DANGER') {
    const alert = {
      id: `alt_${crypto.randomBytes(5).toString('hex')}`,
      deviceId: device.deviceId,
      level: classification.status,
      ppm,
      message:
        classification.status === 'DANGER'
          ? `Hardware DANGER alert: ${ppm} PPM detected on ${device.name}`
          : `Hardware WARNING alert: ${ppm} PPM detected on ${device.name}`,
      source: 'hardware',
      timestamp: now,
    };
    db.alerts.unshift(alert);
    if (db.alerts.length > 200) db.alerts = db.alerts.slice(0, 200);
  }

  // Deduplicated Emergency Notification Engine for real hardware DANGER
  let activeEvent = db.emergencyEvents.find(
    (e) => e.deviceId === device.deviceId && e.status === 'ACTIVE' && e.source === 'hardware'
  );
  if (classification.status === 'DANGER') {
    if (!activeEvent) {
      const eventId = `EMG-${Date.now().toString().slice(-6)}`;
      activeEvent = {
        id: `ev_${crypto.randomBytes(5).toString('hex')}`,
        eventId,
        deviceId: device.deviceId,
        startedAt: now,
        resolvedAt: null,
        peakPpm: ppm,
        durationSec: 0,
        status: 'ACTIVE',
        source: 'hardware',
        channels: { sos: 'PENDING', sms: 'PENDING', call: 'PENDING', push: 'PENDING', buzzer: 'ACTIVE' },
        maskedRecipients: db.emergencyContacts
          .filter((c) => c.enabled)
          .map((c) => `${c.name} (${maskPhoneNumber(c.phone)})`),
        timeline: [
          { time: now, message: `Hardware DANGER detected (${ppm} PPM) on ${device.deviceId}` },
        ],
      };
      const dispatch = await dispatchParallelEmergency({
        event: activeEvent,
        device,
        contacts: db.emergencyContacts,
        subscriptions: db.pushSubscriptions,
        mode: 'REAL',
        realModeConsent: Boolean(body.realModeConsent),
      });
      activeEvent.channels = {
        sos: dispatch.sos,
        sms: dispatch.sms,
        call: dispatch.call,
        push: dispatch.push,
        buzzer: dispatch.buzzer,
      };
      activeEvent.timeline.push({
        time: new Date().toISOString(),
        message: `Parallel engine completed: SOS=${dispatch.sos}, SMS=${dispatch.sms}, CALL=${dispatch.call}, PUSH=${dispatch.push}`,
      });
      db.emergencyEvents.unshift(activeEvent);
      broadcastWs({ type: 'emergency_triggered', payload: activeEvent });
    } else {
      activeEvent.peakPpm = Math.max(activeEvent.peakPpm, ppm);
      activeEvent.durationSec = Math.round(
        (Date.now() - new Date(activeEvent.startedAt).getTime()) / 1000
      );
    }
  } else if (activeEvent && classification.status === 'SAFE') {
    activeEvent.status = 'RESOLVED';
    activeEvent.resolvedAt = now;
    activeEvent.durationSec = Math.round(
      (Date.now() - new Date(activeEvent.startedAt).getTime()) / 1000
    );
    activeEvent.timeline.push({ time: now, message: 'Gas level returned to SAFE zone; event resolved.' });
  }

  saveDb(db);

  broadcastWs({
    type: 'hardware_telemetry',
    payload: {
      reading,
      device: { ...device, online: true },
    },
  });

  res.json({
    ok: true,
    reading,
    thresholds: { warning: 200, danger: 400 },
    buzzerMode: classification.buzzerMode,
    emergencyEventId: activeEvent?.eventId || null,
  });
});

// Emergency Contacts CRUD
app.get('/api/contacts', requireAuth, (req, res) => {
  const db = loadDb();
  res.json({
    contacts: db.emergencyContacts.map((c) => ({
      ...c,
      maskedPhone: maskPhoneNumber(c.phone),
    })),
  });
});

app.post('/api/contacts', requireAuth, (req, res) => {
  const { name, phone, role = 'Primary', enabled = true, verified = false } = req.body || {};
  if (!name || !phone || String(phone).replace(/\D/g, '').length < 7) {
    return res.status(400).json({ error: 'Valid contact name and phone number are required' });
  }
  if (isBlockedEmergencyNumber(phone)) {
    return res.status(400).json({ error: 'Public emergency numbers (e.g. 112/911) cannot be added' });
  }
  const db = loadDb();
  const contact = {
    id: `cnt_${crypto.randomBytes(5).toString('hex')}`,
    name: String(name).trim(),
    phone: String(phone).trim(),
    role: ['Primary', 'Secondary', 'Family'].includes(role) ? role : 'Family',
    enabled: Boolean(enabled),
    verified: Boolean(verified),
    createdAt: new Date().toISOString(),
  };
  db.emergencyContacts.push(contact);
  saveDb(db);
  res.status(201).json({ contact: { ...contact, maskedPhone: maskPhoneNumber(contact.phone) } });
});

app.patch('/api/contacts/:id', requireAuth, (req, res) => {
  const db = loadDb();
  const contact = db.emergencyContacts.find((c) => c.id === req.params.id);
  if (!contact) return res.status(404).json({ error: 'Contact not found' });
  const { name, phone, role, enabled, verified } = req.body || {};
  if (phone !== undefined) {
    if (isBlockedEmergencyNumber(phone)) {
      return res.status(400).json({ error: 'Public emergency numbers cannot be configured' });
    }
    contact.phone = String(phone).trim();
  }
  if (name !== undefined) contact.name = String(name).trim();
  if (role !== undefined) contact.role = role;
  if (typeof enabled === 'boolean') contact.enabled = enabled;
  if (typeof verified === 'boolean') contact.verified = verified;
  saveDb(db);
  res.json({ contact: { ...contact, maskedPhone: maskPhoneNumber(contact.phone) } });
});

app.delete('/api/contacts/:id', requireAuth, (req, res) => {
  const db = loadDb();
  const idx = db.emergencyContacts.findIndex((c) => c.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Contact not found' });
  db.emergencyContacts.splice(idx, 1);
  saveDb(db);
  res.json({ deleted: req.params.id });
});

app.post('/api/contacts/:id/test', requireAuth, async (req, res) => {
  const db = loadDb();
  const contact = db.emergencyContacts.find((c) => c.id === req.params.id);
  if (!contact) return res.status(404).json({ error: 'Contact not found' });
  const { mode = 'DEMO', realModeConsent = false } = req.body || {};
  const result = await sendEmergencySMS({
    contacts: [contact],
    event: { eventId: 'TEST-PING', deviceId: 'SS-ESP8266-01', peakPpm: 0, startedAt: new Date().toISOString() },
    mode,
    realModeConsent,
  });
  res.json({ ok: true, result });
});

// Emergency History & Parallel Engine Endpoints
app.get('/api/emergencies', requireAuth, (_req, res) => {
  const db = loadDb();
  res.json({ events: db.emergencyEvents.slice(0, 100) });
});

app.post('/api/emergencies/trigger', requireAuth, async (req, res) => {
  const { deviceId = 'SS-ESP8266-01', ppm = 500, mode = 'DEMO', realModeConsent = false } = req.body || {};
  const db = loadDb();
  const device = db.devices.find((d) => d.deviceId === deviceId) || db.devices[0];
  const now = new Date().toISOString();
  const event = {
    id: `ev_${crypto.randomBytes(5).toString('hex')}`,
    eventId: `EMG-${Date.now().toString().slice(-6)}`,
    deviceId: device?.deviceId || deviceId,
    startedAt: now,
    resolvedAt: null,
    peakPpm: Number(ppm),
    durationSec: 0,
    status: 'ACTIVE',
    source: mode === 'DEMO' ? 'simulation' : 'hardware',
    channels: { sos: 'PENDING', sms: 'PENDING', call: 'PENDING', push: 'PENDING', buzzer: 'ACTIVE' },
    maskedRecipients: db.emergencyContacts
      .filter((c) => c.enabled)
      .map((c) => `${c.name} (${maskPhoneNumber(c.phone)})`),
    timeline: [{ time: now, message: `Emergency triggered at ${ppm} PPM (${mode})` }],
  };
  const dispatch = await dispatchParallelEmergency({
    event,
    device,
    contacts: db.emergencyContacts,
    subscriptions: db.pushSubscriptions,
    mode,
    realModeConsent,
  });
  event.channels = {
    sos: dispatch.sos,
    sms: dispatch.sms,
    call: dispatch.call,
    push: dispatch.push,
    buzzer: dispatch.buzzer,
  };
  db.emergencyEvents.unshift(event);
  if (db.emergencyEvents.length > 200) db.emergencyEvents = db.emergencyEvents.slice(0, 200);
  saveDb(db);
  broadcastWs({ type: 'emergency_triggered', payload: event });
  res.status(201).json({ event, dispatch });
});

app.post('/api/emergencies/:eventId/resolve', requireAuth, (req, res) => {
  const db = loadDb();
  const event = db.emergencyEvents.find((e) => e.eventId === req.params.eventId);
  if (!event) return res.status(404).json({ error: 'Emergency event not found' });
  const now = new Date().toISOString();
  event.status = 'RESOLVED';
  event.resolvedAt = now;
  event.durationSec = Math.max(
    1,
    Math.round((Date.now() - new Date(event.startedAt).getTime()) / 1000)
  );
  event.timeline.push({ time: now, message: 'Operator resolved emergency event.' });
  saveDb(db);
  res.json({ event });
});

app.post('/api/push/subscribe', requireAuth, async (req, res) => {
  const { subscription } = req.body || {};
  if (!subscription || !subscription.endpoint) {
    return res.status(400).json({ error: 'Valid push subscription object required' });
  }
  const db = loadDb();
  if (!db.pushSubscriptions.some((s) => s.endpoint === subscription.endpoint)) {
    db.pushSubscriptions.push({ ...subscription, createdAt: new Date().toISOString() });
    saveDb(db);
  }
  const pushSummary = await sendPushNotification({
    subscriptions: db.pushSubscriptions,
    event: { eventId: 'SUBSCRIPTION-SYNC' },
  });
  res.json({ ok: true, count: db.pushSubscriptions.length, pushSummary });
});

app.get('/api/telemetry', requireAuth, (req, res) => {
  const db = loadDb();
  const deviceId = req.query.deviceId;
  const limit = Math.min(Number(req.query.limit || 200), 1000);
  const readings = deviceId
    ? db.readings.filter((r) => r.deviceId === deviceId)
    : db.readings;
  const devices = db.devices.map((d) => ({
    ...d,
    online: computeDeviceOnline(d),
  }));
  res.json({
    readings: readings.slice(-limit),
    devices,
    alerts: db.alerts.slice(0, 50),
  });
});

// HTTP + WebSocket Server
const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

function broadcastWs(message) {
  const raw = JSON.stringify(message);
  for (const client of wss.clients) {
    if (client.readyState === 1) {
      client.send(raw);
    }
  }
}

wss.on('connection', (ws) => {
  const db = loadDb();
  const devices = db.devices.map((d) => ({
    ...d,
    online: computeDeviceOnline(d),
  }));
  const latestReading = db.readings.length > 0 ? db.readings[db.readings.length - 1] : null;
  ws.send(
    JSON.stringify({
      type: 'snapshot',
      payload: {
        devices,
        latestReading,
        recentReadings: db.readings.slice(-60),
      },
    })
  );

  ws.on('message', (data) => {
    try {
      const msg = JSON.parse(data.toString());
      if (msg?.type === 'ping') {
        ws.send(JSON.stringify({ type: 'pong', timestamp: new Date().toISOString() }));
      }
    } catch {
      // Ignore malformed client frames
    }
  });
});

// Periodically detect real hardware offline transitions
setInterval(() => {
  const db = loadDb();
  let changed = false;
  for (const device of db.devices) {
    const isOnline = computeDeviceOnline(device);
    if (device.online !== isOnline) {
      device.online = isOnline;
      changed = true;
      broadcastWs({
        type: 'device_status',
        payload: { deviceId: device.deviceId, online: isOnline, lastSeen: device.lastSeen },
      });
    }
  }
  if (changed) saveDb(db);
}, 3000);

server.listen(PORT, () => {
  console.log(`SmartSniffer backend listening on http://localhost:${PORT} (WS at /ws)`);
});
