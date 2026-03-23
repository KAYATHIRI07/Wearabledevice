# 🩺 IoT Health & Hazard Monitor — Full Stack Web App

Real-time ESP32 wearable sensor dashboard with authentication, WebSocket live updates, MongoDB storage, and CSV export.

---

## 📁 Project Structure

```
smoke/
├── backend/
│   ├── models/
│   │   ├── User.js          # User schema (hashed password)
│   │   └── SensorLog.js     # Sensor data schema
│   ├── routes/
│   │   ├── auth.js          # /signup /login /forgot-password
│   │   └── sensor.js        # /sensor-data GET/POST/export
│   ├── middleware/
│   │   └── auth.js          # JWT verification middleware
│   ├── alertLogic.js        # Threshold-based alert evaluation
│   ├── serialReader.js      # ESP32 COM port reader + demo mode
│   ├── server.js            # Express + Socket.IO entry point
│   ├── .env                 # Environment variables
│   └── package.json
│
├── frontend/
│   ├── public/index.html
│   └── src/
│       ├── context/AuthContext.js   # JWT auth state
│       ├── pages/
│       │   ├── Login.js
│       │   ├── Signup.js
│       │   ├── ForgotPassword.js
│       │   └── Dashboard.js         # Live sensor dashboard
│       ├── components/
│       │   └── SensorCard.js        # Reusable sensor display card
│       ├── App.js                   # Routes
│       ├── index.js
│       ├── index.css                # Dark mode UI
│       └── package.json
│
└── scripts/
    └── test_serial.py       # Simulates ESP32 serial output
```

---

## ⚙️ Prerequisites

| Tool | Version |
|------|---------|
| Node.js | v18+ |
| npm | v9+ |
| MongoDB | v6+ (local or Atlas) |
| Python | 3.8+ (only for test script) |

---

## 🚀 Setup & Run

### 1. Start MongoDB

```bash
# Local MongoDB
mongod --dbpath C:\data\db
```
Or use [MongoDB Atlas](https://www.mongodb.com/atlas) free tier and paste the connection string into `.env`.

---

### 2. Backend

```bash
cd backend
npm install
```

Edit `.env`:
```
PORT=5000
MONGO_URI=mongodb://localhost:27017/iot_health
JWT_SECRET=change_this_to_a_long_random_string
SERIAL_PORT=COM3        ← change to your ESP32 COM port
BAUD_RATE=115200
```

```bash
npm run dev     # uses nodemon for auto-restart
```

> If the COM port is not found, the backend automatically switches to **demo mode** and emits random sensor data every 2 seconds — perfect for testing without hardware.

---

### 3. Frontend

```bash
cd frontend
npm install
npm start       # opens http://localhost:3000
```

The `"proxy": "http://localhost:5000"` in `package.json` forwards all `/api` calls to the backend automatically.

---

## 📡 Connecting ESP32

### Required Arduino Libraries
- `DHT sensor library` (Adafruit)
- `Adafruit MPU6050`
- `MAX30105` (SparkFun)

### ESP32 Serial Output Format
Your ESP32 sketch must print one JSON line per reading:

```cpp
#include <ArduinoJson.h>

void loop() {
  StaticJsonDocument<256> doc;
  doc["mq7"]         = analogRead(34);
  doc["mq135"]       = analogRead(35);
  doc["temperature"] = dht.readTemperature();
  doc["humidity"]    = dht.readHumidity();
  doc["heart"]       = particleSensor.getIR();
  doc["roll"]        = roll;    // from MPU6050 calculation
  doc["pitch"]       = pitch;
  serializeJson(doc, Serial);
  Serial.println();
  delay(2000);
}
```

### Find Your COM Port
- **Windows**: Device Manager → Ports (COM & LPT) → look for "Silicon Labs CP210x" or "CH340"
- **Linux/Mac**: `ls /dev/tty*` → usually `/dev/ttyUSB0` or `/dev/ttyACM0`

Update `SERIAL_PORT` in `backend/.env` accordingly.

---

## 🚨 Alert Thresholds

Edit `backend/alertLogic.js` to tune thresholds for your environment:

| Alert | Condition |
|-------|-----------|
| Toxic Gas | MQ7 > 2000 AND MQ135 > 1800 |
| Fire | Temperature > 45°C AND MQ135 > 1800 |
| Oxygen Risk | Heart IR < 50000 AND MQ7 > 2000 |
| Fall Detected | \|Roll\| > 120° OR \|Pitch\| > 120° |

---

## 📦 All Required Packages

### Backend (`backend/package.json`)
```
express, mongoose, bcryptjs, jsonwebtoken, cors, dotenv,
serialport, @serialport/parser-readline, socket.io, json2csv, nodemon
```

### Frontend (`frontend/package.json`)
```
react, react-dom, react-router-dom, axios, socket.io-client, recharts
```

---

## 🔐 API Endpoints

| Method | Route | Auth | Description |
|--------|-------|------|-------------|
| POST | `/api/signup` | No | Register new user |
| POST | `/api/login` | No | Login, returns JWT |
| POST | `/api/forgot-password` | No | Reset password by email |
| GET | `/api/sensor-data` | JWT | Last 50 sensor logs |
| POST | `/api/sensor-data` | JWT | Manual data push |
| GET | `/api/sensor-data/export` | JWT | Download CSV |

---

## 🧪 Testing Without Hardware

```bash
python scripts/test_serial.py
```

This prints simulated JSON sensor lines to stdout. The backend demo mode does the same thing automatically via Socket.IO — no Python needed.

---

## 💡 VS Code Tips

1. Install extensions: **ESLint**, **Prettier**, **MongoDB for VS Code**
2. Open two terminals: one for `backend/`, one for `frontend/`
3. Use the **Thunder Client** extension to test API routes
4. Set breakpoints in `server.js` using the built-in Node.js debugger
