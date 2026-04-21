import React, { useRef, useEffect, useState } from 'react';
import Webcam from 'react-webcam';
import { PoseLandmarker, HandLandmarker, FilesetResolver, DrawingUtils } from '@mediapipe/tasks-vision';

const defaultStatusText = 'Status: Analyzing Body & Finger Landmarks';
const KNEE_DRIFT_THRESHOLD = 0.12;
const TORSO_SHIFT_THRESHOLD = 0.08;
const HIP_DROP_THRESHOLD = 0.07;

const detectPoseIssues = (landmarks = []) => {
  const issues = [];

  const createIssue = (index, label) => {
    const point = landmarks[index];
    if (!point) return;
    issues.push({ label, x: point.x, y: point.y });
  };

  const checkKneeDrift = (hipIndex, kneeIndex, ankleIndex, label) => {
    const hip = landmarks[hipIndex];
    const knee = landmarks[kneeIndex];
    const ankle = landmarks[ankleIndex];
    if (!hip || !knee || !ankle) return;

    const centerLine = (hip.x + ankle.x) / 2;
    if (Math.abs(knee.x - centerLine) > KNEE_DRIFT_THRESHOLD) {
      createIssue(kneeIndex, `${label} knee is drifting outward`);
    }
  };

  const checkTorsoShift = () => {
    const leftShoulder = landmarks[11];
    const rightShoulder = landmarks[12];
    const leftHip = landmarks[23];
    const rightHip = landmarks[24];

    if (!leftShoulder || !rightShoulder || !leftHip || !rightHip) return;

    const shoulderCenterX = (leftShoulder.x + rightShoulder.x) / 2;
    const hipCenterX = (leftHip.x + rightHip.x) / 2;
    const deviation = hipCenterX - shoulderCenterX;
    if (Math.abs(deviation) > TORSO_SHIFT_THRESHOLD) {
      const direction = deviation > 0 ? 'right' : 'left';
      const shoulderIndex = deviation > 0 ? 12 : 11;
      createIssue(shoulderIndex, `Torso leaning ${direction}`);
    }
  };

  const checkHipDrop = () => {
    const leftHip = landmarks[23];
    const rightHip = landmarks[24];
    if (!leftHip || !rightHip) return;

    const hipDrop = Math.abs(leftHip.y - rightHip.y);
    if (hipDrop > HIP_DROP_THRESHOLD) {
      const lowerHipIndex = leftHip.y > rightHip.y ? 23 : 24;
      const side = leftHip.y > rightHip.y ? 'Left' : 'Right';
      createIssue(lowerHipIndex, `${side} hip is dropping`);
    }
  };

  checkKneeDrift(23, 25, 27, 'Left');
  checkKneeDrift(24, 26, 28, 'Right');
  checkTorsoShift();
  checkHipDrop();

  return issues;
};

