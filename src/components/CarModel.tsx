import { useRef, useState, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { CarState } from '../types/game';
import { CAR_CATALOG } from '../systems/vehiclePhysics';

interface Props {
  car: CarState;
}

export function CarModel({ car }: Props) {
  const groupRef = useRef<THREE.Group>(null);
  const [blinkOn, setBlinkOn] = useState(false);

  const spec = CAR_CATALOG.find((c) => c.id === car.selectedCarId) ?? CAR_CATALOG[0];
  const isHyper = spec.bodyStyle === 'hyper';
  const isMuscle = spec.bodyStyle === 'muscle';
  const hasSpoiler =
    car.visualMods?.spoiler || spec.bodyStyle === 'coupe' || spec.bodyStyle === 'hyper';
  const hasWidebody = Boolean(car.visualMods?.widebody);
  const rimColor = car.visualMods?.rimColor || '#cbd5e1';

  useEffect(() => {
    const id = setInterval(() => setBlinkOn((b) => !b), 400);
    return () => clearInterval(id);
  }, []);

  useFrame(() => {
    if (!groupRef.current) return;
    groupRef.current.position.set(...car.position);
    groupRef.current.rotation.y = car.rotation;
  });

  const leftSignalActive = car.leftBlinker && blinkOn;
  const rightSignalActive = car.rightBlinker && blinkOn;

  return (
    <group ref={groupRef}>
      {/* Underglow Neon Strip */}
      {car.neonColor !== 'none' && (
        <mesh position={[0, 0.12, 0]}>
          <boxGeometry args={[hasWidebody ? 2.05 : 1.75, 0.06, 3.8]} />
          <meshStandardMaterial
            color={car.neonColor}
            emissive={car.neonColor}
            emissiveIntensity={3.5}
          />
        </mesh>
      )}

      <group rotation={[car.pitch, 0, car.roll]} position={[0, isHyper ? 0.48 : 0.55, 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry
            args={[
              (isHyper ? 2.05 : 1.9) + (hasWidebody ? 0.22 : 0),
              isHyper ? 0.45 : 0.55,
              isMuscle ? 4.55 : 4.3,
            ]}
          />
          <meshPhysicalMaterial color={car.paintColor} metalness={0.68} roughness={0.2} clearcoat={0.9} clearcoatRoughness={0.12} />
        </mesh>

        {/* Widebody Fender Flares */}
        {hasWidebody &&
          [
            [-1.06, -0.05, -1.35],
            [1.06, -0.05, -1.35],
            [-1.08, -0.05, 1.35],
            [1.08, -0.05, 1.35],
          ].map(([fx, fy, fz], idx) => (
            <mesh key={idx} position={[fx, fy, fz]} castShadow>
              <boxGeometry args={[0.24, 0.34, 0.92]} />
              <meshStandardMaterial color={car.paintColor} metalness={0.7} roughness={0.2} />
            </mesh>
          ))}

        <mesh position={[0, isHyper ? 0.38 : 0.48, -0.22]} castShadow>
          <boxGeometry args={[1.58, isHyper ? 0.38 : 0.48, 2.05]} />
          <meshStandardMaterial color="#111827" metalness={0.85} roughness={0.12} />
        </mesh>

        {isMuscle && (
          <mesh position={[0, 0.34, -1.1]}>
            <boxGeometry args={[0.55, 0.22, 0.85]} />
            <meshStandardMaterial color="#d4d4d8" metalness={0.9} roughness={0.15} />
          </mesh>
        )}

        {hasSpoiler && (
          <group position={[0, 0.45, 1.9]}>
            <mesh position={[0, 0.2, 0]}>
              <boxGeometry args={[1.95, 0.07, 0.34]} />
              <meshStandardMaterial color="#18181b" metalness={0.75} roughness={0.2} />
            </mesh>
            <mesh position={[-0.62, 0.06, 0]}>
              <boxGeometry args={[0.08, 0.27, 0.2]} />
              <meshStandardMaterial color="#18181b" />
            </mesh>
            <mesh position={[0.62, 0.06, 0]}>
              <boxGeometry args={[0.08, 0.27, 0.2]} />
              <meshStandardMaterial color="#18181b" />
            </mesh>
          </group>
        )}

        {/* Dual-Core Nitro Exhaust Flames */}
        {car.isBoosting && (
          <>
            {[-0.52, 0.52].map((ex, i) => (
              <group key={i} position={[ex, -0.08, 2.48]}>
                <mesh rotation={[Math.PI / 2, 0, 0]}>
                  <coneGeometry args={[0.17, 1.05, 12]} />
                  <meshStandardMaterial color="#f59e0b" emissive="#ea580c" emissiveIntensity={4.5} />
                </mesh>
                <mesh position={[0, 0, -0.12]} rotation={[Math.PI / 2, 0, 0]}>
                  <coneGeometry args={[0.1, 0.75, 12]} />
                  <meshStandardMaterial color="#38bdf8" emissive="#0284c7" emissiveIntensity={7} />
                </mesh>
              </group>
            ))}
          </>
        )}

        <mesh position={[-0.4, 0.34, 0.55]} rotation={[0.4, 0, car.steeringAngle * 1.8]}>
          <torusGeometry args={[0.17, 0.03, 8, 20]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>

        <mesh position={[-0.65, 0.02, -2.16]}>
          <boxGeometry args={[0.35, 0.16, 0.05]} />
          <meshStandardMaterial color="#ffffff" emissive="#fef08a" emissiveIntensity={car.headlights ? 4 : 0} />
        </mesh>
        <mesh position={[0.65, 0.02, -2.16]}>
          <boxGeometry args={[0.35, 0.16, 0.05]} />
          <meshStandardMaterial color="#ffffff" emissive="#fef08a" emissiveIntensity={car.headlights ? 4 : 0} />
        </mesh>

        {car.headlights && (
          <spotLight
            position={[0, 0.3, -2.1]}
            angle={0.55}
            penumbra={0.5}
            intensity={45}
            distance={45}
            color="#fef9c3"
          />
        )}

        <mesh position={[-0.88, 0.02, -2.15]}>
          <boxGeometry args={[0.14, 0.14, 0.06]} />
          <meshStandardMaterial color="#f59e0b" emissive="#f59e0b" emissiveIntensity={leftSignalActive ? 5 : 0} />
        </mesh>
        <mesh position={[0.88, 0.02, -2.15]}>
          <boxGeometry args={[0.14, 0.14, 0.06]} />
          <meshStandardMaterial color="#f59e0b" emissive="#f59e0b" emissiveIntensity={rightSignalActive ? 5 : 0} />
        </mesh>

        <mesh position={[-0.65, 0.05, 2.16]}>
          <boxGeometry args={[0.4, 0.15, 0.05]} />
          <meshStandardMaterial color="#dc2626" emissive="#ef4444" emissiveIntensity={car.speed < -0.1 ? 4.5 : 1.2} />
        </mesh>
        <mesh position={[0.65, 0.05, 2.16]}>
          <boxGeometry args={[0.4, 0.15, 0.05]} />
          <meshStandardMaterial color="#dc2626" emissive="#ef4444" emissiveIntensity={car.speed < -0.1 ? 4.5 : 1.2} />
        </mesh>
      </group>

      {/* Steerable & Spinning Wheels with Custom Rim Finish */}
      {[
        [-0.95, 0.38, -1.35, true],
        [0.95, 0.38, -1.35, true],
        [-0.95, 0.38, 1.35, false],
        [0.95, 0.38, 1.35, false],
      ].map(([wx, wy, wz, isFront], idx) => (
        <group
          key={idx}
          position={[wx as number, wy as number, wz as number]}
          rotation={[0, isFront ? car.steeringAngle : 0, 0]}
        >
          <group rotation={[car.wheelSpin, 0, Math.PI / 2]}>
            <mesh castShadow>
              <cylinderGeometry args={[0.38, 0.38, 0.28, 18]} />
              <meshStandardMaterial color="#18181b" roughness={0.8} />
            </mesh>
            <mesh position={[0, 0, 0]}>
              <boxGeometry args={[0.3, 0.56, 0.08]} />
              <meshStandardMaterial color={rimColor} metalness={0.85} roughness={0.18} />
            </mesh>
          </group>
        </group>
      ))}
    </group>
  );
}

