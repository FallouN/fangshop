"use client";
import { Component, Suspense, useEffect, useLayoutEffect, useMemo, useState } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { OrbitControls, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { photo } from "@/lib/format";
import { useReducedMotion, useWebGLSupport } from "@/hooks/useMotion";
import styles from "./ArchetypeModel.module.css";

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

/** Si un modèle ne se charge pas, l'image en pied reste, et la page aussi. */
class Repli extends Component<{ children: React.ReactNode }, { rate: boolean }> {
  state = { rate: false };
  static getDerivedStateFromError() { return { rate: true }; }
  render() { return this.state.rate ? null : this.props.children; }
}

type Props = {
  modelPath: string | null;
  coverPath: string;
  name: string;
};

/**
 * Archétype en 3D, qu'on fait tourner au doigt.
 * L'image fixe reste affichée tant que le modèle (environ 1,5 Mo) n'est pas prêt.
 */
export function ArchetypeModel({ modelPath, coverPath, name }: Props) {
  const webgl = useWebGLSupport();
  const reduced = useReducedMotion();
  const [ready, setReady] = useState(false);
  const url = modelPath ? photo(modelPath) : null;

  useEffect(() => setReady(false), [url]);
  const markReady = useMemo(() => () => setReady(true), []);

  return (
    <div className={styles.modele} data-pret={ready || undefined}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={photo(coverPath)}
        alt={name}
        className={styles.image}
        decoding="async"
        draggable={false}
      />
      {webgl && url ? (
        <Repli key={url}><Canvas
          className={styles.toile}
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
        </Canvas></Repli>
      ) : null}
    </div>
  );
}
