// Angle change threshold in degrees — trigger SO2 alert if exceeded
const ANGLE_CHANGE_THRESHOLD = 30;

// Track previous angles between readings
let prevRoll  = null;
let prevPitch = null;

function evaluateAlerts({ mq7, mq135, temperature, heart, roll, pitch }) {
  const toxicGas     = mq7 > 2000 && mq135 > 2000;
  const fire         = temperature > 50 && mq135 > 1800;
  const oxygenRisk   = heart !== undefined && heart < 50000 && mq7 > 1800;
  const fallDetected = roll < 120 || roll > 240 || pitch < 120 || pitch > 240;

  // SO2 alert: angle changed more than threshold since last reading
  let sulfurDioxide = false;
  if (prevRoll !== null && prevPitch !== null) {
    const rollDelta  = Math.abs(roll  - prevRoll);
    const pitchDelta = Math.abs(pitch - prevPitch);
    sulfurDioxide = rollDelta > ANGLE_CHANGE_THRESHOLD || pitchDelta > ANGLE_CHANGE_THRESHOLD;
  }

  // Store for next comparison
  prevRoll  = roll;
  prevPitch = pitch;

  return { toxicGas, fire, oxygenRisk, fallDetected, sulfurDioxide };
}

// Reset state (called on disconnect)
function resetAlertState() {
  prevRoll  = null;
  prevPitch = null;
}

module.exports = { evaluateAlerts, resetAlertState };
