# SmartSniffer 2.0 – Advanced 3D IoT LPG Gas Detection & Emergency Response System

Full-stack IoT emergency response web application featuring an interactive **3D Circuit Lab** (NodeMCU ESP8266, MQ-6, 5V Active Buzzer, I2C 16x2 LCD, 5V Power Supply, Breadboard, **Optional SIM800L GSM Module**, and **Dedicated 4.0V 2A GSM Power Supply**), an **Emergency Control Room**, a **Simultaneous Parallel Emergency Notification Engine** (`Promise.allSettled` across SOS, SMS, Automated Call, Web/PWA Push, and Buzzer), **Mobile SOS Full-Screen Overlay**, **Emergency Contact Management**, **PWA Service Worker**, **Recharts** analytics & emergency history, **JWT Auth**, a **Node.js + Express + WebSocket** backend with Twilio-ready server services, and **ESP8266 + SIM800L Arduino Firmware**.

---

## Project Structure

```
smartsniffer/
├── frontend/               # React + Vite + TypeScript + Tailwind + Three.js
│   ├── src/
│   │   ├── components/
│   │   │   ├── three/      # 3D LPG Hero & Interactive 3D Circuit Lab
│   │   │   ├── Navbar.tsx
│   │   │   ├── SimulationPanel.tsx
│   │   │   ├── StatusBadge.tsx
│   │   │   ├── AlertToaster.tsx
│   │   │   └── ProtectedRoute.tsx
│   │   ├── context/        # AuthContext & TelemetryContext (Demo + Hardware WS)
│   │   ├── pages/          # Landing, 3D Circuit Lab, Dashboard, Monitoring, Analytics, Devices, Settings, About, Auth
│   │   └── utils/          # API client & Web Audio piezo buzzer synthesizer
│   └── .env.example
├── backend/                # Node.js + Express + WebSocket server
│   ├── src/
│   │   ├── server.js       # REST API + /ws live telemetry broadcast
│   │   ├── auth.js         # Scrypt password hashing + HMAC-SHA256 JWT
│   │   └── storage.js      # JSON persistence (data/db.json)
│   └── .env.example
└── firmware/
    ├── SmartSniffer_ESP8266/
    │   └── SmartSniffer_ESP8266.ino
    └── README.md
```

---

## Prerequisites

- **Node.js** v18+ (tested on v22.19.0) and **npm**
- **Arduino IDE 2.x** with ESP8266 Board Package (only required when flashing physical NodeMCU hardware)

---

## Environment Variables

### Backend (`backend/.env`)
Copy `backend/.env.example` to `backend/.env`:
```env
PORT=4000
JWT_SECRET=smartsniffer-dev-secret-change-in-production
CORS_ORIGIN=http://localhost:5173,http://127.0.0.1:5173
HEARTBEAT_TIMEOUT_MS=15000
TWILIO_ACCOUNT_SID=
TWILIO_AUTH_TOKEN=
TWILIO_FROM_NUMBER=
```

### Frontend (`frontend/.env`)
Copy `frontend/.env.example` to `frontend/.env`:
```env
VITE_API_URL=http://localhost:4000
VITE_WS_URL=ws://localhost:4000/ws
```

---

## Installation & Running Locally

### 1. Start the Backend Server
```bash
cd backend
npm install
npm run dev
```
The backend starts at `http://localhost:4000` with WebSocket endpoint `ws://localhost:4000/ws`.

Default seeded demo credentials:
- **Email:** `demo@smartsniffer.io`
- **Password:** `SmartSniffer2026!`
- **Seeded Device ID:** `SS-ESP8266-01`
- **Seeded Device API Key:** `ss_key_demo_esp8266_01`

### 2. Start the Frontend Web App
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## Operating Modes

- **DEMO / SIMULATION MODE**: Runs completely in-browser without physical hardware. Use the PPM slider, `Trigger Gas Leak`, `Stop Gas Leak`, `Test Warning`, `Auto Drift / Manual`, and `Mute Buzzer` controls to observe the 3D LCD, MQ-6 sensor glow, piezo buzzer vibrations/audio, animated 3D wire pulses, and live charts react simultaneously.
- **REAL HARDWARE MODE**: Listens strictly to real ESP8266 `POST /api/telemetry` packets forwarded via WebSocket. Devices remain honestly `OFFLINE` until an actual ESP8266 posts a valid reading.

---

## Gas Concentration Thresholds

| Status | PPM Range | Local Buzzer | UI & LCD Behavior |
|---|---|---|---|
| **SAFE** | `0 – 199 PPM` | `OFF` | Emerald Green indicator, normal readings |
| **WARNING** | `200 – 399 PPM` | `INTERMITTENT` | Amber alert, pulsing buzzer & LED, warning toast |
| **DANGER** | `400+ PPM` | `CONTINUOUS` | Red emergency banner, continuous alarm, instant alert |

> **Scope Disclaimer:** SmartSniffer covers gas leakage detection, local buzzer/I2C LCD alerts, and remote dashboard monitoring only. It does not include an automatic gas shutoff valve or mains power-cut relay.

---

## ESP8266 Hardware Integration

See [`firmware/README.md`](./firmware/README.md) and [`firmware/SmartSniffer_ESP8266/SmartSniffer_ESP8266.ino`](./firmware/SmartSniffer_ESP8266/SmartSniffer_ESP8266.ino) for wiring pinouts, voltage-level compatibility warnings (3.3V ESP8266 logic vs 5V peripherals), and Arduino IDE flashing steps.

You can also test hardware ingestion from a terminal using `curl`:
```bash
curl -X POST http://localhost:4000/api/telemetry \
  -H "Content-Type: application/json" \
  -H "X-Device-Id: SS-ESP8266-01" \
  -H "X-Api-Key: ss_key_demo_esp8266_01" \
  -d "{\"ppm\": 435, \"wifiSsid\": \"Lab-WiFi\", \"rssi\": -52}"
```
