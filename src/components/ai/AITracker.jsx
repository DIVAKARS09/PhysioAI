import { useEffect, useRef, useState } from 'react';
import Webcam from 'react-webcam';
import { PoseLandmarker, HandLandmarker, FilesetResolver, DrawingUtils } from '@mediapipe/tasks-vision';
import { AlertTriangle, CameraOff, Loader2, RefreshCw } from 'lucide-react';
import { createMovementEngine } from '../../ai/movementEngine';
import { Badge, Button } from '../ui';

const AITracker = ({
  exercise,
  isRunning = false,
  isPaused = false,
  onTelemetry,
  onEngineReady,
}) => {
  const webcamRef = useRef(null);
  const canvasRef = useRef(null);
  const poseRef = useRef(null);
  const handRef = useRef(null);
  const rafRef = useRef(null);
  const lastVideoTimeRef = useRef(-1);
  const lastTsRef = useRef(0);
  const engineRef = useRef(null);
  const onTelemetryRef = useRef(onTelemetry);
  const stateRef = useRef({ isRunning, isPaused });

  const [modelStatus, setModelStatus] = useState('loading'); // loading | ready | error
  const [cameraError, setCameraError] = useState('');
  const [overlayBadge, setOverlayBadge] = useState({ text: 'Initializing', variant: 'amber' });

  useEffect(() => {
    onTelemetryRef.current = onTelemetry;
  }, [onTelemetry]);

  useEffect(() => {
    stateRef.current = { isRunning, isPaused };
  }, [isRunning, isPaused]);

  // Create fresh movement engine per exercise change
  useEffect(() => {
    const engine = createMovementEngine({
      rule: exercise?.angle_rules || null,
      targetReps: Number(exercise?.reps) || 10,
      targetSets: Number(exercise?.sets) || 2,
    });
    engineRef.current = engine;
    onEngineReady?.(engine);
  }, [exercise?.id, exercise?.reps, exercise?.sets, exercise?.angle_rules, onEngineReady]);

  // Load MediaPipe models once with GPU -> CPU fallback
  useEffect(() => {
    let active = true;

    async function loadModels() {
      setModelStatus('loading');
      try {
        const vision = await FilesetResolver.forVisionTasks(
          'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.34/wasm'
        );

        const buildPose = async (delegate) =>
          PoseLandmarker.createFromOptions(vision, {
            baseOptions: {
              modelAssetPath:
                'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task',
              delegate,
            },
            runningMode: 'VIDEO',
            numPoses: 1,
            minPoseDetectionConfidence: 0.5,
            minPosePresenceConfidence: 0.5,
            minTrackingConfidence: 0.5,
          });

        try {
          poseRef.current = await buildPose('GPU');
        } catch {
          poseRef.current = await buildPose('CPU');
        }

        // Load hand landmarker only for wrist/hand drills or optional lightweight pass
        if (exercise?.category_slug === 'wrist-hand') {
          try {
            handRef.current = await HandLandmarker.createFromOptions(vision, {
              baseOptions: {
                modelAssetPath:
                  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
                delegate: 'CPU',
              },
              runningMode: 'VIDEO',
              numHands: 2,
            });
          } catch {
            handRef.current = null;
          }
        }

        if (active) {
          setModelStatus('ready');
          setOverlayBadge({ text: 'Ready', variant: 'teal' });
        }
      } catch (err) {
        console.error('MediaPipe load error:', err);
        if (active) {
          setModelStatus('error');
          setOverlayBadge({ text: 'Model Error', variant: 'danger' });
        }
      }
    }

    loadModels();

    return () => {
      active = false;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      try { poseRef.current?.close(); } catch { /* noop */ }
      try { handRef.current?.close(); } catch { /* noop */ }
      poseRef.current = null;
      handRef.current = null;
    };
  }, [exercise?.category_slug]);

  useEffect(() => {
    if (modelStatus !== 'ready') return undefined;

    const loop = () => {
      const video = webcamRef.current?.video;
      const canvas = canvasRef.current;

      if (video && canvas && video.readyState >= 2 && poseRef.current) {
        if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
        }

        const nowMs = performance.now();
        const safeTs = nowMs > lastTsRef.current ? nowMs : lastTsRef.current + 1;

        if (video.currentTime !== lastVideoTimeRef.current) {
          lastVideoTimeRef.current = video.currentTime;
          lastTsRef.current = safeTs;

          const ctx = canvas.getContext('2d');
          ctx.save();
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          ctx.scale(-1, 1);
          ctx.translate(-canvas.width, 0);

          let poseResult = null;
          let handResult = null;
          try {
            poseResult = poseRef.current.detectForVideo(video, safeTs);
            if (handRef.current) handResult = handRef.current.detectForVideo(video, safeTs);
          } catch {
            // Drop occasional frame safely
          }

          const drawingUtils = new DrawingUtils(ctx);
          const primaryLandmarks = poseResult?.landmarks?.[0] || [];

          if (primaryLandmarks.length > 0) {
            drawingUtils.drawConnectors(primaryLandmarks, PoseLandmarker.POSE_CONNECTIONS, {
              color: 'rgba(13, 148, 136, 0.72)',
              lineWidth: 3,
            });
            drawingUtils.drawLandmarks(primaryLandmarks, {
              color: '#0284c7',
              fillColor: '#ffffff',
              lineWidth: 1.5,
              radius: 3.5,
            });
          }

          if (handResult?.landmarks?.length) {
            for (const hand of handResult.landmarks) {
              drawingUtils.drawConnectors(hand, HandLandmarker.HAND_CONNECTIONS, {
                color: 'rgba(2, 132, 199, 0.75)',
                lineWidth: 2.5,
              });
              drawingUtils.drawLandmarks(hand, { color: '#0d9488', radius: 3 });
            }
          }

          ctx.restore();

          if (stateRef.current.isRunning && !stateRef.current.isPaused && engineRef.current) {
            const telemetry = engineRef.current.processFrame(primaryLandmarks, Date.now());
            onTelemetryRef.current?.(telemetry);
            setOverlayBadge(
              telemetry.pausedForConfidence
                ? { text: 'Reposition', variant: 'amber' }
                : telemetry.warnings.length
                ? { text: 'Adjust Form', variant: 'amber' }
                : { text: `Tracking ${telemetry.confidencePct}%`, variant: 'teal' }
            );
          }
        }
      }

      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [modelStatus]);

  return (
    <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-slate-900 border border-slate-300 dark:border-slate-700">
      {cameraError ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center text-white bg-slate-900">
          <CameraOff className="h-10 w-10 text-amber-400 mb-3" />
          <h3 className="text-base font-semibold">Camera unavailable</h3>
          <p className="text-sm text-slate-300 mt-1 max-w-sm">{cameraError}</p>
          <Button variant="secondary" size="sm" className="mt-4" onClick={() => setCameraError('')}>
            <RefreshCw className="h-4 w-4" /> Retry Camera
          </Button>
        </div>
      ) : (
        <>
          <Webcam
            ref={webcamRef}
            audio={false}
            mirrored
            className="w-full h-full object-cover"
            videoConstraints={{ facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } }}
            onUserMediaError={(err) =>
              setCameraError(
                err?.name === 'NotAllowedError'
                  ? 'Camera permission was denied. Allow camera access in browser settings or use manual tracking.'
                  : 'No accessible camera device detected.'
              )
            }
          />
          <canvas ref={canvasRef} className="absolute inset-0 w-full h-full object-cover pointer-events-none" />
        </>
      )}

      {modelStatus === 'loading' && !cameraError && (
        <div className="absolute inset-0 bg-slate-900/75 flex flex-col items-center justify-center text-white gap-3 z-20">
          <Loader2 className="h-8 w-8 animate-spin text-teal-400" />
          <p className="text-sm font-medium">Loading MediaPipe pose tracking model...</p>
        </div>
      )}

      {modelStatus === 'error' && !cameraError && (
        <div className="absolute inset-0 bg-slate-900/85 flex flex-col items-center justify-center text-white p-6 text-center z-20">
          <AlertTriangle className="h-8 w-8 text-amber-400 mb-2" />
          <p className="text-sm font-semibold">AI model could not be loaded (check internet connection).</p>
          <p className="text-xs text-slate-300 mt-1">You can still complete this session using manual set logging.</p>
        </div>
      )}

      <div className="absolute top-3 left-3 z-10 flex items-center gap-2">
        <Badge variant={overlayBadge.variant}>{overlayBadge.text}</Badge>
        {isPaused && <Badge variant="neutral">Paused</Badge>}
      </div>
    </div>
  );
};

export default AITracker;
