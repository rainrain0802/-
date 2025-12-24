
import React, { useMemo, useRef, useState, useEffect, Suspense } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { TreeState } from '../types';
import { Sparkles, useTexture } from '@react-three/drei';

const LEAF_COUNT = 6000; 
const BAUBLE_COUNT = 100; 
const CARD_COUNT = 15;   
const RIBBON_COUNT = 1200;
const SNOW_COUNT = 800;

const tempObject = new THREE.Object3D();
const tempMatrix = new THREE.Matrix4();
const tempVector = new THREE.Vector3();
const tempQuaternion = new THREE.Quaternion();
const tempScale = new THREE.Vector3();

const createStarShape = (outerRadius: number, innerRadius: number) => {
  const shape = new THREE.Shape();
  const points = 5;
  for (let i = 0; i < points * 2; i++) {
    const radius = i % 2 === 0 ? outerRadius : innerRadius;
    const angle = (i * Math.PI) / points - Math.PI / 2;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
};

const PhotoCard = ({ data, isZoomed, isExplode, riseProgress, texture, onClick }: any) => {
    const ref = useRef<THREE.Group>(null!);
    const { viewport, camera } = useThree();
    
    // 动态计算照片比例，确保不拉伸
    const { cardW, cardH } = useMemo(() => {
        if (!texture?.image) return { cardW: 1, cardH: 1.4 };
        const aspect = texture.image.width / texture.image.height;
        // 固定长边为 1.4
        if (aspect > 1) {
            return { cardW: 1.4, cardH: 1.4 / aspect };
        } else {
            return { cardW: 1.4 * aspect, cardH: 1.4 };
        }
    }, [texture]);

    useFrame((state) => {
        if (!ref.current) return;
        const t = state.clock.getElapsedTime();
        
        let targetPos = new THREE.Vector3();
        let targetQuat = new THREE.Quaternion();
        let targetScaleValue: number;

        if (isZoomed) {
            // 1. 位置居中：相机在 [0, 5, 20] 看向原点
            // Z=12 是理想的观察平面
            targetPos.set(0, 2.75, 12); 
            
            // 2. 绝对正面对齐：直接拷贝相机的四元数
            // 这样照片平面将永远与屏幕平面平行，彻底解决倾斜问题
            targetQuat.copy(camera.quaternion);
            
            // 3. 占据视口大约 55% 的高度
            const margin = 0.55; 
            const currentVp = viewport.getCurrentViewport(camera, targetPos);
            const fitScaleW = (currentVp.width * margin) / cardW;
            const fitScaleH = (currentVp.height * margin) / cardH;
            targetScaleValue = Math.min(fitScaleW, fitScaleH);
        } else {
            targetPos.copy(!isExplode ? data.tree : data.explode);
            const rot = !isExplode ? data.rotation : new THREE.Euler(t * 0.1 + data.id, t * 0.15 + data.id, 0);
            targetQuat.setFromEuler(rot);
            targetScaleValue = data.scale;
        }

        const currentBaseY = isZoomed ? 0 : THREE.MathUtils.lerp(-10, 0, riseProgress);
        targetPos.y += currentBaseY;
        
        const lerpSpeed = isZoomed ? 0.08 : 0.12;

        ref.current.position.lerp(targetPos, lerpSpeed);
        ref.current.quaternion.slerp(targetQuat, lerpSpeed);
        
        const finalScale = isZoomed ? targetScaleValue : targetScaleValue * riseProgress;
        ref.current.scale.lerp(new THREE.Vector3(finalScale, finalScale, finalScale), lerpSpeed);
    });

    return (
        <group 
          ref={ref} 
          onPointerDown={(e) => {
            e.stopPropagation();
            onClick();
          }}
        >
            {/* 照片本体 */}
            <mesh position={[0, 0, 0.01]}>
                <planeGeometry args={[cardW, cardH]} />
                <meshStandardMaterial map={texture} side={THREE.DoubleSide} transparent opacity={1} metalness={0} roughness={1} />
            </mesh>
            
            {/* 白色拍立得风格边框 */}
            <mesh position={[0, -0.05, 0]}>
                <planeGeometry args={[cardW + 0.12, cardH + 0.25]} />
                <meshStandardMaterial color="#ffffff" side={THREE.DoubleSide} />
            </mesh>

            {/* 选中时的金色背光效果 */}
            {isZoomed && (
                <mesh position={[0, -0.05, -0.01]}>
                    <planeGeometry args={[cardW + 0.2, cardH + 0.35]} />
                    <meshBasicMaterial color="#FFD700" transparent opacity={0.15} />
                </mesh>
            )}
        </group>
    );
};

// 辅助组件：管理照片图层
const PhotosLayer = ({ photos, treeState, onStateChange, riseProgress, zoomedCardId, setZoomedCardId }: any) => {
  const textures = useTexture(photos);

  const cardsData = useMemo(() => {
    const cards: any[] = [];
    const count = Math.max(CARD_COUNT, photos.length);
    for (let i = 0; i < count; i++) {
      const h = Math.random() * 8;
      const r = ((8.5 - h) * 0.45) * 0.95;
      const theta = Math.random() * Math.PI * 2;
      const tex = Array.isArray(textures) ? textures[i % textures.length] : textures;

      cards.push({
        id: i,
        tree: new THREE.Vector3(r * Math.cos(theta), h - 4, r * Math.sin(theta)),
        explode: new THREE.Vector3((Math.random() - 0.5) * 50, (Math.random() - 0.5) * 50, (Math.random() - 0.5) * 50),
        rotation: new THREE.Euler(0, -theta, 0),
        scale: 0.55,
        texture: tex
      });
    }
    return cards;
  }, [textures, photos.length]);

  const handleCardClick = (id: number) => {
    if (treeState === TreeState.ZOOM && zoomedCardId === id) {
      onStateChange(TreeState.TREE);
    } else {
      setZoomedCardId(id);
      onStateChange(TreeState.ZOOM);
    }
  };

  return (
    <group>
      {cardsData.map((card, idx) => (
        <PhotoCard 
          key={idx} 
          data={card} 
          texture={card.texture}
          isZoomed={zoomedCardId === idx}
          isExplode={treeState !== TreeState.TREE}
          riseProgress={riseProgress}
          onClick={() => handleCardClick(idx)}
        />
      ))}
    </group>
  );
};

export const ChristmasTree: React.FC<{ treeState: TreeState, onStateChange: (state: TreeState) => void, photos: string[] }> = ({ treeState, onStateChange, photos }) => {
  const leavesRef = useRef<THREE.InstancedMesh>(null!);
  const baublesRef = useRef<THREE.InstancedMesh>(null!);
  const ribbonRef = useRef<THREE.InstancedMesh>(null!);
  const snowRef = useRef<THREE.Points>(null!);
  const starRef = useRef<THREE.Group>(null!);
  const [zoomedCardId, setZoomedCardId] = useState<number | null>(null);
  const riseProgress = useRef(0);

  const starGeometry = useMemo(() => {
    const shape = createStarShape(1, 0.42);
    return new THREE.ExtrudeGeometry(shape, { 
      depth: 0.3, 
      bevelEnabled: true, 
      bevelThickness: 0.12, 
      bevelSize: 0.12 
    });
  }, []);

  const treeData = useMemo(() => {
    const leaves: any[] = [];
    const baubles: any[] = [];
    const ribbon: any[] = [];

    for (let i = 0; i < LEAF_COUNT; i++) {
      const h = Math.random() * 9;
      const r = Math.pow(Math.random(), 0.75) * ((9 - h) * 0.45);
      const theta = Math.random() * Math.PI * 2;
      leaves.push({
        tree: new THREE.Vector3(r * Math.cos(theta), h - 4, r * Math.sin(theta)),
        explode: new THREE.Vector3((Math.random() - 0.5) * 40, (Math.random() - 0.5) * 40, (Math.random() - 0.5) * 40),
        scale: 0.12 + Math.random() * 0.12
      });
    }

    const totalTurns = 16;
    const maxHeight = 9.5;
    for (let i = 0; i < RIBBON_COUNT; i++) {
      const progress = i / RIBBON_COUNT;
      const h = progress * maxHeight;
      const theta = progress * Math.PI * totalTurns;
      const r = (maxHeight - h) * 0.45 + 0.15;
      ribbon.push({
        tree: new THREE.Vector3(r * Math.cos(theta), h - 4.2, r * Math.sin(theta)),
        explode: new THREE.Vector3((Math.random() - 0.5) * 35, (Math.random() - 0.5) * 35, (Math.random() - 0.5) * 35),
        scale: 0.05
      });
    }

    for (let i = 0; i < BAUBLE_COUNT; i++) {
      const progress = i / BAUBLE_COUNT;
      const h = progress * maxHeight;
      const theta = progress * Math.PI * totalTurns;
      const r = (maxHeight - h) * 0.45 + 0.15;
      
      baubles.push({
        tree: new THREE.Vector3(r * Math.cos(theta), h - 4.2, r * Math.sin(theta)),
        explode: new THREE.Vector3((Math.random() - 0.5) * 45, (Math.random() - 0.5) * 45, (Math.random() - 0.5) * 45),
        scale: 0.22 + Math.random() * 0.12,
        type: Math.random() > 0.5 ? 'red' : 'gold'
      });
    }

    const snowPositions = new Float32Array(SNOW_COUNT * 3);
    for (let i = 0; i < SNOW_COUNT; i++) {
      snowPositions[i * 3] = (Math.random() - 0.5) * 70;
      snowPositions[i * 3 + 1] = (Math.random() - 0.5) * 70;
      snowPositions[i * 3 + 2] = (Math.random() - 0.5) * 70;
    }

    return { leaves, baubles, ribbon, snowPositions };
  }, []);

  useEffect(() => {
    if (treeState !== TreeState.ZOOM) {
      setZoomedCardId(null);
    } else if (zoomedCardId === null && photos.length > 0) {
      setZoomedCardId(0);
    }
  }, [treeState, photos.length]);

  useFrame((state, delta) => {
    const isTree = treeState === TreeState.TREE;
    const isZoom = treeState === TreeState.ZOOM;
    
    riseProgress.current = THREE.MathUtils.lerp(riseProgress.current, 1.0, 0.05);

    const updateMesh = (mesh: THREE.InstancedMesh, dataset: any[]) => {
      if (!mesh) return;
      for (let i = 0; i < dataset.length; i++) {
        const d = dataset[i];
        let targetPos = isTree ? d.tree : d.explode;
        
        if (isZoom) {
            targetPos = targetPos.clone().add(new THREE.Vector3(0, 0, -25));
        }

        const currentBaseY = THREE.MathUtils.lerp(-10, 0, riseProgress.current);
        mesh.getMatrixAt(i, tempMatrix);
        tempMatrix.decompose(tempVector, tempQuaternion, tempScale);
        
        tempVector.lerp(targetPos.clone().add(new THREE.Vector3(0, currentBaseY, 0)), 0.1);
        tempObject.position.copy(tempVector);
        
        const zoomScaleFactor = isZoom ? 0.05 : 1.0;
        tempObject.scale.setScalar(THREE.MathUtils.lerp(tempScale.x, d.scale * riseProgress.current * zoomScaleFactor, 0.12));
        
        tempObject.updateMatrix();
        mesh.setMatrixAt(i, tempObject.matrix);

        if (mesh === baublesRef.current) {
           mesh.setColorAt(i, new THREE.Color(d.type === 'red' ? '#FF1133' : '#FFDD22'));
        }
      }
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    };

    updateMesh(leavesRef.current, treeData.leaves);
    updateMesh(baublesRef.current, treeData.baubles);
    updateMesh(ribbonRef.current, treeData.ribbon);

    if (snowRef.current) {
        snowRef.current.position.y -= delta * 1.5;
        if (snowRef.current.position.y < -30) snowRef.current.position.y = 30;
    }

    if (starRef.current) {
      const starTargetY = isTree ? 5.6 : 28;
      const currentBaseY = THREE.MathUtils.lerp(-10, 0, riseProgress.current);
      const zoomStarPos = isZoom ? new THREE.Vector3(0, starTargetY + currentBaseY, -25) : new THREE.Vector3(0, starTargetY + currentBaseY, 0);
      starRef.current.position.lerp(zoomStarPos, 0.08);
      starRef.current.scale.setScalar(THREE.MathUtils.lerp(starRef.current.scale.x, isTree ? 1.0 : (isZoom ? 0.1 : 0.2), 0.15));
      starRef.current.rotation.y += delta * 1.5;
    }
  });

  return (
    <group>
      <group ref={starRef} position={[0, 5.6, 0]}>
          <mesh geometry={starGeometry}>
            <meshStandardMaterial 
              color="#FFD700" 
              emissive="#FFD700" 
              emissiveIntensity={15} 
              metalness={1} 
              roughness={0.1} 
            />
          </mesh>
          <Sparkles count={50} scale={2.5} size={10} color="#FFD700" />
      </group>

      <instancedMesh ref={leavesRef} args={[undefined, undefined, LEAF_COUNT]}>
        <octahedronGeometry args={[0.5, 0]} />
        <meshStandardMaterial color="#002200" emissive="#00FF88" emissiveIntensity={0.8} />
      </instancedMesh>

      <instancedMesh ref={baublesRef} args={[undefined, undefined, BAUBLE_COUNT]}>
        <sphereGeometry args={[1, 16, 16]} />
        <meshStandardMaterial metalness={1} roughness={0.1} envMapIntensity={3} />
      </instancedMesh>

      {photos.length > 0 && (
        <Suspense fallback={null}>
          <PhotosLayer 
            photos={photos}
            treeState={treeState}
            onStateChange={onStateChange}
            riseProgress={riseProgress.current}
            zoomedCardId={zoomedCardId}
            setZoomedCardId={setZoomedCardId}
          />
        </Suspense>
      )}

      <instancedMesh ref={ribbonRef} args={[undefined, undefined, RIBBON_COUNT]}>
        <sphereGeometry args={[0.5, 3, 3]} />
        <meshStandardMaterial color="#FFD700" emissive="#FFAA00" emissiveIntensity={12} />
      </instancedMesh>

      <points ref={snowRef}>
        <bufferGeometry>
            <bufferAttribute 
                attach="attributes-position" 
                count={treeData.snowPositions.length / 3} 
                array={treeData.snowPositions} 
                itemSize={3} 
            />
        </bufferGeometry>
        <pointsMaterial size={0.18} color="#FFFFFF" transparent opacity={0.8} sizeAttenuation />
      </points>
    </group>
  );
};
