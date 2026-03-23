import React, { useState, useEffect } from "react";
import axios from "axios";

const BAUD_OPTIONS = [9600, 19200, 38400, 57600, 115200, 230400];

export default function DevicePanel({ serialStatus }) {
  const [ports, setPorts]         = useState([]);
  const [selectedPort, setSelectedPort] = useState("");
  const [baudRate, setBaudRate]   = useState(115200);
  const [loading, setLoading]     = useState(false);
  const [message, setMessage]     = useState("");
  const [open, setOpen]           = useState(true);

  // Load available ports on mount and when panel opens
  useEffect(() => { if (open) fetchPorts(); }, [open]);

  async function fetchPorts() {
    try {
      const { data } = await axios.get("/api/ports");
      setPorts(data.available || []);
      // Pre-select configured port or first available
      if (!selectedPort) {
        setSelectedPort(data.configured || data.available?.[0]?.path || "");
      }
    } catch {
      setMessage("Could not fetch ports. Is the backend running?");
    }
  }

  async function handleConnect() {
    if (!selectedPort) return setMessage("Select a COM port first.");
    setLoading(true); setMessage("");
    try {
      await axios.post("/api/ports/connect", { port: selectedPort, baudRate });
      setMessage(`Connecting to ${selectedPort}…`);
    } catch (err) {
      setMessage(err.response?.data?.error || "Connection failed.");
    } finally {
      setLoading(false);
    }
  }

  async function handleDisconnect() {
    setLoading(true); setMessage("");
    try {
      await axios.post("/api/ports/disconnect");
      setMessage("Disconnected.");
    } catch {
      setMessage("Disconnect failed.");
    } finally {
      setLoading(false);
    }
  }

  const isLive = serialStatus?.mode === "live";
  const isDemo = serialStatus?.mode === "demo";

  return (
    <div className="device-panel">
      {/* Header — click to collapse */}
      <div className="device-panel-header" onClick={() => setOpen((o) => !o)}>
        <div className="device-panel-title">
          <span className="device-icon">🔌</span>
          <span>Device Connection</span>
          {serialStatus && (
            <span className={`mode-badge ${isLive ? "mode-live" : isDemo ? "mode-demo" : "mode-idle"}`}>
              {isLive ? "● LIVE" : isDemo ? "◌ DEMO" : "○ IDLE"}
            </span>
          )}
        </div>
        <span className="collapse-arrow">{open ? "▲" : "▼"}</span>
      </div>

      {open && (
        <div className="device-panel-body">
          {/* Current status */}
          {serialStatus && (
            <div className={`serial-status-row ${isLive ? "status-live" : isDemo ? "status-demo" : "status-idle"}`}>
              {isLive  && <>✓ Connected to <strong>{serialStatus.port}</strong> — receiving live data</>}
              {isDemo  && <>⚠ Demo mode — {serialStatus.error || `could not open ${serialStatus.port}`}</>}
              {!isLive && !isDemo && <>○ No device connected</>}
            </div>
          )}

          <div className="device-controls">
            {/* Port selector */}
            <div className="device-field">
              <label>COM Port</label>
              <div className="port-select-row">
                <select
                  value={selectedPort}
                  onChange={(e) => setSelectedPort(e.target.value)}
                  disabled={isLive}
                >
                  {ports.length === 0 && <option value="">No ports found</option>}
                  {ports.map((p) => (
                    <option key={p.path} value={p.path}>
                      {p.path} — {p.manufacturer}
                    </option>
                  ))}
                </select>
                <button className="btn-refresh" onClick={fetchPorts} title="Refresh port list">⟳</button>
              </div>
            </div>

            {/* Baud rate */}
            <div className="device-field">
              <label>Baud Rate</label>
              <select
                value={baudRate}
                onChange={(e) => setBaudRate(Number(e.target.value))}
                disabled={isLive}
              >
                {BAUD_OPTIONS.map((b) => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            </div>

            {/* Connect / Disconnect */}
            <div className="device-actions">
              {!isLive ? (
                <button
                  className="btn-connect"
                  onClick={handleConnect}
                  disabled={loading || !selectedPort}
                >
                  {loading ? "Connecting…" : "⚡ Connect"}
                </button>
              ) : (
                <button
                  className="btn-disconnect"
                  onClick={handleDisconnect}
                  disabled={loading}
                >
                  {loading ? "Disconnecting…" : "✕ Disconnect"}
                </button>
              )}
            </div>
          </div>

          {/* Port list table */}
          {ports.length > 0 && (
            <div className="port-table-wrap">
              <table className="port-table">
                <thead>
                  <tr><th>Port</th><th>Manufacturer</th><th>Description</th></tr>
                </thead>
                <tbody>
                  {ports.map((p) => (
                    <tr
                      key={p.path}
                      className={selectedPort === p.path ? "port-row-selected" : ""}
                      onClick={() => !isLive && setSelectedPort(p.path)}
                    >
                      <td><code>{p.path}</code></td>
                      <td>{p.manufacturer}</td>
                      <td className="port-desc">{p.description}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {ports.length === 0 && (
            <p className="no-ports-msg">
              No COM ports detected. Plug in your ESP32 and click ⟳ to refresh.
            </p>
          )}

          {message && <div className="device-message">{message}</div>}
        </div>
      )}
    </div>
  );
}
