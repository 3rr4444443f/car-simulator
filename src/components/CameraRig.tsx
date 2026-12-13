import { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { CameraMode, CarState } from '../types/game';

interface Props {
  car: CarState;
  mode: CameraMode;
}

export function CameraRig({ car, mode }: Props) {
  const { camera } = useThree();
  const smoothPos = useRef(new THREE.Vector3(0, 5, 10));
  const smoothLook = useRef(new THREE.Vector3(0, 1, 0));

  useFrame((_, dt) => {
    const clampedDt = Math.min(dt, 0.05);
    const carPos = new THREE.Vector3(...car.position);
    const forward = new THREE.Vector3(-Math.sin(car.rotation), 0, -Math.cos(car.rotation));
    const right = new THREE.Vector3(Math.cos(car.rotation), 0, -Math.sin(car.rotation));

    const speedRatio = Math.min(1, Math.abs(car.speed) / 65);
    const shakeMag = car.impactIntensity * 0.55 + (car.isBoosting ? 0.06 : speedRatio > 0.85 ? 0.03 : 0);
    const shakeOffset = new THREE.Vector3(
      (Math.random() - 0.5) * shakeMag,
      (Math.random() - 0.5) * shakeMag,
      (Math.random() - 0.5) * shakeMag
    );

    if (camera instanceof THREE.PerspectiveCamera) {
      const nitroFovBonus = car.isBoosting ? 14 : 0;
      const targetFov =
        mode === 'cockpit'
          ? 72 + nitroFovBonus * 0.7
          : 60 + Math.min(26, Math.abs(car.speed) * 0.52) + nitroFovBonus;
      camera.fov += (targetFov - camera.fov) * Math.min(1, clampedDt * 8.5);
      camera.updateProjectionMatrix();
    }

    if (mode === 'cockpit') {
      const driverEye = carPos
        .clone()
        .add(new THREE.Vector3(0, 1.12, 0))
        .add(right.clone().multiplyScalar(-0.4))
        .add(forward.clone().multiplyScalar(-0.15))
        .add(shakeOffset);
      const lookAhead = driverEye.clone().add(forward.clone().multiplyScalar(20));
      camera.position.copy(driverEye);
      camera.lookAt(lookAhead);
      return;
    }

    const pullBack = car.isBoosting ? 8.1 : 7.5;
    const desiredPos = carPos
      .clone()
      .sub(forward.clone().multiplyScalar(pullBack))
      .add(new THREE.Vector3(0, 3.15, 0));
    const driftSwing = car.isDrifting ? right.clone().multiplyScalar(Math.sign(car.steeringAngle || 0) * -0.85) : new THREE.Vector3();
    const desiredLook = carPos.clone().add(driftSwing)
      .clone()
      .add(forward.clone().multiplyScalar(6))
      .add(new THREE.Vector3(0, 1.2, 0));

    smoothPos.current.lerp(desiredPos, 1 - Math.exp(-8 * clampedDt));
    smoothLook.current.lerp(desiredLook, 1 - Math.exp(-12 * clampedDt));

    camera.position.copy(smoothPos.current).add(shakeOffset);
    camera.lookAt(smoothLook.current);
  });

  return null;
}