const AITracker = ({ onIssueUpdate } = {}) => {
  const webcamRef = useRef(null);
  const canvasRef = useRef(null);
  const [isModelLoaded, setIsModelLoaded] = useState(false);
  const [issueText, setIssueText] = useState(defaultStatusText);
  const poseLandmarkerRef = useRef(null);
  const handLandmarkerRef = useRef(null);
  const frameIdRef = useRef(null);
  const lastIssueLabelRef = useRef(defaultStatusText);

  const updateStatusMessage = (message, issue) => {
    if (lastIssueLabelRef.current === message) return;
    lastIssueLabelRef.current = message;
    setIssueText(message);
    if (onIssueUpdate) {
      onIssueUpdate(issue);
    }
  };

  useEffect(() => {
    let active = true;

    const initializeMediaPipe = async () => {
      try {
        const vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.0/wasm"
        );

        poseLandmarkerRef.current = await PoseLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task",
            delegate: "GPU"
          },
          runningMode: "VIDEO",
          numPoses: 1,
        });

        handLandmarkerRef.current = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",
            delegate: "GPU"
          },
          runningMode: "VIDEO",
          numHands: 2,
        });

        if (active) {
          setIsModelLoaded(true);
        }
      } catch (error) {
        console.error("Error loading MediaPipe:", error);
      }
    };

    initializeMediaPipe();

    return () => {
      active = false;
      if (frameIdRef.current) cancelAnimationFrame(frameIdRef.current);
      if (poseLandmarkerRef.current) {
        poseLandmarkerRef.current.close();
      }
      if (handLandmarkerRef.current) {
        handLandmarkerRef.current.close();
      }
    };
  }, []);

  const detectPose = () => {
    if (
      !isModelLoaded ||
      !webcamRef.current ||
      !webcamRef.current.video ||
      !canvasRef.current
    ) {
      if (isModelLoaded) frameIdRef.current = requestAnimationFrame(detectPose);
      return;
    }

    const video = webcamRef.current.video;

    if (video.readyState !== 4) {
      frameIdRef.current = requestAnimationFrame(detectPose);
      return;
    }

    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");

    // Match canvas logical size to raw video size
    if (canvas.width !== video.videoWidth) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
    }

    const time = performance.now();
    let poseResult = null;
    let handResult = null;

    try {
      poseResult = poseLandmarkerRef.current.detectForVideo(video, time);
      handResult = handLandmarkerRef.current.detectForVideo(video, time);
    } catch (e) {
      // model not fully ready in video mode sometimes drops frame
    }

    ctx.save();
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // IMPORTANT: Mirror the context horizontally for drawing so it matches the mirrored webcam
    ctx.scale(-1, 1);
    ctx.translate(-canvas.width, 0);

    let highlightZones = [];
    if (poseResult && poseResult.landmarks && poseResult.landmarks.length > 0) {
      const drawingUtils = new DrawingUtils(ctx);
      const landmark = poseResult.landmarks[0];

      for (const pose of poseResult.landmarks) {
        // Draw bones
        drawingUtils.drawConnectors(pose, PoseLandmarker.POSE_CONNECTIONS, {
          color: "rgba(16, 185, 129, 0.5)",
          lineWidth: 4
        });

        // Draw joints
        drawingUtils.drawLandmarks(pose, {
          radius: (data) => DrawingUtils.lerp(data.from?.z, -0.15, 0.1, 5, 1),
          color: "#34d399",
          lineWidth: 2
        });
      }

      highlightZones = detectPoseIssues(landmark);
      const primaryIssue = highlightZones[0] || null;
      const statusMessage = primaryIssue ? `Warning: ${primaryIssue.label}` : defaultStatusText;
      updateStatusMessage(statusMessage, primaryIssue);
    } else {
      updateStatusMessage(defaultStatusText);
    }

    if (handResult && handResult.landmarks && handResult.landmarks.length > 0) {
      const drawingUtils = new DrawingUtils(ctx);
      for (const landmark of handResult.landmarks) {
        // Draw hand bones
        drawingUtils.drawConnectors(landmark, HandLandmarker.HAND_CONNECTIONS, {
          color: "rgba(16, 185, 129, 0.5)", // Tailwind emerald-500
          lineWidth: 4
        });

        // Draw individual fingers
        drawingUtils.drawLandmarks(landmark, {
          radius: (data) => DrawingUtils.lerp(data.from?.z, -0.15, 0.1, 5, 1),
          color: "#34d399", // Tailwind emerald-400
          lineWidth: 2
        });
      }
    }

    // Highlight any problematic joints
    if (highlightZones.length > 0) {
      ctx.save();
      ctx.strokeStyle = '#f87171';
      ctx.fillStyle = 'rgba(248, 113, 113, 0.18)';
      ctx.lineWidth = 4;
      ctx.setLineDash([8, 6]);
      highlightZones.forEach(zone => {
        const x = zone.x * canvas.width;
        const y = zone.y * canvas.height;
        ctx.beginPath();
        ctx.arc(x, y, 32, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
      ctx.setLineDash([]);
      ctx.restore();
    }

    ctx.restore();

    // Loop
    frameIdRef.current = requestAnimationFrame(detectPose);
  };

  // Start loop once model loads
  useEffect(() => {
    if (isModelLoaded) {
      frameIdRef.current = requestAnimationFrame(detectPose);
    }
  }, [isModelLoaded]);

  return (
    <div className="relative w-full max-w-2xl mx-auto rounded-xl overflow-hidden shadow-2xl bg-black border border-gray-800">
      {!isModelLoaded && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-gray-900/80 backdrop-blur-md">
          <div className="text-emerald-400 font-semibold text-lg flex flex-col items-center">
            <div className="w-10 h-10 rounded-full border-4 border-emerald-500 border-t-transparent animate-spin mb-4 shadow-[0_0_15px_rgba(16,185,129,0.5)]"></div>
            Loading Neural Network...
          </div>
        </div>
      )}

      <Webcam
        ref={webcamRef}
        audio={false}
        className="w-full h-auto object-cover"
        videoConstraints={{ facingMode: "user" }}
        mirrored={true}
      />

      {/* 
        The canvas overlays the webcam.
        Because Webcam is mirrored, the canvas drawing must also be mirrored.
        Instead of CSS mirroring, I mirrored the context during drawing so that the landmark X coordinates flip perfectly relative to the video texture mapping.
      */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full object-cover pointer-events-none"
      />

      <div className="absolute bottom-4 left-4 right-4 z-10 p-4 bg-gray-950/70 backdrop-blur-lg rounded-xl flex border border-white/10 shadow-lg justify-between items-center text-white">
        <div>
          <h3 className="font-bold text-lg text-emerald-400">AI Pose Tracking</h3>
          <p className="text-xs text-gray-300 tracking-wide mt-1">{issueText}</p>
        </div>
        <div className={`px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest ${isModelLoaded ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-yellow-500/20 text-yellow-500 border border-yellow-500/30'}`}>
          {isModelLoaded ? 'System Active' : 'Initializing'}
        </div>
      </div>
    </div>
  );
};

export default AITracker;
