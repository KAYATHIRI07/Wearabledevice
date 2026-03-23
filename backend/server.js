require("dotenv").config();
const express  = require("express");
const http     = require("http");
const { Server } = require("socket.io");
const mongoose = require("mongoose");
const cors     = require("cors");
const { SerialPort } = require("serialport");

const authRoutes   = require("./routes/auth");
const sensorRoutes = require("./routes/sensor");
const { startSerialReader, connectPort, disconnectPort } = require("./serialReader");

const app    = express();
const server = http.createServer(app);
const io     = new Server(server, { cors: { origin: "*", methods: ["GET", "POST"] } });

app.use(cors());
app.use(express.json());

app.use("/api", authRoutes);
app.use("/api/sensor-data", sensorRoutes);

app.get("/", (req, res) => res.json({ status: "IoT Health Monitor API running" }));

// GET /api/ports — list only real USB/hardware serial ports (no Bluetooth)
app.get("/api/ports", async (req, res) => {
  const ports = await SerialPort.list();
  const filtered = ports.filter((p) => {
    const mfr  = (p.manufacturer || "").toLowerCase();
    const desc = (p.friendlyName || p.pnpId || "").toLowerCase();
    // Exclude Bluetooth virtual COM ports
    return !mfr.includes("microsoft") && !desc.includes("bluetooth");
  });
  res.json({
    configured: process.env.SERIAL_PORT,
    available: filtered.map((p) => ({
      path: p.path,
      manufacturer: p.manufacturer || "Unknown",
      description: p.friendlyName || p.pnpId || "—",
    })),
  });
});

// POST /api/ports/connect  { port, baudRate }
app.post("/api/ports/connect", (req, res) => {
  const { port, baudRate = 115200 } = req.body;
  if (!port) return res.status(400).json({ error: "port is required" });
  connectPort(io, port, parseInt(baudRate));
  res.json({ message: `Connecting to ${port}...` });
});

// POST /api/ports/disconnect
app.post("/api/ports/disconnect", (req, res) => {
  disconnectPort(io);
  res.json({ message: "Disconnected" });
});

io.on("connection", (socket) => {
  console.log(`[Socket] Client connected: ${socket.id}`);
  socket.on("disconnect", () => console.log(`[Socket] Client disconnected: ${socket.id}`));
});

mongoose
  .connect(process.env.MONGO_URI)
  .then(async () => {
    console.log("[DB] MongoDB connected");

    // Seed default user
    const User = require("./models/User");
    const exists = await User.findOne({ email: "kayathiri@hazardguard.com" });
    if (!exists) {
      await User.create({ name: "Kayathiri", email: "kayathiri@hazardguard.com", password: "kayathiri123" });
      console.log("[Seed] Default user created → kayathiri@hazardguard.com / kayathiri123");
    }

    const PORT = process.env.PORT || 5000;
    server.listen(PORT, () => {
      console.log(`[Server] Running on http://localhost:${PORT}`);
      startSerialReader(io);
    });
  })
  .catch((err) => {
    console.error("[DB] Connection failed:", err.message);
    process.exit(1);
  });
