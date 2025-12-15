/*   
Modified for Seeed Studio XIAO ESP32C3 with WiFi, Hotspot, and JSON output
Original by MohammedDamirchi from https://github.com/mikalhart/TinyGPSPlus
*/ 

#include <TinyGPS++.h>
#include <HardwareSerial.h>
#include <WiFi.h>
#include <WebServer.h>
#include <ArduinoJson.h>
#include "DHT.h"

/*
   This sample sketch demonstrates GPS tracking with DHT11 environmental sensor.
   It uses Hardware Serial (UART1) on the XIAO ESP32C3.
   
   GPS module connections:
   - GPS TX -> XIAO ESP32C3 D7/RX (GPIO20)
   - GPS RX -> XIAO ESP32C3 D6/TX (GPIO21) 
   - GPS VCC -> 3.3V
   - GPS GND -> GND
   
   DHT11 sensor connections:
   - DHT11 DATA -> XIAO ESP32C3 D2 (GPIO4)
   - DHT11 VCC -> 3.3V
   - DHT11 GND -> GND
*/

// Pin definitions for XIAO ESP32C3
static const int RXPin = 20;  // D7 (RX) on XIAO ESP32C3 - GPIO20
static const int TXPin = 21;  // D6 (TX) on XIAO ESP32C3 - GPIO21
static const uint32_t GPSBaud = 9600;

// DHT11 sensor pin and type
#define DHT_PIN D2        // D2 on XIAO ESP32C3 (GPIO4)
#define DHT_TYPE DHT11

// WiFi credentials - CHANGE THESE TO YOUR NETWORK
const char* ssid = "ADD YOUR WIFI SSID HERE";
const char* password = "ADD YOUR WIFI PASSWORD HERE";

// Access Point password (at least 8 characters, or leave empty for open network)
const char* ap_password = "sensor123";  // Change this or set to "" for open hotspot

// The TinyGPS++ object
TinyGPSPlus gps;

// Use Hardware Serial (UART1) instead of SoftwareSerial
HardwareSerial ss(1);

// DHT11 sensor object
DHT dht(DHT_PIN, DHT_TYPE);

// Web server on port 80
WebServer server(80);

// JSON document for GPS and environmental data
DynamicJsonDocument sensorData(1024);

void setup()
{
  // Initialize USB Serial for debugging
  Serial.begin(115200);
  
  // Initialize UART1 for GPS communication
  ss.begin(GPSBaud, SERIAL_8N1, RXPin, TXPin);

  // Initialize DHT11 sensor
  dht.begin();

  Serial.println(F("XIAO ESP32C3 GPS with WiFi, Hotspot, JSON and DHT11"));
  Serial.println(F("A GPS tracker with WiFi connectivity, hotspot, JSON data output and environmental sensing"));
  Serial.print(F("Testing TinyGPS++ library v. ")); Serial.println(TinyGPSPlus::libraryVersion());
  Serial.println(F("by Mikal Hart"));
  Serial.println(F("Modified for XIAO ESP32C3 with WiFi, Hotspot and DHT11"));
  Serial.println();
  
  // Connect to WiFi (Station Mode)
  WiFi.mode(WIFI_AP_STA);  // Set mode to both Access Point and Station
  WiFi.begin(ssid, password);
  Serial.print(F("Connecting to WiFi"));
  
  int wifi_attempts = 0;
  while (WiFi.status() != WL_CONNECTED && wifi_attempts < 20) {
    delay(500);
    Serial.print(".");
    wifi_attempts++;
  }
  Serial.println();
  
  if (WiFi.status() == WL_CONNECTED) {
    Serial.println(F("WiFi connected!"));
    Serial.print(F("Station IP address: "));
    Serial.println(WiFi.localIP());
  } else {
    Serial.println(F("WiFi connection failed. Continuing with AP mode only..."));
  }
  
  // Create Access Point with IP address as SSID
  IPAddress stationIP = WiFi.localIP();
  String apSSID;
  
  if (WiFi.status() == WL_CONNECTED) {
    // Use the station mode IP as the hotspot name
    apSSID = stationIP.toString();
  } else {
    // If not connected to WiFi, use the default AP IP
    apSSID = "192.168.4.1";
  }
  
  Serial.println(F("Setting up Access Point..."));
  Serial.print(F("AP SSID: "));
  Serial.println(apSSID);
  
  // Start the Access Point
  bool apStarted;
  if (strlen(ap_password) >= 8) {
    apStarted = WiFi.softAP(apSSID.c_str(), ap_password);
    Serial.print(F("AP Password: "));
    Serial.println(ap_password);
  } else {
    apStarted = WiFi.softAP(apSSID.c_str());
    Serial.println(F("AP Password: OPEN (no password)"));
  }
  
  if (apStarted) {
    Serial.println(F("Access Point started!"));
    IPAddress apIP = WiFi.softAPIP();
    Serial.print(F("AP IP address: "));
    Serial.println(apIP);
  } else {
    Serial.println(F("Failed to start Access Point!"));
  }
  
  // Setup web server routes
  server.on("/", handleRoot);
  server.on("/status", handleStatus);
  server.on("/data.json", handleDataJson);
  
  // Enable CORS for all routes
  server.enableCORS(true);
  
  // Start web server
  server.begin();
  Serial.println(F("HTTP server started"));
  Serial.println(F("Access sensor data at:"));
  
  if (WiFi.status() == WL_CONNECTED) {
    Serial.print(F("  Station Mode: http://"));
    Serial.print(stationIP);
    Serial.println(F("/data.json"));
  }
  
  Serial.print(F("  Hotspot Mode: http://"));
  Serial.print(WiFi.softAPIP());
  Serial.println(F("/data.json"));
  Serial.println();
  Serial.print(F("Connect to hotspot: "));
  Serial.println(apSSID);
}

