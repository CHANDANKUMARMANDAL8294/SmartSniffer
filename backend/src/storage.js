import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '../data');
const DB_PATH = path.join(DATA_DIR, 'db.json');

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password, storedHash) {
  const [salt, keyHex] = storedHash.split(':');
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

const DEFAULT_PIN_CONFIG = {
  mq6Analog: 'A0',
  buzzerPin: 'D5',
  lcdSda: 'D2',
  lcdScl: 'D1',
  statusLedPin: 'D6',
  gsmTx: 'D7',
  gsmRx: 'D8',
};

function createInitialDb() {
  const demoUserId = 'usr_demo_01';
  return {
    users: [
      {
        id: demoUserId,
        name: 'SmartSniffer Demo User',
        email: 'demo@smartsniffer.io',
        passwordHash: hashPassword('SmartSniffer2026!'),
        role: 'engineer',
        createdAt: new Date().toISOString(),
      },
    ],
    devices: [
      {
        id: 'dev_01',
        deviceId: 'SS-ESP8266-01',
        name: 'Kitchen Prototype Node',
        location: 'IoT Lab Bench A',
        apiKey: 'ss_key_demo_esp8266_01',
        ownerId: demoUserId,
        online: false,
        lastSeen: null,
        wifiSsid: null,
        rssi: null,
        gsmEnabled: true,
        firmwareVersion: '2.0.0',
        pinConfig: { ...DEFAULT_PIN_CONFIG },
        createdAt: new Date().toISOString(),
      },
    ],
    readings: [],
    alerts: [],
    emergencyContacts: [],
    emergencyEvents: [],
    pushSubscriptions: [],
  };
}

let dbCache = null;

function migrateDbShape(db) {
  if (!Array.isArray(db.emergencyContacts)) db.emergencyContacts = [];
  if (!Array.isArray(db.emergencyEvents)) db.emergencyEvents = [];
  if (!Array.isArray(db.pushSubscriptions)) db.pushSubscriptions = [];
  if (Array.isArray(db.devices)) {
    db.devices = db.devices.map((d) => ({
      ...d,
      gsmEnabled: d.gsmEnabled ?? true,
      pinConfig: { ...DEFAULT_PIN_CONFIG, ...(d.pinConfig || {}) },
    }));
  }
  return db;
}

export function loadDb() {
  if (dbCache) return dbCache;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_PATH)) {
    dbCache = createInitialDb();
    saveDb(dbCache);
    return dbCache;
  }
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf8');
    dbCache = migrateDbShape(JSON.parse(raw));
    return dbCache;
  } catch {
    dbCache = createInitialDb();
    saveDb(dbCache);
    return dbCache;
  }
}

export function saveDb(db = dbCache) {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmpPath, DB_PATH);
}
