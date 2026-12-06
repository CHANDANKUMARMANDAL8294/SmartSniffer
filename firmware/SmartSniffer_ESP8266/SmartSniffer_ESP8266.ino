/*
 * SmartSniffer 2.0 - ESP8266 + Optional SIM800L GSM LPG Gas Emergency Firmware
 * Target Board: NodeMCU v2/v3 (ESP8266MOD / ESP-12E)
 *
 * IMPORTANT HARDWARE & VOLTAGE SAFETY NOTICE:
 * 1. NodeMCU ESP8266 GPIO logic operates at 3.3V (NOT 5V tolerant on bare pins).
 * 2. Verify MQ-6 AOUT voltage divider before connecting to A0.
 * 3. SIM800L GSM MODULE POWER & LOGIC REQUIREMENTS (CRITICAL):
 *    - SIM800L requires a SEPARATE dedicated 3.7V–4.2V DC power supply rated for
 *      >= 2.0A peak burst current (e.g., Li-Ion 18650 or LM2596 buck converter +
 *      >= 1000uF low-ESR bulk capacitor across VCC/GND).
 *    - NEVER power SIM800L from an ESP8266 3.3V or USB pin!
 *    - SIM800L UART operates at ~2.8V–3.0V logic; use a resistor divider or logic
 *      level shifter between ESP8266 TX and SIM800L RXD.
 *    - Share a common GND between ESP8266, 5V supply, and SIM800L 4.0V supply.
 * 4. Do NOT configure public emergency numbers (e.g. 112/911) during testing.
 */

#include <ESP8266WiFi.h>
#include <ESP8266HTTPClient.h>
#include <WiFiClient.h>
#include <Wire.h>
#include <LiquidCrystal_I2C.h>
#include <SoftwareSerial.h>

// ==================== OPTIONAL SIM800L GSM BACKUP ====================
// Set to true if SIM800L module with dedicated 4.0V 2A supply is connected.
#define ENABLE_SIM800L true

// ==================== USER CONFIGURATION ====================
const char* WIFI_SSID          = "YOUR_WIFI_SSID";
const char* WIFI_PASSWORD      = "YOUR_WIFI_PASSWORD";

const char* TELEMETRY_URL      = "http://192.168.1.100:4000/api/telemetry";
const char* DEVICE_ID          = "SS-ESP8266-01";
const char* DEVICE_API_KEY     = "ss_key_demo_esp8266_01";

// Authorized user contact number for optional SIM800L SMS/Call backup
// NEVER use public emergency numbers (112/911) during testing!
const char* EMERGENCY_CONTACT  = "+910000000000";

// ==================== CONFIGURABLE PINS ====================
#define MQ6_ANALOG_PIN   A0   // Analog input from MQ-6 AOUT (via voltage divider if >3.3V)
#define BUZZER_PIN       D5   // GPIO14 - Active buzzer control
#define STATUS_LED_PIN   D6   // GPIO12 - Local visual alert LED
#define I2C_SDA_PIN      D2   // GPIO4  - I2C LCD SDA
#define I2C_SCL_PIN      D1   // GPIO5  - I2C LCD SCL
#define GSM_TX_PIN       D7   // GPIO13 - ESP8266 TX -> SIM800L RXD (via divider)
#define GSM_RX_PIN       D8   // GPIO15 - ESP8266 RX <- SIM800L TXD

// ==================== PROTOTYPE THRESHOLDS (PPM) ====================
// Configurable demonstration thresholds, not certified safety limits.
const int WARNING_PPM_THRESHOLD = 200;
const int DANGER_PPM_THRESHOLD  = 400;

const unsigned long SAMPLE_INTERVAL_MS   = 1000;
const unsigned long UPLOAD_INTERVAL_MS   = 2500;
const unsigned long WIFI_RETRY_MS        = 10000;

LiquidCrystal_I2C lcd(0x27, 16, 2);
SoftwareSerial sim800(GSM_RX_PIN, GSM_TX_PIN); // RX, TX

unsigned long lastSampleAt = 0;
unsigned long lastUploadAt = 0;
unsigned long lastWifiAttemptAt = 0;

int currentPpm = 0;
bool emergencyAlertDispatched = false; // Deduplication flag per leak episode

void connectWiFi() {
  if (WiFi.status() == WL_CONNECTED) return;
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  Serial.print("[WiFi] Connecting to ");
  Serial.println(WIFI_SSID);

  unsigned long start = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - start < 8000) {
    delay(250);
    Serial.print(".");
  }
  Serial.println();
  if (WiFi.status() == WL_CONNECTED) {
    Serial.print("[WiFi] Connected! IP: ");
    Serial.println(WiFi.localIP());
  } else {
    Serial.println("[WiFi] Offline - SIM800L cellular backup will handle DANGER alerts if enabled.");
  }
}

void initSim800l() {
#if ENABLE_SIM800L
  sim800.begin(9600);
  delay(1000);
  sim800.println("AT");
  delay(300);
  sim800.println("AT+CMGF=1"); // Set SMS text mode
  delay(300);
  Serial.println("[GSM] SIM800L UART initialized.");
#endif
}

