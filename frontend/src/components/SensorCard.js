import React from "react";

// Badge thresholds — matched to alertLogic.js and ESP32 sketch
function getSensorBadge(key, value) {
  if (value === undefined || value === null) return "safe";

  switch (key) {
    case "mq7":
      if (value > 2000) return "danger";
      if (value > 1500) return "warning";
      return "safe";
    case "mq135":
      if (value > 2000) return "danger";
      if (value > 1400) return "warning";
      return "safe";
    case "temperature":
      if (value > 50) return "danger";
      if (value > 35) return "warning";
      return "safe";
    case "humidity":
      if (value > 85) return "danger";
      if (value > 70) return "warning";
      return "safe";
    case "heart":
      // Lower IR = worse; < 50000 is danger zone
      if (value < 50000) return "danger";
      if (value < 60000) return "warning";
      return "safe";
    case "roll":
    case "pitch":
      // Safe zone: 120–240° (upright). Outside = fall risk.
      if (value < 120 || value > 240) return "danger";
      if (value < 130 || value > 230) return "warning";
      return "safe";
    default:
      return "safe";
  }
}

export function SensorCard({ label, value, unit, sensorKey }) {
  const badge = getSensorBadge(sensorKey, value);
  const display =
    value !== undefined && value !== null
      ? typeof value === "number"
        ? value.toFixed(["temperature", "roll", "pitch"].includes(sensorKey) ? 2 : 0)
        : value
      : "—";

  return (
    <div className="sensor-card">
      <div className="label">{label}</div>
      <div className="value">{display}</div>
      <div className="unit">{unit}</div>
      <span className={`badge badge-${badge}`}>
        {badge.charAt(0).toUpperCase() + badge.slice(1)}
      </span>
    </div>
  );
}
