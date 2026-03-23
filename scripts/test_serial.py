"""
test_serial.py
──────────────
Simulates ESP32 serial output on a virtual COM port for testing
without real hardware. Prints JSON lines to stdout every 2 seconds.

Usage:
    python scripts/test_serial.py

Pipe this into your backend by setting SERIAL_PORT to the correct port,
OR just run the backend — it auto-falls back to demo mode if no port found.
"""

import json, time, random, math

def generate_data(t):
    return {
        "mq7":         int(1000 + 1500 * abs(math.sin(t / 10))),
        "mq135":       int(900  + 1400 * abs(math.cos(t / 8))),
        "temperature": round(28 + 20 * abs(math.sin(t / 15)), 1),
        "humidity":    round(50 + 30 * abs(math.cos(t / 12)), 1),
        "heart":       int(70000 + 20000 * abs(math.sin(t / 5))),
        "roll":        round(80 * math.sin(t / 3), 1),
        "pitch":       round(80 * math.cos(t / 4), 1),
    }

if __name__ == "__main__":
    print("Simulating ESP32 serial output (Ctrl+C to stop)...")
    t = 0
    while True:
        print(json.dumps(generate_data(t)), flush=True)
        t += 1
        time.sleep(2)
