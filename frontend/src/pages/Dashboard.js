import React, { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { io } from "socket.io-client";
import axios from "axios";
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from "recharts";
import { useAuth } from "../context/AuthContext";
import { SensorCard } from "../components/SensorCard";
import DevicePanel from "../components/DevicePanel";

const SOCKET_URL = "http://localhost:5001";
const MAX_CHART_POINTS = 30;

const ALERT_DEFS = [
  { key: "toxicGas",      label: "☠️ Toxic Gas" },
  { key: "fire",          label: "🔥 Fire Risk" },
  { key: "oxygenRisk",    label: "😮 Oxygen Risk" },
  { key: "fallDetected",  label: "🤸 Fall Detected" },
  { key: "sulfurDioxide", label: "🟡 Sulfur Dioxide" },
];

export default function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [history, setHistory] = useState([]);
  const [connected, setConnected] = useState(false);
  const [serialStatus, setSerialStatus] = useState(null);
  const [so2Popup, setSo2Popup] = useState(false);
  const socketRef = useRef(null);
  const so2TimerRef = useRef(null);
  const serialStatusRef = useRef(null); // track live status inside socket handler

  useEffect(() => {
    const socket = io(SOCKET_URL, { transports: ["websocket"] });
    socketRef.current = socket;

    socket.on("connect",      () => setConnected(true));
    socket.on("disconnect",   () => setConnected(false));
    socket.on("serial-status", (status) => {
      setSerialStatus(status);
      serialStatusRef.current = status;
      // Clear data immediately when disconnected or switched to demo
      if (status.mode !== "live") {
        setData(null);
        setHistory([]);
      }
    });

    socket.on("sensor-update", (payload) => {
      // Only show real ESP32 data — ignore demo mode updates
      if (serialStatusRef.current?.mode !== "live") return;
      setData(payload);

      // Show SO2 popup when tilt/LED is active
      if (payload.alerts?.sulfurDioxide) {
        setSo2Popup(true);
        clearTimeout(so2TimerRef.current);
        so2TimerRef.current = setTimeout(() => setSo2Popup(false), 5000);
      }

      setHistory((prev) => {
        const point = {
          time: new Date(payload.timestamp).toLocaleTimeString(),
          CO: payload.mq7,
          AQ: payload.mq135,
          Temp: parseFloat(payload.temperature?.toFixed(1)),
        };
        const next = [...prev, point];
        return next.length > MAX_CHART_POINTS ? next.slice(-MAX_CHART_POINTS) : next;
      });
    });

    return () => { socket.disconnect(); clearTimeout(so2TimerRef.current); };
  }, []);

  const handleLogout = () => { logout(); navigate("/login"); };
  const handleExport = () => window.open(`${SOCKET_URL}/api/sensor-data/export`, "_blank");

  const alerts = data?.alerts || {};
  const anyAlert = Object.values(alerts).some(Boolean);
  const statusClass = !data ? "status-safe" : anyAlert ? "status-emergency" : "status-safe";
  const statusText  = !data ? "Waiting for data…" : anyAlert ? "⚠ EMERGENCY — Alert Active" : "✅ All Systems Normal";

  return (
    <div className="dashboard">
      {/* SO2 Popup */}
      {so2Popup && (
        <div className="so2-popup">
          <div className="so2-popup-inner">
            <div className="so2-icon">🟡</div>
            <div>
              <div className="so2-title">Sulfur Dioxide Gas Detected!</div>
              <div className="so2-sub">ESP32 tilt sensor triggered — possible SO₂ exposure. Move to fresh air immediately.</div>
            </div>
            <button className="so2-close" onClick={() => setSo2Popup(false)}>✕</button>
          </div>
        </div>
      )}

      {/* Navbar */}
      <nav className="navbar">
        <div className="brand">🛡️ <span>Hazard</span>Guard</div>
        <div className="nav-right">
          <div className="conn-badge">
            <div className={`conn-dot ${connected ? "online" : ""}`} />
            {connected ? "Live" : "Disconnected"}
          </div>
          {serialStatus && (
            <div className="conn-badge" style={{ fontSize: "0.72rem" }}>
              <div className={`conn-dot ${serialStatus.connected ? "online" : ""}`} />
              {serialStatus.connected ? `ESP32 @ ${serialStatus.port}` : `No ESP32 (${serialStatus.port})`}
            </div>
          )}
          <span className="user-name">👤 {user?.name}</span>
          <button className="btn-logout" onClick={handleLogout}>Logout</button>
        </div>
      </nav>

      <div className="dashboard-body">
        <DevicePanel serialStatus={serialStatus} />

        {/* Status Bar */}
        <div className={`status-bar ${statusClass}`}>
          {statusText}
          <button className="btn-export" style={{ marginLeft: "auto" }} onClick={handleExport}>
            ⬇ Export CSV
          </button>
        </div>

        {/* Alert Boxes */}
        <div className="alerts-grid">
          {ALERT_DEFS.map(({ key, label }) => (
            <div key={key} className={`alert-box ${alerts[key] ? "active" : ""}`}>
              <div className={`led ${alerts[key] ? "red" : ""}`} />
              {label}
            </div>
          ))}
        </div>

        {/* Sensor Cards */}
        <div className="sensor-grid">
          <SensorCard label="CO Gas (MQ7)"        value={data?.mq7}         unit="Analog value" sensorKey="mq7" />
          <SensorCard label="Air Quality (MQ135)"  value={data?.mq135}       unit="Analog value" sensorKey="mq135" />
          <SensorCard label="Temperature"          value={data?.temperature} unit="°C"           sensorKey="temperature" />
          <SensorCard label="Humidity"             value={data?.humidity}    unit="%"            sensorKey="humidity" />
          <SensorCard label="Heart IR (MAX30102)"  value={data?.heart}       unit="IR value"     sensorKey="heart" />
          <SensorCard label="Roll (MPU6050)"       value={data?.roll}        unit="°"            sensorKey="roll" />
          <SensorCard label="Pitch (MPU6050)"      value={data?.pitch}       unit="°"            sensorKey="pitch" />
        </div>

        {/* Live Chart */}
        {history.length > 1 && (
          <div className="chart-section">
            <h3>📈 Live Sensor Trends</h3>
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={history}>
                <CartesianGrid strokeDasharray="3 3" stroke="#d0d9f0" />
                <XAxis dataKey="time" tick={{ fill: "#5a6a85", fontSize: 11 }} interval="preserveStartEnd" />
                <YAxis tick={{ fill: "#5a6a85", fontSize: 11 }} />
                <Tooltip contentStyle={{ background: "#fff", border: "1px solid #d0d9f0", borderRadius: 8 }} />
                <Line type="monotone" dataKey="CO"   stroke="#dc2626" dot={false} strokeWidth={2} />
                <Line type="monotone" dataKey="AQ"   stroke="#d97706" dot={false} strokeWidth={2} />
                <Line type="monotone" dataKey="Temp" stroke="#16a34a" dot={false} strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
            <div style={{ display: "flex", gap: "1.5rem", marginTop: "0.5rem", fontSize: "0.78rem", color: "#5a6a85" }}>
              <span style={{ color: "#dc2626" }}>● CO (MQ7)</span>
              <span style={{ color: "#d97706" }}>● Air Quality (MQ135)</span>
              <span style={{ color: "#16a34a" }}>● Temperature</span>
            </div>
          </div>
        )}

        {!data && (
          <div style={{ textAlign: "center", color: "#5a6a85", padding: "3rem" }}>
            Waiting for ESP32 sensor data…<br />
            <small>Make sure the backend is running and COM port is configured.</small>
          </div>
        )}
      </div>
    </div>
  );
}
