
import React, { useEffect, useRef, useState } from 'react';
import { TreeState } from '../types';

interface HandTrackerProps {
  onStateChange: (state: TreeState) => void;
  onRotate: (rot: { x: number; y: number }) => void;
}

const GESTURE_MAP: Record<string, string> = {
  'FIST': '握拳 - 聚合',
  'PALM': '张手 - 散开',
  'PINCH': '捏合 - 放大',
  'SCISSORS': '剪刀 - 旋转',
  'NONE': '等待手势...'
};

export const HandTracker: React.FC<HandTrackerProps> = ({ onStateChange, onRotate }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [cursorPos, setCursorPos] = useState({ x: 0, y: 0 });
  const [currentGesture, setCurrentGesture] = useState('NONE');

  useEffect(() => {
    let handLandmarker: any;
    let animationFrame: number;

    const setupMediaPipe = async () => {
      const vision = await import('@mediapipe/tasks-vision');
      const { HandLandmarker, FilesetResolver } = vision;
      const filesetResolver = await FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.0/wasm"
      );
      handLandmarker = await HandLandmarker.createFromOptions(filesetResolver, {
        baseOptions: {
          modelAssetPath: "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",
          delegate: "GPU"
        },
        runningMode: "VIDEO",
        numHands: 1
      });
      startCamera();
    };

    const startCamera = async () => {
      if (!videoRef.current) return;
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { width: 640, height: 480 } 
      });
      videoRef.current.srcObject = stream;
      videoRef.current.onloadedmetadata = () => {
        videoRef.current?.play();
        setIsLoaded(true);
        detect();
      };
    };

    const detect = () => {
      if (videoRef.current && handLandmarker) {
        const startTimeMs = performance.now();
        const results = handLandmarker.detectForVideo(videoRef.current, startTimeMs);

        if (results.landmarks && results.landmarks.length > 0) {
          const landmarks = results.landmarks[0];
          
          const isFingerUp = (tip: number, joint: number) => landmarks[tip].y < landmarks[joint].y;
          
          const indexUp = isFingerUp(8, 6);
          const middleUp = isFingerUp(12, 10);
          const ringUp = isFingerUp(16, 14);
          const pinkyUp = isFingerUp(20, 18);
          
          const pinchDist = Math.sqrt(Math.pow(landmarks[4].x - landmarks[8].x, 2) + Math.pow(landmarks[4].y - landmarks[8].y, 2));

          let gesture = 'NONE';
          
          if (!indexUp && !middleUp && !ringUp && !pinkyUp) {
            gesture = 'FIST';
            onStateChange(TreeState.TREE);
          } else if (indexUp && middleUp && ringUp && pinkyUp) {
            gesture = 'PALM';
            onStateChange(TreeState.EXPLODE);
          } else if (indexUp && middleUp && !ringUp && !pinkyUp) {
            gesture = 'SCISSORS';
            // 剪刀手状态下，通过移动手掌来旋转
            const p0 = landmarks[0];
            onRotate({ x: (p0.x - 0.5) * 8, y: (p0.y - 0.5) * 8 });
          } else if (pinchDist < 0.05) {
            gesture = 'PINCH';
            onStateChange(TreeState.ZOOM);
          }

          setCurrentGesture(gesture);

          const p0 = landmarks[0];
          if (gesture !== 'SCISSORS') {
            onRotate({ x: (p0.x - 0.5) * 4, y: (p0.y - 0.5) * 4 });
          }
          setCursorPos({ x: p0.x * window.innerWidth, y: p0.y * window.innerHeight });
        } else {
          setCurrentGesture('NONE');
        }
      }
      animationFrame = requestAnimationFrame(detect);
    };

    setupMediaPipe();
    return () => {
      cancelAnimationFrame(animationFrame);
      if (videoRef.current?.srcObject) (videoRef.current.srcObject as MediaStream).getTracks().forEach(t => t.stop());
    };
  }, []);

  return (
    <>
      <div className="fixed bottom-6 right-6 w-52 h-40 rounded-2xl overflow-hidden border-2 border-yellow-500/50 shadow-[0_0_20px_rgba(255,215,0,0.3)] bg-black z-50">
        <video ref={videoRef} className="w-full h-full object-cover scale-x-[-1]" muted playsInline />
        <div className="absolute top-3 left-3 bg-black/70 px-3 py-1.5 rounded-lg text-[11px] text-yellow-400 font-bold uppercase tracking-wider">
          {GESTURE_MAP[currentGesture] || '检测中...'}
        </div>
        {!isLoaded && <div className="absolute inset-0 flex items-center justify-center bg-black/80 text-xs text-yellow-300 animate-pulse font-bold tracking-widest">初始化 AI 系统...</div>}
      </div>

      <div 
        className="fixed w-12 h-12 rounded-full border-2 border-yellow-400 bg-yellow-400/10 pointer-events-none z-[100] flex items-center justify-center transition-all duration-75"
        style={{ left: cursorPos.x, top: cursorPos.y, transform: 'translate(-50%, -50%)', boxShadow: '0 0 25px rgba(255, 215, 0, 0.6)' }}
      >
          <div className="w-1.5 h-1.5 bg-yellow-400 rounded-full shadow-[0_0_10px_#FFD700]" />
      </div>
    </>
  );
};
