const express = require("express");
const { Parser } = require("json2csv");
const SensorLog = require("../models/SensorLog");
const auth = require("../middleware/auth");
const router = express.Router();

// GET /api/sensor-data  — last 50 records for logged-in user
router.get("/", auth, async (req, res) => {
  try {
    const logs = await SensorLog.find({ userId: req.userId })
      .sort({ timestamp: -1 })
      .limit(50);
    res.json(logs);
  } catch {
    res.status(500).json({ error: "Server error" });
  }
});

// POST /api/sensor-data  — manual push (also used internally)
router.post("/", auth, async (req, res) => {
  try {
    const log = await SensorLog.create({ ...req.body, userId: req.userId });
    res.status(201).json(log);
  } catch {
    res.status(500).json({ error: "Server error" });
  }
});

// GET /api/sensor-data/export  — CSV download
router.get("/export", auth, async (req, res) => {
  try {
    const logs = await SensorLog.find({ userId: req.userId }).sort({ timestamp: -1 }).limit(500);
    const fields = ["timestamp", "mq7", "mq135", "temperature", "humidity", "heart", "roll", "pitch"];
    const parser = new Parser({ fields });
    const csv = parser.parse(logs.map((l) => l.toObject()));
    res.header("Content-Type", "text/csv");
    res.attachment("sensor_data.csv");
    res.send(csv);
  } catch {
    res.status(500).json({ error: "Export failed" });
  }
});

module.exports = router;
