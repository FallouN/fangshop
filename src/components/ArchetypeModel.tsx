"use client";
import { Suspense, useEffect, useLayoutEffect, useMemo, useState } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { OrbitControls, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { useReducedMotion, useWebGLSupport } from "@/hooks/useMotion";

const publicUrl = (p: string) => `/${p.replace(/^\/+/, "")}`;

/** Cadre le modèle en pied, centré, comme les images fixes */
function Model({ url, onReady }: { url: string; onReady: () => void }) {
  const { scene } = useGLTF(url);
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const fit = useMemo(() => {
    scene.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(scene);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    return { center, height: size.y };
  }, [scene]);
  useLayoutEffect(() => {
    const half = THREE.MathUtils.degToRad(camera.fov / 2);
    const dist = (fit.height / 2 / Math.tan(half)) * 1.06;
    camera.position.set(0, 0, dist);
    camera.near = dist / 100;
    camera.far = dist * 10;
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
  }, [camera, fit]);
  useEffect(() => {
    onReady();
  }, [scene, onReady]);
  return (
    <group position={[-fit.center.x, -fit.center.y, -fit.center.z]}>
      <primitive object={scene} />
    </group>
  );
}

type Props = {
  modelPath: string;
  coverPath: string;
  name: string;
  className?: string;
};

/**
 * Archétype en 3D, qu'on fait tourner au doigt.
 * L'image fixe reste affichée tant que le modèle (environ 500 Ko) n'est pas prêt.
 */
export function ArchetypeModel({ modelPath, coverPath, name, className }: Props) {
  const webgl = useWebGLSupport();
  const reduced = useReducedMotion();
  const [ready, setReady] = useState(false);
  const url = publicUrl(modelPath);

  useEffect(() => setReady(false), [url]);
  const markReady = useMemo(() => () => setReady(true), []);

  return (
    <div className={`archetype-model${ready ? " is-ready" : ""}${className ? ` ${className}` : ""}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={publicUrl(coverPath)}
        alt={name}
        className="archetype-model__cover"
        decoding="async"
        draggable={false}
      />
      {webgl ? (
        <Canvas
          className="archetype-model__canvas"
          dpr={[1, 1.75]}
          camera={{ position: [0, 0, 2.2], fov: 30, near: 0.01, far: 50 }}
          resize={{ debounce: 0 }}
          gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
          onCreated={({ gl }) => {
            gl.setClearColor(0x000000, 0);
            gl.outputColorSpace = THREE.SRGBColorSpace;
            gl.toneMapping = THREE.ACESFilmicToneMapping;
          }}
          onPointerDown={(e) => e.stopPropagation()}
        >
          <hemisphereLight args={[0xfff4e6, 0x3d322f, 1.6]} />
          <directionalLight position={[2, 4, 3]} intensity={2.2} />
          <directionalLight position={[-3, 2, -2]} intensity={0.8} color="#93c5ce" />
          <Suspense fallback={null}>
            <Model url={url} onReady={markReady} />
          </Suspense>
          <OrbitControls
            enablePan={false}
            enableZoom={false}
            minPolarAngle={Math.PI / 2.4}
            maxPolarAngle={Math.PI / 1.8}
            autoRotate={!reduced}
            autoRotateSpeed={1.2}
            makeDefault
          />
        </Canvas>
      ) : null}
    </div>
  );
}
