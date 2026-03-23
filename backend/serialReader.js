const { SerialPort } = require("serialport");
const { ReadlineParser } = require("@serialport/parser-readline");
const { evaluateAlerts, resetAlertState } = require("./alertLogic");
const SensorLog = require("./models/SensorLog");

let activePort = null;
let demoTimer  = null;

function startSerialReader(io) {
  const portPath = process.env.SERIAL_PORT || "COM4";
  const baudRate  = parseInt(process.env.BAUD_RATE) || 115200;
  connectPort(io, portPath, baudRate);
}

function connectPort(io, portPath, baudRate = 115200) {
  // If a port object exists, destroy it fully before opening a new one
  if (activePort) {
    try {
      if (activePort.isOpen) activePort.close(() => {});
    } catch (_) {}
    activePort.destroy();
    activePort = null;
  }
  stopDemo();
  _openPort(io, portPath, baudRate);
}

function disconnectPort(io) {
  stopDemo();
  resetAlertState(); // clear previous angles so SO2 doesn't false-trigger on reconnect
  if (activePort) {
    try {
      if (activePort.isOpen) {
        activePort.close(() => {
          activePort = null;
          io.emit("serial-status", { connected: false, port: null, mode: "idle" });
          console.log("[Serial] Disconnected by user.");
        });
        return;
      }
      activePort.destroy();
      activePort = null;
    } catch (_) { activePort = null; }
  }
  io.emit("serial-status", { connected: false, port: null, mode: "idle" });
}

function _openPort(io, portPath, baudRate) {
  console.log(`[Serial] Opening ${portPath} @ ${baudRate}...`);

  const port = new SerialPort({ path: portPath, baudRate, autoOpen: false });

  port.open((err) => {
    if (err) {
      console.error(`[Serial] Cannot open ${portPath}: ${err.message}`);
      io.emit("serial-status", { connected: false, port: portPath, mode: "idle", error: err.message });
      activePort = null;
      // Do NOT start demo — wait for user to connect manually
      return;
    }
    // Only assign to activePort after successful open
    activePort = port;
    console.log(`[Serial] ✓ Connected to ${portPath}`);
    io.emit("serial-status", { connected: true, port: portPath, mode: "live" });
    _attachParser(io, port, portPath);
  });

  // Catch open-phase errors (port busy, access denied, etc.)
  port.on("error", (err) => {
    if (activePort !== port) return;
    console.error(`[Serial] Error on ${portPath}: ${err.message}`);
    io.emit("serial-status", { connected: false, port: portPath, mode: "idle", error: err.message });
    activePort = null;
  });
}

function _attachParser(io, port, portPath) {
  const parser = port.pipe(new ReadlineParser({ delimiter: "\n" }));

  parser.on("data", async (raw) => {
    const line = raw.trim();
    if (!line.startsWith("{")) return; // ignore non-JSON lines
    try {
      const data = JSON.parse(line);
      if (data.mq7 !== undefined && data.temperature !== undefined) {
        await emitAndSave(io, data);
      }
    } catch {
      // malformed JSON — skip
    }
  });

  port.on("close", () => {
    if (activePort !== port) return;
    console.warn(`[Serial] ${portPath} closed unexpectedly.`);
    activePort = null;
    io.emit("serial-status", { connected: false, port: portPath, mode: "idle" });
  });
}

async function emitAndSave(io, data) {
  const alerts  = evaluateAlerts(data);
  const payload = { ...data, alerts, timestamp: new Date() };
  io.emit("sensor-update", payload);
  await SensorLog.create(payload).catch(() => {});
}

function startDemo(io) {
  stopDemo();
  console.log("[Demo] Running demo mode.");
  let t = 0;
  demoTimer = setInterval(() => {
    const roll  = ((Math.sin(t / 3) * 180) + 360) % 360;
    const pitch = ((Math.cos(t / 4) * 180) + 360) % 360;
    const data  = {
      mq7:         Math.floor(800  + 1500 * Math.abs(Math.sin(t / 10))),
      mq135:       Math.floor(500  + 1400 * Math.abs(Math.cos(t / 8))),
      temperature: parseFloat((28  + 20   * Math.abs(Math.sin(t / 15))).toFixed(1)),
      humidity:    parseFloat((50  + 30   * Math.abs(Math.cos(t / 12))).toFixed(1)),
      heart:       Math.floor(70000 + 20000 * Math.abs(Math.sin(t / 5))),
      roll:        parseFloat(roll.toFixed(2)),
      pitch:       parseFloat(pitch.toFixed(2)),
    };
    io.emit("sensor-update", { ...data, alerts: evaluateAlerts(data), timestamp: new Date() });
    t++;
  }, 2000);
}

function stopDemo() {
  if (demoTimer) { clearInterval(demoTimer); demoTimer = null; }
}

module.exports = { startSerialReader, connectPort, disconnectPort };
