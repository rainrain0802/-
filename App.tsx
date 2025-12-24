
import React, { useState, Suspense, useCallback } from 'react';
import { Canvas } from '@react-three/fiber';
import { Experience } from './components/Experience';
import { Overlay } from './components/Overlay';
import { HandTracker } from './components/HandTracker';
import { AppState, TreeState } from './types';

// 初始状态不包含照片，由用户后续添加
const INITIAL_PHOTOS: string[] = [];

const App: React.FC = () => {
  const [appState] = useState<AppState>(AppState.EXPERIENCE);
  const [treeState, setTreeState] = useState<TreeState>(TreeState.TREE);
  const [useGesture, setUseGesture] = useState(true);
  const [handRotation, setHandRotation] = useState({ x: 0, y: 0 });
  const [photos, setPhotos] = useState<string[]>(INITIAL_PHOTOS);

  const toggleTreeState = useCallback(() => {
    setTreeState(prev => {
        if (prev === TreeState.TREE) return TreeState.EXPLODE;
        if (prev === TreeState.EXPLODE) return TreeState.ZOOM;
        return TreeState.TREE;
    });
  }, []);

  const handleAddPhoto = (url: string) => {
    setPhotos(prev => [url, ...prev]);
  };

  return (
    <div className="w-full h-screen bg-[#020104] relative overflow-hidden">
      {/* 3D 场景 */}
      <Canvas
        shadows
        camera={{ position: [0, 5, 20], fov: 40 }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
        onPointerDown={() => !useGesture && toggleTreeState()}
      >
        <Suspense fallback={null}>
          <Experience 
            treeState={treeState} 
            onStateChange={setTreeState}
            handRotation={handRotation}
            active={appState === AppState.EXPERIENCE}
            photos={photos}
          />
        </Suspense>
      </Canvas>

      {/* UI 层 */}
      <Overlay 
        treeState={treeState}
        gestureMode={useGesture}
        setGestureMode={setUseGesture}
        onAddPhoto={handleAddPhoto}
      />

      {/* 手势控制层 */}
      {useGesture && appState === AppState.EXPERIENCE && (
        <HandTracker 
          onStateChange={setTreeState}
          onRotate={setHandRotation}
        />
      )}
    </div>
  );
};

export default App;
