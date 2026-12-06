# SmartSniffer 2.0 ESP8266 + SIM800L Hardware & Firmware Guide

## Hardware Components
1. **NodeMCU ESP8266 (ESP-12E / ESP8266MOD)**
2. **MQ-6 LPG Gas Sensor Module**
3. **5V Active Buzzer**
4. **16x2 I2C LCD Display (PCF8574 backpack)**
5. **Regulated 5V Power Supply** (for MQ-6, LCD, Buzzer, and NodeMCU VIN)
6. **SIM800L GSM/GPRS Cellular Module** (Optional Cellular Backup)
7. **Dedicated 3.7V–4.2V 2A Power Supply + 1000µF Capacitor** (exclusively for SIM800L)
8. **Breadboard & Jumper Wires**

## Default Configurable Pin Mapping
| Component Signal | NodeMCU Pin | Notes |
|---|---|---|
| MQ-6 `AOUT` | `A0` | **Fixed analog input**. Use a voltage divider if sensor output exceeds 3.3V. |
| MQ-6 `VCC` | `5V / VIN` | Heater draws ~150mA from regulated 5V supply. |
| I2C LCD `SDA` | `D2` (GPIO4) | Configurable in firmware & 3D Circuit Lab. |
| I2C LCD `SCL` | `D1` (GPIO5) | Configurable in firmware & 3D Circuit Lab. |
| Active Buzzer `+` | `D5` (GPIO14) | Configurable; use NPN transistor driver for 5V buzzers. |
| Status LED `+` | `D6` (GPIO12) | Configurable; use 220Ω–330Ω series resistor. |
| SIM800L `RXD` | `D7` (GPIO13 TX) | Configurable; use resistor divider / level shifter (3.3V ESP -> ~2.8V SIM800L). |
| SIM800L `TXD` | `D8` (GPIO15 RX) | Configurable UART RX from SIM800L. |
| SIM800L `VCC` | **External 4.0V 2A Supply** | **NEVER connect to ESP8266 3.3V or USB pin!** Add 1000µF bulk cap across VCC/GND. |

> **Safety Notice:** SmartSniffer is an academic prototype for gas detection, local buzzer/LCD alerts, and remote emergency notifications only. It does not include an automatic gas valve or mains power-cut actuator.
