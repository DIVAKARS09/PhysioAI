import { calculateAngleDeg, checkFraming, computeSymmetryPct, createEmaSmoother, getTripletConfidence } from './geometry.js';

/**
 * Exercise-specific movement state machine.
 * Produces real measured angles, ROM min/max/avg, left/right symmetry, velocity,
 * posture warnings, and confidence-gated repetition/set counts.
 * Zero random or simulated values.
 */
export function createMovementEngine({ rule, targetReps = 10, targetSets = 2 }) {
  const leftSmoother = createEmaSmoother(0.32);
  const rightSmoother = createEmaSmoother(0.32);
  const primarySmoother = createEmaSmoother(0.32);

  let phase = 'ready'; // ready | active_phase | peak | returning | low_confidence
  let repsInSet = 0;
  let totalReps = 0;
  let completedSets = 0;
  let repStartTime = null;
  let repDurationsSec = [];
  let romSamples = [];
  let confidenceSamples = [];
  let symmetrySamples = [];
  let warningCounts = {};
  let romMin = null;
  let romMax = null;

  const minVisibility = rule?.minVisibility ?? 0.55;
  const requiredIndices = rule
    ? [...new Set([...(rule.primaryTriplet?.left || []), ...(rule.primaryTriplet?.right || [])])]
    : [11, 12, 23, 24];

  const recordWarning = (label) => {
    warningCounts[label] = (warningCounts[label] || 0) + 1;
  };

  function detectPostureWarnings(landmarks) {
    const warnings = [];
    const ls = landmarks[11];
    const rs = landmarks[12];
    const lh = landmarks[23];
    const rh = landmarks[24];

    if (ls && rs && lh && rh) {
      const shoulderMidX = (ls.x + rs.x) / 2;
      const hipMidX = (lh.x + rh.x) / 2;
      const torsoLean = Math.abs(shoulderMidX - hipMidX);
      if (torsoLean > 0.085) {
        const msg = shoulderMidX > hipMidX ? 'Torso leaning right' : 'Torso leaning left';
        warnings.push(msg);
      }
      if (Math.abs(lh.y - rh.y) > 0.075) {
        warnings.push(lh.y > rh.y ? 'Left hip dropping' : 'Right hip dropping');
      }
    }

    if (rule?.ruleKey === 'squat' || rule?.ruleKey === 'lunge') {
      const lk = landmarks[25];
      const la = landmarks[27];
      const lhPt = landmarks[23];
      if (lhPt && lk && la) {
        const center = (lhPt.x + la.x) / 2;
        if (Math.abs(lk.x - center) > 0.11) warnings.push('Left knee drifting off alignment');
      }
      const rk = landmarks[26];
      const ra = landmarks[28];
      const rhPt = landmarks[24];
      if (rhPt && rk && ra) {
        const center = (rhPt.x + ra.x) / 2;
        if (Math.abs(rk.x - center) > 0.11) warnings.push('Right knee drifting off alignment');
      }
    }

    return warnings;
  }

  function processFrame(landmarks, timestampMs = Date.now()) {
    const framing = checkFraming(landmarks, requiredIndices);
    if (!framing.ok) {
      return {
        pausedForConfidence: true,
        guidance: framing.message,
        confidencePct: 0,
        phase: 'low_confidence',
        leftAngle: leftSmoother.value,
        rightAngle: rightSmoother.value,
        primaryAngle: primarySmoother.value,
        symmetryPct: null,
        repsInSet,
        totalReps,
        completedSets,
        warnings: [],
        event: null,
      };
    }

    if (!rule || !rule.primaryTriplet) {
      return {
        pausedForConfidence: false,
        guidance: 'Tracking visible. Manual rep counting active for this exercise (no validated angle rule).',
        confidencePct: Math.round(getTripletConfidence(landmarks, [11, 12, 23]) * 100),
        phase: 'manual',
        leftAngle: null,
        rightAngle: null,
        primaryAngle: null,
        symmetryPct: null,
        repsInSet,
        totalReps,
        completedSets,
        warnings: [],
        event: null,
      };
    }

    const leftConf = getTripletConfidence(landmarks, rule.primaryTriplet.left);
    const rightConf = getTripletConfidence(landmarks, rule.primaryTriplet.right);
    const avgConf = Math.max(leftConf, rightConf);
    const confidencePct = Math.round(Math.min(1, avgConf) * 100);

    if (avgConf < minVisibility) {
      return {
        pausedForConfidence: true,
        guidance: 'Tracking confidence is too low. Reposition with better lighting and keep joints visible.',
        confidencePct,
        phase: 'low_confidence',
        leftAngle: leftSmoother.value,
        rightAngle: rightSmoother.value,
        primaryAngle: primarySmoother.value,
        symmetryPct: null,
        repsInSet,
        totalReps,
        completedSets,
        warnings: [],
        event: null,
      };
    }

    const rawLeft = leftConf >= minVisibility ? calculateAngleDeg(landmarks[rule.primaryTriplet.left[0]], landmarks[rule.primaryTriplet.left[1]], landmarks[rule.primaryTriplet.left[2]]) : null;
    const rawRight = rightConf >= minVisibility ? calculateAngleDeg(landmarks[rule.primaryTriplet.right[0]], landmarks[rule.primaryTriplet.right[1]], landmarks[rule.primaryTriplet.right[2]]) : null;

    const leftAngle = rawLeft !== null ? leftSmoother.next(rawLeft) : null;
    const rightAngle = rawRight !== null ? rightSmoother.next(rawRight) : null;

    let rawPrimary = null;
    if (rawLeft !== null && rawRight !== null) rawPrimary = (rawLeft + rawRight) / 2;
    else if (rawLeft !== null) rawPrimary = rawLeft;
    else if (rawRight !== null) rawPrimary = rawRight;

    const primaryAngle = primarySmoother.next(rawPrimary);
    const symmetryPct = computeSymmetryPct(leftAngle, rightAngle);

    confidenceSamples.push(confidencePct);
    if (symmetryPct !== null) symmetrySamples.push(symmetryPct);
    if (primaryAngle !== null) {
      romSamples.push(primaryAngle);
      romMin = romMin === null ? primaryAngle : Math.min(romMin, primaryAngle);
      romMax = romMax === null ? primaryAngle : Math.max(romMax, primaryAngle);
    }

    const warnings = detectPostureWarnings(landmarks);
    warnings.forEach(recordWarning);

    // State machine for repetition detection
    let event = null;
    const isDecrease = rule.direction === 'decrease';
    const startTh = rule.startThresholdDeg;
    const peakTh = rule.peakThresholdDeg;

    if (primaryAngle !== null) {
      if (isDecrease) {
        if ((phase === 'ready' || phase === 'low_confidence') && primaryAngle <= startTh - 8) {
          phase = 'descending';
          repStartTime = timestampMs;
        } else if (phase === 'descending' && primaryAngle <= peakTh) {
          phase = 'peak';
        } else if (phase === 'peak' && primaryAngle > peakTh + 10) {
          phase = 'ascending';
        } else if (phase === 'ascending' && primaryAngle >= startTh) {
          phase = 'ready';
          event = completeRep(timestampMs);
        }
      } else {
        if ((phase === 'ready' || phase === 'low_confidence') && primaryAngle >= startTh + 8) {
          phase = 'rising';
          repStartTime = timestampMs;
        } else if (phase === 'rising' && primaryAngle >= peakTh) {
          phase = 'peak';
        } else if (phase === 'peak' && primaryAngle < peakTh - 10) {
          phase = 'lowering';
        } else if (phase === 'lowering' && primaryAngle <= startTh) {
          phase = 'ready';
          event = completeRep(timestampMs);
        }
      }
    }

    const guidance = warnings.length > 0 ? warnings[0] : 'Alignment looks steady. Continue with controlled speed.';

    return {
      pausedForConfidence: false,
      guidance,
      confidencePct,
      phase,
      leftAngle: leftAngle !== null ? Math.round(leftAngle) : null,
      rightAngle: rightAngle !== null ? Math.round(rightAngle) : null,
      primaryAngle: primaryAngle !== null ? Math.round(primaryAngle) : null,
      symmetryPct,
      repsInSet,
      totalReps,
      completedSets,
      warnings,
      event,
    };
  }

  function completeRep(timestampMs) {
    repsInSet += 1;
    totalReps += 1;
    if (repStartTime) {
      const durSec = Math.max(0.4, (timestampMs - repStartTime) / 1000);
      repDurationsSec.push(durSec);
      repStartTime = null;
    }

    if (repsInSet >= targetReps) {
      completedSets += 1;
      repsInSet = 0;
      if (completedSets >= targetSets) {
        return { type: 'exercise_complete', totalReps, completedSets };
      }
      return { type: 'set_complete', totalReps, completedSets };
    }
    return { type: 'rep_complete', repsInSet, totalReps };
  }

  function getSummary() {
    const avg = (arr) => (arr.length ? Math.round((arr.reduce((s, v) => s + v, 0) / arr.length) * 10) / 10 : null);
    return {
      reps_completed: totalReps,
      sets_completed: completedSets,
      rom_min_deg: romMin !== null ? Math.round(romMin * 10) / 10 : null,
      rom_max_deg: romMax !== null ? Math.round(romMax * 10) / 10 : null,
      rom_avg_deg: avg(romSamples),
      left_right_symmetry_pct: avg(symmetrySamples),
      avg_rep_duration_sec: avg(repDurationsSec),
      tracking_confidence_pct: avg(confidenceSamples),
      posture_warnings: Object.entries(warningCounts).map(([label, count]) => ({ label, count })),
      data_source: rule?.primaryTriplet ? 'measured_ai' : 'manual_fallback',
    };
  }

  function resetSet() {
    repsInSet = 0;
    phase = 'ready';
    repStartTime = null;
  }

  return { processFrame, getSummary, resetSet };
}
