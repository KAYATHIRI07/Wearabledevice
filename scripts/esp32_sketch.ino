/*
 * ESP32 IoT Health & Hazard Monitor
 * LED → ON only when real tilt happens
 * Buzzer → ON for emergency
 * Clean JSON output for COM port
 */

#include <Wire.h>
#include <math.h>
#include "DHT.h"
#include <MPU6050.h>
#include "MAX30105.h"

#define MQ7_PIN   34
#define MQ135_PIN 35
#define BUZZER    26
#define LED       27
#define DHTPIN    4
#define DHTTYPE   DHT22

DHT       dht(DHTPIN, DHTTYPE);
MPU6050   mpu;
MAX30105  particleSensor;

bool  maxSensorAvailable = false;
long  irValue = 0;

float prevRoll = 0;
float prevPitch = 0;
unsigned long tiltTime = 0;

void setup() {
  Serial.begin(115200);
  pinMode(BUZZER, OUTPUT);
  pinMode(LED, OUTPUT);
  dht.begin();
  Wire.begin(21, 22);
  mpu.initialize();

  if (particleSensor.begin(Wire, I2C_SPEED_STANDARD)) {
    particleSensor.setup();
    particleSensor.setPulseAmplitudeRed(0x0A);
    particleSensor.setPulseAmplitudeGreen(0);
    maxSensorAvailable = true;
  }
}

void loop() {
  int mq7   = analogRead(MQ7_PIN);
  int mq135 = analogRead(MQ135_PIN);

  float temperature = dht.readTemperature();
  float humidity    = dht.readHumidity();

  if (maxSensorAvailable) {
    particleSensor.check();
    irValue = particleSensor.getIR();
  }

  int16_t ax, ay, az;
  mpu.getAcceleration(&ax, &ay, &az);

  float roll  = atan2(ay, az) * 180.0 / PI;
  float pitch = atan2(-ax, sqrt((float)ay * ay + (float)az * az)) * 180.0 / PI;

  if (roll  < 0) roll  += 360;
  if (pitch < 0) pitch += 360;

  // Tilt detection — strong movement only
  bool tiltDetected = false;
  if (abs(roll - prevRoll) > 30 || abs(pitch - prevPitch) > 30) {
    tiltDetected = true;
    tiltTime = millis();
  }
  prevRoll  = roll;
  prevPitch = pitch;

  bool toxicGas   = (mq7 > 2000 && mq135 > 2000);
  bool fire       = (temperature > 50 && mq135 > 1800);
  bool oxygenRisk = (maxSensorAvailable && irValue < 50000 && mq7 > 1800);
  bool emergency  = toxicGas || fire || oxygenRisk;

  digitalWrite(BUZZER, emergency ? HIGH : LOW);

  // LED ON for 3 seconds after tilt
  bool ledOn = (millis() - tiltTime < 3000);
  digitalWrite(LED, ledOn ? HIGH : LOW);

  // JSON output
  Serial.print("{");
  Serial.print("\"mq7\":"); Serial.print(mq7);
  Serial.print(",\"mq135\":"); Serial.print(mq135);
  Serial.print(",\"temperature\":"); Serial.print(temperature, 2);
  Serial.print(",\"humidity\":"); Serial.print(humidity, 2);
  Serial.print(",\"heart\":"); Serial.print(irValue);
  Serial.print(",\"roll\":"); Serial.print(roll, 2);
  Serial.print(",\"pitch\":"); Serial.print(pitch, 2);
  Serial.println("}");

  delay(2000);
}