void sendSim800lEmergency(int ppm) {
#if ENABLE_SIM800L
  Serial.println("[GSM] Sending SIM800L emergency SMS & initiating call...");
  sim800.println("AT+CMGF=1");
  delay(400);
  sim800.print("AT+CMGS=\"");
  sim800.print(EMERGENCY_CONTACT);
  sim800.println("\"");
  delay(400);
  sim800.print("URGENT ALERT - SMARTSNIFFER\nLPG GAS LEAKAGE DETECTED!\nGas Level: ");
  sim800.print(ppm);
  sim800.print(" PPM\nStatus: DANGER\nDevice: ");
  sim800.println(DEVICE_ID);
  delay(200);
  sim800.write(26); // Ctrl+Z to send SMS
  delay(3000);

  // Initiate voice call alert
  sim800.print("ATD");
  sim800.print(EMERGENCY_CONTACT);
  sim800.println(";");
  delay(1000);
#endif
}

int readMq6Ppm() {
  long sum = 0;
  const int samples = 8;
  for (int i = 0; i < samples; i++) {
    sum += analogRead(MQ6_ANALOG_PIN);
    delay(5);
  }
  float avgAdc = sum / (float)samples;
  int estimatedPpm = (int)((avgAdc / 1023.0f) * 1000.0f);
  return constrain(estimatedPpm, 0, 10000);
}

String getStatusLabel(int ppm) {
  if (ppm >= DANGER_PPM_THRESHOLD) return "DANGER";
  if (ppm >= WARNING_PPM_THRESHOLD) return "WARNING";
  return "SAFE";
}

void updateLocalIndicators(int ppm) {
  String status = getStatusLabel(ppm);
  unsigned long now = millis();

  if (status == "DANGER") {
    digitalWrite(BUZZER_PIN, HIGH);
    digitalWrite(STATUS_LED_PIN, HIGH);
    if (!emergencyAlertDispatched) {
      emergencyAlertDispatched = true;
      sendSim800lEmergency(ppm);
    }
  } else if (status == "WARNING") {
    bool on = (now % 1000) < 250;
    digitalWrite(BUZZER_PIN, on ? HIGH : LOW);
    digitalWrite(STATUS_LED_PIN, on ? HIGH : LOW);
  } else {
    digitalWrite(BUZZER_PIN, LOW);
    digitalWrite(STATUS_LED_PIN, LOW);
    emergencyAlertDispatched = false; // Reset deduplication once air returns SAFE
  }

  lcd.setCursor(0, 0);
  lcd.print("SMARTSNIFFER 2.0");
  lcd.setCursor(0, 1);
  char line2[17];
  if (status == "DANGER") {
    snprintf(line2, sizeof(line2), "LEAK! %4d PPM  ", ppm);
  } else if (status == "WARNING") {
    snprintf(line2, sizeof(line2), "WARN! %4d PPM  ", ppm);
  } else {
    snprintf(line2, sizeof(line2), "SAFE  %4d PPM  ", ppm);
  }
  lcd.print(line2);
}

void sendTelemetry(int ppm) {
  if (WiFi.status() != WL_CONNECTED) return;

  WiFiClient client;
  HTTPClient http;
  http.begin(client, TELEMETRY_URL);
  http.addHeader("Content-Type", "application/json");
  http.addHeader("X-Device-Id", DEVICE_ID);
  http.addHeader("X-Api-Key", DEVICE_API_KEY);

  String payload = "{";
  payload += "\"deviceId\":\"" + String(DEVICE_ID) + "\",";
  payload += "\"ppm\":" + String(ppm) + ",";
  payload += "\"wifiSsid\":\"" + WiFi.SSID() + "\",";
  payload += "\"rssi\":" + String(WiFi.RSSI()) + ",";
  payload += "\"firmwareVersion\":\"2.0.0\"";
  payload += "}";

  int httpCode = http.POST(payload);
  if (httpCode > 0) {
    Serial.printf("[HTTP] POST %d -> %s\n", httpCode, http.getString().c_str());
  } else {
    Serial.printf("[HTTP] POST failed: %s\n", http.errorToString(httpCode).c_str());
  }
  http.end();
}

void setup() {
  Serial.begin(115200);
  pinMode(BUZZER_PIN, OUTPUT);
  pinMode(STATUS_LED_PIN, OUTPUT);
  digitalWrite(BUZZER_PIN, LOW);
  digitalWrite(STATUS_LED_PIN, LOW);

  Wire.begin(I2C_SDA_PIN, I2C_SCL_PIN);
  lcd.init();
  lcd.backlight();
  lcd.setCursor(0, 0);
  lcd.print("SMARTSNIFFER 2.0");
  lcd.setCursor(0, 1);
  lcd.print("Warming MQ-6...");

  initSim800l();
  connectWiFi();
  lastWifiAttemptAt = millis();
}

void loop() {
  unsigned long now = millis();

  if (WiFi.status() != WL_CONNECTED && (now - lastWifiAttemptAt >= WIFI_RETRY_MS)) {
    lastWifiAttemptAt = now;
    connectWiFi();
  }

  if (now - lastSampleAt >= SAMPLE_INTERVAL_MS) {
    lastSampleAt = now;
    currentPpm = readMq6Ppm();
    Serial.printf("[MQ-6] LPG Concentration: %d PPM (%s)\n",
                  currentPpm, getStatusLabel(currentPpm).c_str());
  }

  updateLocalIndicators(currentPpm);

  if (now - lastUploadAt >= UPLOAD_INTERVAL_MS) {
    lastUploadAt = now;
    sendTelemetry(currentPpm);
  }
}
