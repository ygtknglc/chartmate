import { OrbitControls, OrthographicCamera, PerspectiveCamera } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { useGraphStore } from '../../store/useGraphStore';

const TARGET_POS = new THREE.Vector3();
const TARGET_LOOK = new THREE.Vector3();
const DIR_VEC = new THREE.Vector3();

const MIN_DIST = 2.5;
const MAX_DIST = 180;
const MIN_ZOOM = 3;
const MAX_ZOOM = 140;

function distToRatio(dist: number): number {
  const clamped = THREE.MathUtils.clamp(dist, MIN_DIST, MAX_DIST);
  // Logarithmic feel so slider is responsive near close-up AND far-out
  const norm = Math.log(clamped / MIN_DIST) / Math.log(MAX_DIST / MIN_DIST);
  return Math.round((1 - norm) * 100);
}

function ratioToDist(ratio: number): number {
  const t = 1 - THREE.MathUtils.clamp(ratio, 0, 100) / 100;
  return MIN_DIST * Math.pow(MAX_DIST / MIN_DIST, t);
}

function orthoZoomToRatio(zoom: number): number {
  const clamped = THREE.MathUtils.clamp(zoom, MIN_ZOOM, MAX_ZOOM);
  const norm = Math.log(clamped / MIN_ZOOM) / Math.log(MAX_ZOOM / MIN_ZOOM);
  return Math.round(norm * 100);
}

function ratioToOrthoZoom(ratio: number): number {
  const t = THREE.MathUtils.clamp(ratio, 0, 100) / 100;
  return MIN_ZOOM * Math.pow(MAX_ZOOM / MIN_ZOOM, t);
}

export function CameraRig() {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const { camera } = useThree();

  const viewMode = useGraphStore((s) => s.viewMode);
  const draggingNodeId = useGraphStore((s) => s.draggingNodeId);
  const cameraTarget = useGraphStore((s) => s.cameraTarget);
  const requestedZoomRatio = useGraphStore((s) => s.requestedZoomRatio);
  const setCameraTarget = useGraphStore((s) => s.setCameraTarget);
  const setZoomRatio = useGraphStore((s) => s.setZoomRatio);
  const requestZoomRatio = useGraphStore((s) => s.requestZoomRatio);

  const isAnimatingRef = useRef(false);
  const lastReportedRatioRef = useRef(-1);

  useEffect(() => {
    if (cameraTarget) {
      TARGET_POS.set(...cameraTarget.position);
      TARGET_LOOK.set(...cameraTarget.lookAt);
      isAnimatingRef.current = true;
    } else {
      isAnimatingRef.current = false;
    }
  }, [cameraTarget]);

  useEffect(() => {
    const controls = controlsRef.current;
    if (requestedZoomRatio === null || !controls) return;

    if (camera instanceof THREE.OrthographicCamera) {
      camera.zoom = ratioToOrthoZoom(requestedZoomRatio);
      camera.updateProjectionMatrix();
      controls.update();
    } else {
      const nextDist = ratioToDist(requestedZoomRatio);
      DIR_VEC.copy(camera.position).sub(controls.target);
      if (DIR_VEC.lengthSq() < 0.0001) {
        DIR_VEC.set(0, 0.34, 0.94);
      }
      DIR_VEC.normalize().multiplyScalar(nextDist);
      camera.position.copy(controls.target).add(DIR_VEC);
      controls.update();
    }
    requestZoomRatio(null);
  }, [requestedZoomRatio, camera, requestZoomRatio]);

  useFrame((_, delta) => {
    const controls = controlsRef.current;
    if (!controls) return;

    if (isAnimatingRef.current && cameraTarget) {
      const alpha = 1 - Math.exp(-6.5 * Math.min(delta, 0.05));
      camera.position.lerp(TARGET_POS, alpha);
      controls.target.lerp(TARGET_LOOK, alpha);

      if (camera instanceof THREE.OrthographicCamera && cameraTarget.zoom !== undefined) {
        camera.zoom = THREE.MathUtils.lerp(camera.zoom, cameraTarget.zoom, alpha);
        camera.updateProjectionMatrix();
      }
      controls.update();

      const posDist = camera.position.distanceTo(TARGET_POS);
      const lookDist = controls.target.distanceTo(TARGET_LOOK);
      const zoomDone =
        !(camera instanceof THREE.OrthographicCamera) ||
        cameraTarget.zoom === undefined ||
        Math.abs(camera.zoom - cameraTarget.zoom) < 0.15;

      if (posDist < 0.06 && lookDist < 0.06 && zoomDone) {
        camera.position.copy(TARGET_POS);
        controls.target.copy(TARGET_LOOK);
        if (camera instanceof THREE.OrthographicCamera && cameraTarget.zoom !== undefined) {
          camera.zoom = cameraTarget.zoom;
          camera.updateProjectionMatrix();
        }
        controls.update();
        isAnimatingRef.current = false;
        setCameraTarget(null);
      }
    }

    const currentRatio =
      camera instanceof THREE.OrthographicCamera
        ? orthoZoomToRatio(camera.zoom)
        : distToRatio(camera.position.distanceTo(controls.target));

    if (Math.abs(currentRatio - lastReportedRatioRef.current) >= 1) {
      lastReportedRatioRef.current = currentRatio;
      setZoomRatio(currentRatio);
    }
  });

  return (
    <>
      {viewMode === '3d' ? (
        <PerspectiveCamera makeDefault position={[0, 14, 34]} fov={46} near={0.1} far={500} />
      ) : (
        <OrthographicCamera makeDefault position={[0, 0, 40]} zoom={24} near={-200} far={500} />
      )}

      <OrbitControls
        ref={controlsRef}
        makeDefault
        enabled={!draggingNodeId}
        enableDamping
        dampingFactor={0.07}
        enableRotate={viewMode === '3d'}
        enablePan
        enableZoom
        minDistance={MIN_DIST}
        maxDistance={MAX_DIST}
        minZoom={MIN_ZOOM}
        maxZoom={MAX_ZOOM}
        maxPolarAngle={viewMode === '3d' ? Math.PI * 0.86 : Math.PI / 2}
        onStart={() => {
          if (isAnimatingRef.current) {
            isAnimatingRef.current = false;
            setCameraTarget(null);
          }
        }}
      />
    </>
  );
}
