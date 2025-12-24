
import React, { useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Environment, ContactShadows, Stars } from '@react-three/drei';
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing';
import { ChristmasTree } from './ChristmasTree';
import { TreeState } from '../types';

interface ExperienceProps {
  treeState: TreeState;
  onStateChange: (state: TreeState) => void;
  handRotation: { x: number; y: number };
  active: boolean;
  photos: string[];
}

export const Experience: React.FC<ExperienceProps> = ({ treeState, onStateChange, handRotation, active, photos }) => {
  const rotationGroup = useRef<THREE.Group>(null!);

  useFrame(() => {
    if (!rotationGroup.current) return;
    const isZoom = treeState === TreeState.ZOOM;
    
    // 如果是放大模式，忽略手势旋转，强制归零
    const targetRotY = isZoom ? 0 : handRotation.x * 1.5;
    rotationGroup.current.rotation.y = THREE.MathUtils.lerp(
      rotationGroup.current.rotation.y, 
      targetRotY, 
      0.08
    );
  });

  return (
    <>
      <color attach="background" args={['#050103']} />
      
      <Environment preset="city" />
      <ambientLight intensity={0.6} />
      <spotLight 
        position={[10, 20, 10]} 
        angle={0.25} 
        penumbra={1} 
        intensity={5} 
        castShadow 
        color="#FFFACD" 
      />
      <pointLight position={[0, -2, 0]} intensity={4} color="#FFD700" />
      <pointLight position={[0, 4, 2]} intensity={2.5} color="#FF2244" />

      {active && (
        <group ref={rotationGroup}>
          <ChristmasTree 
            treeState={treeState} 
            onStateChange={onStateChange} 
            photos={photos} 
          />
        </group>
      )}

      <Stars radius={120} depth={50} count={4000} factor={4} saturation={0} fade speed={1} />

      <ContactShadows 
        opacity={0.4} 
        scale={25} 
        blur={2.5} 
        far={15} 
        resolution={256} 
        color="#000000" 
      />

      <EffectComposer>
        <Bloom 
          intensity={1.2} 
          luminanceThreshold={0.4} 
          luminanceSmoothing={0.8} 
          mipmapBlur 
        />
        <Vignette eskil={false} offset={0.1} darkness={1.0} />
      </EffectComposer>
    </>
  );
};
