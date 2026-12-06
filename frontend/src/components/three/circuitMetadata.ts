import type { CircuitComponentId, PinConfig } from '../../types';

export interface ComponentMetadata {
  id: CircuitComponentId;
  name: string;
  shortLabel: string;
  role: string;
  description: string;
  specs: string[];
  connections: (pins: PinConfig) => Array<{
    fromPin: string;
    toTarget: string;
    wireColor: string;
    wireLabel: string;
    configurable?: boolean;
  }>;
  safetyNote?: string;
}

export const CIRCUIT_COMPONENTS: Record<CircuitComponentId, ComponentMetadata> = {
  nodemcu: {
    id: 'nodemcu',
    name: 'NodeMCU ESP8266 (ESP-12E)',
    shortLabel: 'NodeMCU ESP8266',
    role: 'Central Wi-Fi Microcontroller & Telemetry Controller',
    description:
      'Reads analog gas voltage from the MQ-6 sensor on A0, evaluates SAFE/WARNING/DANGER thresholds, drives the active buzzer and I2C LCD locally, and streams real-time readings over Wi-Fi.',
    specs: [
      'MCU: Tensilica L106 32-bit RISC @ 80/160 MHz',
      'Wi-Fi: IEEE 802.11 b/g/n (2.4 GHz integrated antenna)',
      'Logic Level: 3.3V (GPIO pins are NOT 5V tolerant)',
      'ADC: 1x 10-bit Analog Input (A0)',
      'USB-UART: CP2102 / CH340 bridge via Micro-USB',
    ],
    connections: (pins) => [
      { fromPin: 'A0 (ADC)', toTarget: 'MQ-6 AOUT', wireColor: 'Yellow', wireLabel: 'Analog Gas Signal' },
      { fromPin: `${pins.lcdSda} (SDA)`, toTarget: 'I2C LCD SDA', wireColor: 'Green', wireLabel: 'I2C Data (Configurable)', configurable: true },
      { fromPin: `${pins.lcdScl} (SCL)`, toTarget: 'I2C LCD SCL', wireColor: 'Blue', wireLabel: 'I2C Clock (Configurable)', configurable: true },
      { fromPin: `${pins.buzzerPin}`, toTarget: 'Active Buzzer (+)', wireColor: 'Blue', wireLabel: 'Digital Alarm Out (Configurable)', configurable: true },
      { fromPin: `${pins.statusLedPin}`, toTarget: 'Status LED (+)', wireColor: 'Green', wireLabel: 'Alert LED (Configurable)', configurable: true },
      { fromPin: `${pins.gsmTx} (TX)`, toTarget: 'SIM800L RXD (via divider)', wireColor: 'Magenta', wireLabel: 'GSM UART TX (Configurable)', configurable: true },
      { fromPin: `${pins.gsmRx} (RX)`, toTarget: 'SIM800L TXD', wireColor: 'Purple', wireLabel: 'GSM UART RX (Configurable)', configurable: true },
      { fromPin: 'VIN / GND', toTarget: '5V Power Rail', wireColor: 'Red / Black', wireLabel: 'Board Power & Common Ground' },
    ],
    safetyNote:
      'ESP8266 operates at 3.3V logic. Verify voltage dividers on A0 and level shifting/transistor drivers before connecting 5V peripherals.',
  },
  mq6: {
    id: 'mq6',
    name: 'MQ-6 LPG Gas Sensor Module',
    shortLabel: 'MQ-6 Gas Sensor',
    role: 'Primary LPG / Isobutane / Propane Gas Detector',
    description:
      'Chemiresistive SnO2 semiconductor gas sensor inside a stainless steel flame-arrestor mesh. Conductivity increases with LPG concentration, producing a proportional analog voltage on AOUT.',
    specs: [
      'Target Gases: LPG, Propane, Isobutane, LNG',
      'Detection Range: 200 – 10,000 PPM (module dependent)',
      'Heater Voltage: 5V DC (~150 mA continuous heater)',
      'Outputs: AOUT (Analog) & DOUT (Comparator Digital)',
      'Preheat Time: ~20–30 seconds for stable baseline',
    ],
    connections: () => [
      { fromPin: 'AOUT', toTarget: 'NodeMCU A0', wireColor: 'Yellow', wireLabel: 'Analog Gas Voltage -> A0' },
      { fromPin: 'VCC', toTarget: '5V Supply Rail (+)', wireColor: 'Red', wireLabel: '+5V Heater & Sensor Supply' },
      { fromPin: 'GND', toTarget: 'Common GND Rail (-)', wireColor: 'Black', wireLabel: 'Ground Reference' },
      { fromPin: 'DOUT', toTarget: 'Unconnected (Optional)', wireColor: 'None', wireLabel: 'Hardware comparator output (unused)' },
    ],
    safetyNote:
      'AOUT can approach 5V during high gas exposure if VCC is 5V. Use a voltage divider so NodeMCU A0 never exceeds its rated input limit.',
  },
  buzzer: {
    id: 'buzzer',
    name: '5V Active Piezo Buzzer',
    shortLabel: '5V Active Buzzer',
    role: 'Instant Local Audible Alarm Transducer',
    description:
      'Generates immediate local acoustic alerts when gas concentration enters WARNING (intermittent pulsing) or DANGER (continuous alarm) thresholds, even if Wi-Fi is temporarily unavailable.',
    specs: [
      'Operating Voltage: 5V DC (internal oscillator)',
      'Sound Output: ~85 dB @ 10 cm',
      'WARNING Behavior: Intermittent pulse (200–399 PPM)',
      'DANGER Behavior: Continuous tone (400+ PPM)',
    ],
    connections: (pins) => [
      { fromPin: 'Positive (+)', toTarget: `NodeMCU ${pins.buzzerPin}`, wireColor: 'Blue', wireLabel: 'Digital Trigger (Configurable)', configurable: true },
      { fromPin: 'Negative (-)', toTarget: 'Breadboard GND Rail', wireColor: 'Black', wireLabel: 'Common Ground' },
    ],
    safetyNote:
      'For 5V active buzzers drawing >12mA, drive via an NPN transistor (e.g. 2N2222/BC547) and base resistor rather than directly from ESP8266 GPIO.',
  },
  lcd: {
    id: 'lcd',
    name: '16x2 I2C LCD Display (PCF8574)',
    shortLabel: 'I2C 16x2 LCD',
    role: 'Local Real-Time Telemetry & Status Readout',
    description:
      'Displays live SmartSniffer PPM concentration and safety status (SAFE / WARNING / DANGER) locally at the installation point over a 2-wire I2C bus.',
    specs: [
      'Format: 16 columns x 2 rows alphanumeric',
      'Interface: I2C via PCF8574 backpack (0x27 or 0x3F)',
      'Supply: 5V DC (verify I2C pull-up level compatibility)',
      'Live Format: SMARTSNIFFER / GAS: XXX PPM / STATUS',
    ],
    connections: (pins) => [
      { fromPin: 'SDA', toTarget: `NodeMCU ${pins.lcdSda}`, wireColor: 'Green', wireLabel: 'I2C Data (Configurable)', configurable: true },
      { fromPin: 'SCL', toTarget: `NodeMCU ${pins.lcdScl}`, wireColor: 'Blue', wireLabel: 'I2C Clock (Configurable)', configurable: true },
      { fromPin: 'VCC', toTarget: '5V Supply Rail (+)', wireColor: 'Red', wireLabel: '+5V Backlight & Logic' },
      { fromPin: 'GND', toTarget: 'Common GND Rail (-)', wireColor: 'Black', wireLabel: 'Ground' },
    ],
    safetyNote:
      'Most 16x2 I2C backpacks have 5V pull-up resistors on SDA/SCL. Use a bidirectional 3.3V<->5V I2C logic level converter with ESP8266.',
  },
  power: {
    id: 'power',
    name: 'Regulated 5V DC Power Supply',
    shortLabel: '5V Power Supply',
    role: 'Primary System Power Distribution',
    description:
      'Provides stable 5V DC power for the MQ-6 heating element, 5V active buzzer, I2C LCD backlight, and NodeMCU VIN regulator.',
    specs: [
      'Output: 5.0V DC regulated (recommended >= 1A)',
      'Feeds: Breadboard power rails, MQ-6 VCC, LCD VCC, NodeMCU VIN',
      'Protection: Reverse-polarity & surge protection recommended',
    ],
    connections: () => [
      { fromPin: '+5V OUT', toTarget: 'Breadboard +5V Rail & NodeMCU VIN', wireColor: 'Red', wireLabel: '+5V Power Distribution' },
      { fromPin: 'GND OUT', toTarget: 'Breadboard GND Rail & NodeMCU GND', wireColor: 'Black', wireLabel: 'Common System Ground' },
    ],
  },
  breadboard: {
    id: 'breadboard',
    name: '400-Point Solderless Breadboard',
    shortLabel: 'Breadboard Bus',
    role: 'Prototyping Power Distribution & Signal Routing',
    description:
      'Routes common +5V and GND rails cleanly across the NodeMCU, buzzer, status LED, and sensor modules as illustrated in the reference circuit diagram.',
    specs: [
      'Layout: 30 columns x 10 tie-points + dual power rails',
      'Top/Bottom Rails: +5V (Red) and GND (Blue/Black)',
      'Hosts: Status Alert LED + current-limiting resistor & buzzer bus',
    ],
    connections: () => [
      { fromPin: '+ Rail', toTarget: '5V Supply / MQ-6 / LCD', wireColor: 'Red', wireLabel: '5V Power Bus' },
      { fromPin: '- Rail', toTarget: 'All GND Pins', wireColor: 'Black', wireLabel: 'Common Ground Bus' },
    ],
  },
  led: {
    id: 'led',
    name: 'Status Alert LED (Breadboard)',
    shortLabel: 'Status LED',
    role: 'Visual Local Threshold Indicator',
    description:
      'Mounted on the breadboard as shown in the reference schematic; blinks during WARNING and stays solidly illuminated during DANGER.',
    specs: [
      'Type: 5mm High-Brightness Red Indicator LED',
      'Series Resistor: 220Ω – 330Ω recommended on anode',
      'Control: Driven by configurable NodeMCU GPIO pin',
    ],
    connections: (pins) => [
      { fromPin: 'Anode (+)', toTarget: `NodeMCU ${pins.statusLedPin}`, wireColor: 'Green', wireLabel: 'LED Signal (Configurable)', configurable: true },
      { fromPin: 'Cathode (-)', toTarget: 'Breadboard GND Rail', wireColor: 'Black', wireLabel: 'Ground Return' },
    ],
  },
  gsm: {
    id: 'gsm',
    name: 'SIM800L GSM/GPRS Cellular Module (Optional Backup)',
    shortLabel: 'SIM800L GSM',
    role: 'Cellular Backup for Emergency SMS & Automated Voice Call',
    description:
      'Provides an independent cellular fallback channel when Wi-Fi is unavailable or redundant emergency alerting is required. Controlled by ESP8266 via UART AT commands to dispatch SMS alerts and voice calls.',
    specs: [
      'Module: Quad-band GSM/GPRS 850/900/1800/1900 MHz',
      'Supply Voltage: 3.7V – 4.2V DC ONLY (NOT 5V, NOT 3.3V ESP pin)',
      'Peak Burst Current: Up to 2.0A during GSM TX bursts',
      'UART Logic Level: ~2.8V – 3.0V (use level shifting / resistor divider on RXD)',
      'Antenna: Helical spring / IPEX external GSM antenna',
    ],
    connections: (pins) => [
      { fromPin: 'RXD', toTarget: `NodeMCU ${pins.gsmTx} (via divider)`, wireColor: 'Magenta', wireLabel: 'ESP TX -> SIM800L RX (Configurable)', configurable: true },
      { fromPin: 'TXD', toTarget: `NodeMCU ${pins.gsmRx}`, wireColor: 'Purple', wireLabel: 'SIM800L TX -> ESP RX (Configurable)', configurable: true },
      { fromPin: 'VCC', toTarget: 'Dedicated 4.0V 2A GSM Supply', wireColor: 'Red', wireLabel: 'High-Current GSM Power (+3.7–4.2V)' },
      { fromPin: 'GND', toTarget: 'Common System & GSM GND', wireColor: 'Black', wireLabel: 'Common Ground Reference' },
    ],
    safetyNote:
      'CRITICAL: Never power SIM800L from the NodeMCU 3.3V or USB pin — TX bursts up to 2A will cause brownouts or hardware damage. Always use a dedicated 3.7V–4.2V >=2A supply with a >=1000uF decoupling capacitor and verify UART voltage compatibility.',
  },
  gsmPower: {
    id: 'gsmPower',
    name: 'Dedicated 4.0V 2A GSM Power Supply',
    shortLabel: 'GSM 4V 2A Supply',
    role: 'Isolated High-Current Supply for SIM800L Peak TX Bursts',
    description:
      'Dedicated Li-Ion / LM2596 buck converter stage tuned to ~4.0V with a 1000uF bulk electrolytic capacitor to absorb SIM800L 2A RF transmission spikes without resetting the ESP8266.',
    specs: [
      'Output Voltage: 3.8V – 4.2V DC (nominal 4.0V)',
      'Current Capability: >= 2.0A peak burst rated',
      'Bulk Capacitance: 1000uF low-ESR capacitor across VCC/GND',
      'Isolation: Separate power rail from ESP8266 3.3V, shared common GND',
    ],
    connections: () => [
      { fromPin: '+4.0V OUT', toTarget: 'SIM800L VCC', wireColor: 'Red', wireLabel: 'Dedicated GSM 4.0V 2A Rail' },
      { fromPin: 'GND', toTarget: 'SIM800L GND & Common GND', wireColor: 'Black', wireLabel: 'Common Ground Reference' },
    ],
    safetyNote:
      'Keep ground return paths short and heavy-gauge between the 4.0V supply, 1000uF capacitor, and SIM800L VCC/GND.',
  },
};

export const CONFIGURABLE_GPIO_OPTIONS = ['D0', 'D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8'];