void loop()
{
  // Handle web server requests
  server.handleClient();
  
  // Continuously feed GPS parser (non-blocking)
  while (ss.available() > 0) {
    gps.encode(ss.read());
  }

  // Update and push data at a fixed interval regardless of GPS fix
  static unsigned long lastUpdateMs = 0;
  const unsigned long updateIntervalMs = 1000; // 1 second
  unsigned long now = millis();
  if (now - lastUpdateMs >= updateIntervalMs) {
    updateSensorData();
    lastUpdateMs = now;
  }
}

void updateSensorData()
{
  // Clear previous data
  sensorData.clear();
  
  // Add timestamp and device info
  sensorData["timestamp"] = millis();
  sensorData["device"] = "XIAO ESP32C3";
  
  // Add network information
  sensorData["network"]["station_ip"] = WiFi.localIP().toString();
  sensorData["network"]["ap_ip"] = WiFi.softAPIP().toString();
  sensorData["network"]["ap_ssid"] = WiFi.softAPSSID();
  sensorData["network"]["connected_clients"] = WiFi.softAPgetStationNum();
  
  // Read DHT11 sensor data
  float humidity = dht.readHumidity();
  float temperatureC = dht.readTemperature();
  float temperatureF = dht.readTemperature(true);
  
  // DHT11 environmental data
  if (!isnan(humidity) && !isnan(temperatureC) && !isnan(temperatureF)) {
    float heatIndexC = dht.computeHeatIndex(temperatureC, humidity, false);
    float heatIndexF = dht.computeHeatIndex(temperatureF, humidity, true);
    
    sensorData["environment"]["temperature"]["celsius"] = temperatureC;
    sensorData["environment"]["temperature"]["fahrenheit"] = temperatureF;
    sensorData["environment"]["humidity"] = humidity;
    sensorData["environment"]["heat_index"]["celsius"] = heatIndexC;
    sensorData["environment"]["heat_index"]["fahrenheit"] = heatIndexF;
    sensorData["environment"]["valid"] = true;
  } else {
    sensorData["environment"]["temperature"]["celsius"] = nullptr;
    sensorData["environment"]["temperature"]["fahrenheit"] = nullptr;
    sensorData["environment"]["humidity"] = nullptr;
    sensorData["environment"]["heat_index"]["celsius"] = nullptr;
    sensorData["environment"]["heat_index"]["fahrenheit"] = nullptr;
    sensorData["environment"]["valid"] = false;
  }
  
  // GPS Location data
  v
  // GPS Date data
  if (gps.date.isValid())
  {
    sensorData["gps"]["date"]["year"] = gps.date.year();
    sensorData["gps"]["date"]["month"] = gps.date.month();
    sensorData["gps"]["date"]["day"] = gps.date.day();
    sensorData["gps"]["date"]["valid"] = true;
  }
  else
  {
    sensorData["gps"]["date"]["year"] = nullptr;
    sensorData["gps"]["date"]["month"] = nullptr;
    sensorData["gps"]["date"]["day"] = nullptr;
    sensorData["gps"]["date"]["valid"] = false;
  }
  
  // GPS Time data
  if (gps.time.isValid())
  {
    sensorData["gps"]["time"]["hour"] = gps.time.hour();
    sensorData["gps"]["time"]["minute"] = gps.time.minute();
    sensorData["gps"]["time"]["second"] = gps.time.second();
    sensorData["gps"]["time"]["centisecond"] = gps.time.centisecond();
    sensorData["gps"]["time"]["valid"] = true;
  }
  else
  {
    sensorData["gps"]["time"]["hour"] = nullptr;
    sensorData["gps"]["time"]["minute"] = nullptr;
    sensorData["gps"]["time"]["second"] = nullptr;
    sensorData["gps"]["time"]["centisecond"] = nullptr;
    sensorData["gps"]["time"]["valid"] = false;
  }
  
  // Additional GPS data
  sensorData["gps"]["satellites"] = gps.satellites.isValid() ? gps.satellites.value() : 0;
  sensorData["gps"]["hdop"] = gps.hdop.isValid() ? gps.hdop.hdop() : 0.0;
  
  if (gps.altitude.isValid()) {
    sensorData["gps"]["altitude"] = gps.altitude.meters();
  } else {
    sensorData["gps"]["altitude"] = nullptr;
  }
  
  if (gps.speed.isValid()) {
    sensorData["gps"]["speed"] = gps.speed.kmph();
  } else {
    sensorData["gps"]["speed"] = nullptr;
  }
  
  if (gps.course.isValid()) {
    sensorData["gps"]["course"] = gps.course.deg();
  } else {
    sensorData["gps"]["course"] = nullptr;
  }
  
  // Print JSON to serial for debugging
  String jsonString;
  serializeJson(sensorData, jsonString);
  Serial.println(jsonString);
}

