/**
 * listPorts.js
 * Run this to find your ESP32 COM port:
 *   node listPorts.js
 */
const { SerialPort } = require("serialport");

SerialPort.list().then((ports) => {
  if (ports.length === 0) {
    console.log("No COM ports found. Make sure ESP32 is plugged in.");
    return;
  }
  console.log("Available COM ports:\n");
  ports.forEach((p) => {
    console.log(`  Port:         ${p.path}`);
    console.log(`  Manufacturer: ${p.manufacturer || "unknown"}`);
    console.log(`  Description:  ${p.friendlyName || p.pnpId || "—"}`);
    console.log("  ---");
  });
  console.log('\nCopy the correct port path into backend/.env → SERIAL_PORT=COMx');
});
