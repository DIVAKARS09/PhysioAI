/**
 * Joint geometry utilities for MediaPipe Pose landmarks (normalized 0..1 coordinates).
 * Pure functions — fully unit-testable outside the browser.
 */

export function calculateAngleDeg(a, b, c) {
  if (!a || !b || !c) return null;
  const abx = a.x - b.x;
  const aby = a.y - b.y;
  const cbx = c.x - b.x;
  const cby = c.y - b.y;

  const magAB = Math.hypot(abx, aby);
  const magCB = Math.hypot(cbx, cby);
  if (magAB < 1e-6 || magCB < 1e-6) return null;

  const dot = abx * cbx + aby * cby;
  const cosine = Math.max(-1, Math.min(1, dot / (magAB * magCB)));
  return (Math.acos(cosine) * 180) / Math.PI;
}

export function getTripletConfidence(landmarks, triplet) {
  if (!landmarks || !Array.isArray(triplet) || triplet.length !== 3) return 0;
  let sum = 0;
  for (const idx of triplet) {
    const pt = landmarks[idx];
    if (!pt) return 0;
    const vis = typeof pt.visibility === 'number' ? pt.visibility : 0.8;
    sum += vis;
  }
  return sum / 3;
}

export function checkFraming(landmarks, requiredIndices = []) {
  if (!landmarks || !landmarks.length) {
    return { ok: false, message: 'No person detected. Step into the camera frame.' };
  }
  const margin = 0.03;
  let outOfBounds = 0;
  let lowVis = 0;

  for (const idx of requiredIndices) {
    const pt = landmarks[idx];
    if (!pt || (typeof pt.visibility === 'number' && pt.visibility < 0.45)) {
      lowVis += 1;
    } else if (pt.x < margin || pt.x > 1 - margin || pt.y < margin || pt.y > 1 - margin) {
      outOfBounds += 1;
    }
  }

  if (lowVis > Math.floor(requiredIndices.length / 2)) {
    return { ok: false, message: 'Key joints are occluded. Improve lighting and face the camera.' };
  }
  if (outOfBounds > 0) {
    return { ok: false, message: 'Step back slightly so your target joints stay fully inside the frame.' };
  }
  return { ok: true, message: 'Framing looks good.' };
}

export function computeSymmetryPct(leftVal, rightVal) {
  if (leftVal === null || rightVal === null) return null;
  const maxVal = Math.max(Math.abs(leftVal), Math.abs(rightVal), 1e-6);
  const diff = Math.abs(leftVal - rightVal);
  return Math.max(0, Math.round((1 - diff / maxVal) * 100));
}

export function createEmaSmoother(alpha = 0.35) {
  let current = null;
  return {
    next(value) {
      if (value === null || value === undefined || Number.isNaN(value)) return current;
      current = current === null ? value : alpha * value + (1 - alpha) * current;
      return current;
    },
    reset() {
      current = null;
    },
    get value() {
      return current;
    },
  };
}