// Web server handlers
void handleRoot() {
  String html = "<html><head><title>ESP32C3 Environmental Tracker</title>";
  html += "<meta http-equiv='refresh' content='5'></head>";
  html += "<body><h1>ESP32C3 GPS + Environmental Tracker</h1>";
  html += "<p><a href='/data.json'>Real-time Sensor JSON Data</a></p>";
  html += "<p><a href='/status'>Live Status Page</a></p>";
  
  // Network information
  html += "<hr><h2>Network Information:</h2>";
  if (WiFi.status() == WL_CONNECTED) {
    html += "<p>Station IP: " + WiFi.localIP().toString() + "</p>";
  }
  html += "<p>Hotspot SSID: " + WiFi.softAPSSID() + "</p>";
  html += "<p>Hotspot IP: " + WiFi.softAPIP().toString() + "</p>";
  html += "<p>Connected Clients: " + String(WiFi.softAPgetStationNum()) + "</p>";
  
  html += "<hr><h2>Current Data Preview:</h2>";
  
  // Environmental data preview
  float temp = dht.readTemperature();
  float hum = dht.readHumidity();
  if (!isnan(temp) && !isnan(hum)) {
    html += "<p>Temperature: " + String(temp) + "°C (" + String(dht.readTemperature(true)) + "°F)</p>";
    html += "<p>Humidity: " + String(hum) + "%</p>";
    html += "<p>Heat Index: " + String(dht.computeHeatIndex(temp, hum, false)) + "°C</p>";
  } else {
    html += "<p>Environmental sensor: Initializing...</p>";
  }
  
  // GPS data preview
  if (gps.location.isValid()) {
    html += "<p>Location: " + String(gps.location.lat(), 6) + ", " + String(gps.location.lng(), 6) + "</p>";
  } else {
    html += "<p>GPS: Searching for signal...</p>";
  }
  
  html += "</body></html>";
  server.send(200, "text/html", html);
}

void handleStatus() {
  String html = "<html><head><title>Sensor Status</title>";
  html += "<meta http-equiv='refresh' content='2'></head>";
  html += "<body><h1>GPS + Environmental Sensor Status</h1>";
  
  // Network information
  html += "<h2>Network</h2>";
  if (WiFi.status() == WL_CONNECTED) {
    html += "<p>Station IP: " + WiFi.localIP().toString() + "</p>";
    html += "<p>Connected to: " + String(ssid) + "</p>";
  } else {
    html += "<p>Station Mode: Not connected</p>";
  }
  html += "<p>Hotspot SSID: " + WiFi.softAPSSID() + "</p>";
  html += "<p>Hotspot IP: " + WiFi.softAPIP().toString() + "</p>";
  html += "<p>Connected Clients: " + String(WiFi.softAPgetStationNum()) + "</p>";
  
  // Environmental data section
  html += "<h2>Environment</h2>";
  float temp = dht.readTemperature();
  float hum = dht.readHumidity();
  if (!isnan(temp) && !isnan(hum)) {
    float heatIndexC = dht.computeHeatIndex(temp, hum, false);
    float heatIndexF = dht.computeHeatIndex(dht.readTemperature(true), hum, true);
    html += "<p>Temperature: " + String(temp) + "°C (" + String(dht.readTemperature(true)) + "°F)</p>";
    html += "<p>Humidity: " + String(hum) + "%</p>";
    html += "<p>Heat Index: " + String(heatIndexC) + "°C (" + String(heatIndexF) + "°F)</p>";
  } else {
    html += "<p>Environmental sensor: ERROR - Check DHT11 connections</p>";
  }
  
  // GPS data section
  html += "<h2>GPS</h2>";
  if (gps.location.isValid()) {
    html += "<p>Location: " + String(gps.location.lat(), 6) + ", " + String(gps.location.lng(), 6) + "</p>";
  } else {
    html += "<p>Location: Searching for GPS signal...</p>";
  }
  
  html += "<p>Satellites: " + String(gps.satellites.value()) + "</p>";
  html += "<p>HDOP: " + String(gps.hdop.hdop()) + "</p>";
  3

  html += "<h2>Live JSON Data</h2>";
  html += "<pre id='json'></pre>";
  
  html += "<script>";
  html += "setInterval(function(){";
  html += "fetch('/data.json').then(r=>r.json()).then(d=>{";
  html += "document.getElementById('json').innerHTML = JSON.stringify(d, null, 2);";
  html += "});";
  html += "}, 1000);";
  html += "</script>";
  
  html += "</body></html>";
  server.send(200, "text/html", html);
}

void handleDataJson() {
  String jsonString;
  serializeJson(sensorData, jsonString);
  server.send(200, "application/json", jsonString);
}