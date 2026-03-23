const mongoose = require("mongoose");

const sensorSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  mq7: Number,        // CO gas (ppm analog)
  mq135: Number,      // Air quality (analog)
  temperature: Number,
  humidity: Number,
  heart: Number,      // IR value from MAX30102
  roll: Number,
  pitch: Number,
  tilt: Boolean,
  alerts: {
    toxicGas: Boolean,
    fire: Boolean,
    oxygenRisk: Boolean,
    fallDetected: Boolean,
    sulfurDioxide: Boolean,
  },
  timestamp: { type: Date, default: Date.now },
});

module.exports = mongoose.model("SensorLog", sensorSchema);
