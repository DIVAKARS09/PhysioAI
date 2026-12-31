import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateAngleDeg, computeSymmetryPct, createEmaSmoother, checkFraming } from '../src/ai/geometry.js';
import { createMovementEngine } from '../src/ai/movementEngine.js';

test('calculateAngleDeg computes right and straight angles accurately', () => {
  const rightAngle = calculateAngleDeg({ x: 0, y: 1 }, { x: 0, y: 0 }, { x: 1, y: 0 });
  assert.ok(Math.abs(rightAngle - 90) < 0.01);

  const straight = calculateAngleDeg({ x: -1, y: 0 }, { x: 0, y: 0 }, { x: 1, y: 0 });
  assert.ok(Math.abs(straight - 180) < 0.01);
});

test('computeSymmetryPct returns 100 for equal sides and drops with asymmetry', () => {
  assert.equal(computeSymmetryPct(100, 100), 100);
  assert.equal(computeSymmetryPct(80, 100), 80);
});

test('EMA smoother attenuates sudden spikes', () => {
  const s = createEmaSmoother(0.5);
  assert.equal(s.next(100), 100);
  assert.equal(s.next(120), 110);
});

test('checkFraming pauses when landmarks are missing or low visibility', () => {
  assert.equal(checkFraming([], [11, 12]).ok, false);
  const lowVis = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0.1 }));
  assert.equal(checkFraming(lowVis, [11, 12, 23, 24]).ok, false);
});

test('movementEngine counts a full squat rep and records ROM without random values', () => {
  const rule = {
    ruleKey: 'squat',
    primaryTriplet: { left: [23, 25, 27], right: [24, 26, 28] },
    startThresholdDeg: 160,
    peakThresholdDeg: 110,
    direction: 'decrease',
    minVisibility: 0.55,
  };
  const engine = createMovementEngine({ rule, targetReps: 2, targetSets: 1 });

  const makeFrame = (kneeDeg) => {
    const rad = (kneeDeg * Math.PI) / 180;
    const landmarks = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0.95 }));
    // Shoulders & hips upright
    landmarks[11] = { x: 0.45, y: 0.25, visibility: 0.95 };
    landmarks[12] = { x: 0.55, y: 0.25, visibility: 0.95 };
    landmarks[23] = { x: 0.45, y: 0.5, visibility: 0.95 };
    landmarks[24] = { x: 0.55, y: 0.5, visibility: 0.95 };
    // Knees at origin of angle
    landmarks[25] = { x: 0.45, y: 0.7, visibility: 0.95 };
    landmarks[26] = { x: 0.55, y: 0.7, visibility: 0.95 };
    // Ankles rotated relative to knee->hip vector (upwards: 0, -0.2)
    landmarks[27] = { x: 0.45 + 0.2 * Math.sin(rad), y: 0.7 - 0.2 * Math.cos(rad), visibility: 0.95 };
    landmarks[28] = { x: 0.55 + 0.2 * Math.sin(rad), y: 0.7 - 0.2 * Math.cos(rad), visibility: 0.95 };
    return landmarks;
  };

  let time = 1000;
  let lastResult;
  const sequence = [175, 175, 150, 130, 105, 92, 90, 92, 105, 128, 150, 168, 175, 175, 175];
  for (const deg of sequence) {
    lastResult = engine.processFrame(makeFrame(deg), time);
    time += 250;
  }

  const summary = engine.getSummary();
  assert.equal(summary.reps_completed, 1);
  assert.equal(summary.data_source, 'measured_ai');
  assert.ok(summary.rom_min_deg !== null && summary.rom_max_deg !== null);
  assert.ok(summary.tracking_confidence_pct >= 90);
  assert.equal(lastResult.pausedForConfidence, false);
});
