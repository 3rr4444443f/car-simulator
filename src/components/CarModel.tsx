import { useRef, useState, useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { CarState } from '../types/game';
import { CAR_CATALOG } from '../systems/vehiclePhysics';

interface Props {
  car: CarState;
}

function createChassisGeometry(style: 'sedan' | 'muscle' | 'coupe' | 'hyper', widebody: boolean) {
  const shape = new THREE.Shape();
  const isHyper = style === 'hyper';
  const isMuscle = style === 'muscle';
  const noseZ = isMuscle ? -2.35 : -2.28;
  const tailZ = isMuscle ? 2.32 : 2.24;
  const noseH = isHyper ? 0.16 : 0.24;
  const hoodH = isHyper ? 0.34 : isMuscle ? 0.48 : 0.4;
  const roofH = isHyper ? 0.68 : isMuscle ? 0.84 : 0.78;
  const tailH = isHyper ? 0.46 : 0.56;

  // Side silhouette in (Z, Y) plane -> extruded along X then centered
  shape.moveTo(noseZ, 0.04);
  shape.lineTo(noseZ - 0.08, noseH);
  shape.lineTo(-1.35, hoodH);
  shape.lineTo(-0.52, roofH);
  shape.lineTo(0.68, roofH * 0.96);
  shape.lineTo(tailZ, tailH);
  shape.lineTo(tailZ + 0.06, 0.18);
  shape.lineTo(tailZ - 0.18, 0.02);
  shape.lineTo(noseZ + 0.14, 0.02);
  shape.closePath();

  const width = (isHyper ? 1.88 : 1.78) + (widebody ? 0.24 : 0);
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: width,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.07,
    bevelSegments: 3,
    curveSegments: 8,
  });

  // Rotate so X = width, Y = up, Z = forward(-Z)/rear(+Z)
  geom.rotateY(Math.PI / 2);
  geom.center();
  geom.computeVertexNormals();
  return geom;
}

function createCanopyGeometry(style: 'sedan' | 'muscle' | 'coupe' | 'hyper') {
  const shape = new THREE.Shape();
  const isHyper = style === 'hyper';
  const topY = isHyper ? 0.28 : 0.34;
  shape.moveTo(-1.18, 0.0);
  shape.lineTo(-0.46, topY);
  shape.lineTo(0.62, topY * 0.94);
  shape.lineTo(1.52, 0.04);
  shape.closePath();

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: isHyper ? 1.38 : 1.44,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.05,
    bevelSegments: 2,
  });
  geom.rotateY(Math.PI / 2);
  geom.center();
  geom.computeVertexNormals();
  return geom;
}

export function CarModel({ car }: Props) {
  const groupRef = useRef<THREE.Group>(null);
  const wingRef = useRef<THREE.Group>(null);
  const prevSpeedRef = useRef(0);
  const [blinkOn, setBlinkOn] = useState(false);

  const spec = CAR_CATALOG.find((c) => c.id === car.selectedCarId) ?? CAR_CATALOG[0];
  const isHyper = spec.bodyStyle === 'hyper';
  const isMuscle = spec.bodyStyle === 'muscle';
  const isPhantom = spec.id === 'phantom';
  const isEnforcer = spec.id === 'interceptor';
  const hasSpoiler =
    car.visualMods?.spoiler || spec.bodyStyle === 'coupe' || spec.bodyStyle === 'hyper' || isPhantom;
  const hasWidebody = Boolean(car.visualMods?.widebody) || isHyper || spec.id === 'drift';
  const rimColor = car.visualMods?.rimColor || '#38bdf8';

  const chassisGeom = useMemo(
    () => createChassisGeometry(spec.bodyStyle, hasWidebody),
    [spec.bodyStyle, hasWidebody]
  );
  const canopyGeom = useMemo(() => createCanopyGeometry(spec.bodyStyle), [spec.bodyStyle]);

  useEffect(() => {
    return () => {
      chassisGeom.dispose();
      canopyGeom.dispose();
    };
  }, [chassisGeom, canopyGeom]);

  useEffect(() => {
    const id = setInterval(() => setBlinkOn((b) => !b), 380);
    return () => clearInterval(id);
  }, []);

  useFrame((_, dt) => {
    if (!groupRef.current) return;
    groupRef.current.position.set(...car.position);
    groupRef.current.rotation.y = car.rotation;

    // Active hydraulic rear wing angle: air-brake tilt on deceleration, flat aero on nitro
    if (wingRef.current) {
      const accel = (car.speed - prevSpeedRef.current) / Math.max(dt, 0.008);
      prevSpeedRef.current = car.speed;
      const targetAngle = car.isBoosting
        ? -0.08
        : accel < -8 && car.speed > 6
        ? 0.44
        : 0.12;
      wingRef.current.rotation.x = THREE.MathUtils.lerp(
        wingRef.current.rotation.x,
        targetAngle,
        Math.min(1, dt * 10)
      );
    }
  });

  const leftSignalActive = car.leftBlinker && blinkOn;
  const rightSignalActive = car.rightBlinker && blinkOn;
  const accentGlow = car.neonColor !== 'none' ? car.neonColor : isPhantom ? '#a855f7' : '#06b6d4';
  const halfTrack = hasWidebody ? 1.04 : 0.94;

  return (
    <group ref={groupRef}>
      {/* Hover-Skirt Cyber Underglow */}
      {car.neonColor !== 'none' && (
        <group position={[0, 0.1, 0]}>
          <mesh>
            <boxGeometry args={[hasWidebody ? 2.12 : 1.86, 0.04, 4.1]} />
            <meshStandardMaterial
              color={car.neonColor}
              emissive={car.neonColor}
              emissiveIntensity={3.2}
              transparent
              opacity={0.88}
            />
          </mesh>
        </group>
      )}

      {/* Sprung Body Pitch & Roll */}
      <group rotation={[car.pitch, 0, car.roll]} position={[0, isHyper ? 0.5 : 0.56, 0]}>
        {/* Sculpted Main Cyber Chassis */}
        <mesh geometry={chassisGeom} castShadow receiveShadow>
          <meshPhysicalMaterial
            color={car.paintColor}
            metalness={0.78}
            roughness={0.16}
            clearcoat={1.0}
            clearcoatRoughness={0.08}
          />
        </mesh>

        {/* Tinted Cyber-Glass Canopy */}
        <mesh geometry={canopyGeom} position={[0, isHyper ? 0.24 : 0.3, 0.04]} castShadow>
          <meshPhysicalMaterial
            color="#060b16"
            metalness={0.92}
            roughness={0.08}
            clearcoat={1.0}
            emissive="#0f172a"
            emissiveIntensity={0.35}
          />
        </mesh>

        {/* Carbon-Fiber Front Splitter & Side Aero Skirts */}
        <mesh position={[0, -0.24, -2.18]}>
          <boxGeometry args={[hasWidebody ? 2.16 : 1.94, 0.06, 0.48]} />
          <meshStandardMaterial color="#090d16" metalness={0.85} roughness={0.22} />
        </mesh>
        {[-1, 1].map((side) => (
          <mesh key={side} position={[side * (hasWidebody ? 1.06 : 0.95), -0.22, 0.02]}>
            <boxGeometry args={[0.14, 0.07, 3.45]} />
            <meshStandardMaterial color="#090d16" metalness={0.85} roughness={0.25} />
          </mesh>
        ))}

        {/* Glowing Cyber Side-Blade Accent Strips */}
        {[-1, 1].map((side) => (
          <mesh key={side} position={[side * (hasWidebody ? 1.11 : 0.99), -0.1, 0.1]}>
            <boxGeometry args={[0.03, 0.045, 2.75]} />
            <meshStandardMaterial
              color={accentGlow}
              emissive={accentGlow}
              emissiveIntensity={2.8}
            />
          </mesh>
        ))}

        {/* Widebody Aero Fender Flares */}
        {hasWidebody &&
          [
            [-1.04, -0.08, -1.35],
            [1.04, -0.08, -1.35],
            [-1.06, -0.08, 1.35],
            [1.06, -0.08, 1.35],
          ].map(([fx, fy, fz], idx) => (
            <mesh key={idx} position={[fx, fy, fz]} castShadow>
              <boxGeometry args={[0.2, 0.3, 0.94]} />
              <meshPhysicalMaterial
                color={car.paintColor}
                metalness={0.8}
                roughness={0.18}
                clearcoat={0.9}
              />
            </meshPhysicalMaterial>
          ))}

        {/* Muscle Supercharger Plasma Intake */}
        {isMuscle && (
          <group position={[0, 0.25, -1.12]}>
            <mesh>
              <boxGeometry args={[0.56, 0.2, 0.88]} />
              <meshStandardMaterial color="#1e293b" metalness={0.92} roughness={0.15} />
            </mesh>
            <mesh position={[0, 0.02, -0.45]}>
              <boxGeometry args={[0.46, 0.12, 0.04]} />
              <meshStandardMaterial color="#38bdf8" emissive="#0ea5e9" emissiveIntensity={3.5} />
            </mesh>
          </group>
        )}

        {/* Enforcer / Rally Roof Cyber Lightbar */}
        {(isEnforcer || spec.id === 'rally') && (
          <group position={[0, 0.48, 0.05]}>
            <mesh>
              <boxGeometry args={[1.15, 0.07, 0.2]} />
              <meshStandardMaterial color="#0f172a" metalness={0.8} roughness={0.2} />
            </mesh>
            <mesh position={[-0.32, 0.02, 0]}>
              <boxGeometry args={[0.44, 0.06, 0.18]} />
              <meshStandardMaterial
                color={isEnforcer ? '#ef4444' : '#f59e0b'}
                emissive={isEnforcer ? '#ef4444' : '#f59e0b'}
                emissiveIntensity={3.8}
              />
            </mesh>
            <mesh position={[0.32, 0.02, 0]}>
              <boxGeometry args={[0.44, 0.06, 0.18]} />
              <meshStandardMaterial
                color={isEnforcer ? '#3b82f6' : '#fef08a'}
                emissive={isEnforcer ? '#3b82f6' : '#fef08a'}
                emissiveIntensity={3.8}
              />
            </mesh>
          </group>
        )}

        {/* Phantom-Z Dorsal Fin Stabilizer */}
        {isPhantom && (
          <mesh position={[0, 0.42, 1.15]}>
            <boxGeometry args={[0.05, 0.34, 1.45]} />
            <meshStandardMaterial color="#090d16" metalness={0.9} roughness={0.15} />
          </mesh>
        )}

        {/* Active Hydraulic Rear Aero Wing */}
        {hasSpoiler && (
          <group position={[0, 0.34, 1.98]}>
            <mesh position={[-0.64, 0.08, 0]}>
              <boxGeometry args={[0.06, 0.3, 0.24]} />
              <meshStandardMaterial color="#090d16" metalness={0.85} />
            </mesh>
            <mesh position={[0.64, 0.08, 0]}>
              <boxGeometry args={[0.06, 0.3, 0.24]} />
              <meshStandardMaterial color="#090d16" metalness={0.85} />
            </mesh>
            <group ref={wingRef} position={[0, 0.24, 0]}>
              <mesh>
                <boxGeometry args={[hasWidebody ? 2.12 : 1.94, 0.06, 0.36]} />
                <meshStandardMaterial color="#090d16" metalness={0.88} roughness={0.18} />
              </mesh>
              {/* Wing-tip LED endplates */}
              {[-1, 1].map((side) => (
                <mesh key={side} position={[side * (hasWidebody ? 1.07 : 0.98), 0.02, 0]}>
                  <boxGeometry args={[0.04, 0.2, 0.42]} />
                  <meshStandardMaterial
                    color={accentGlow}
                    emissive={accentGlow}
                    emissiveIntensity={2.6}
                  />
                </mesh>
              ))}
            </group>
          </group>
        )}

        {/* Rear Cyber Diffuser & Quad Plasma Exhaust Thrusters */}
        <mesh position={[0, -0.22, 2.2]}>
          <boxGeometry args={[1.65, 0.14, 0.28]} />
          <meshStandardMaterial color="#090d16" metalness={0.9} roughness={0.2} />
        </mesh>
        {[-0.54, -0.24, 0.24, 0.54].map((ex, i) => (
          <mesh key={i} position={[ex, -0.18, 2.33]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.075, 0.09, 0.14, 12]} />
            <meshStandardMaterial
              color="#38bdf8"
              emissive={car.isBoosting ? '#38bdf8' : '#0284c7'}
              emissiveIntensity={car.isBoosting ? 5 : 1.4}
            />
          </mesh>
        ))}

        {/* Dual-Core Nitro Afterburner Plumes */}
        {car.isBoosting && (
          <>
            {[-0.4, 0.4].map((ex, i) => (
              <group key={i} position={[ex, -0.18, 2.86]}>
                <mesh rotation={[Math.PI / 2, 0, 0]}>
                  <coneGeometry args={[0.2, 1.25, 14]} />
                  <meshStandardMaterial color="#38bdf8" emissive="#0ea5e9" emissiveIntensity={5.5} />
                </mesh>
                <mesh position={[0, 0, -0.16]} rotation={[Math.PI / 2, 0, 0]}>
                  <coneGeometry args={[0.11, 0.9, 14]} />
                  <meshStandardMaterial color="#e0f2fe" emissive="#ffffff" emissiveIntensity={8} />
                </mesh>
              </group>
            ))}
          </>
        )}

        {/* Cockpit Holographic Steering Yoke */}
        <mesh position={[-0.38, 0.22, 0.48]} rotation={[0.4, 0, car.steeringAngle * 1.8]}>
          <torusGeometry args={[0.16, 0.028, 8, 20]} />
          <meshStandardMaterial color="#0f172a" emissive="#38bdf8" emissiveIntensity={0.8} />
        </mesh>

        {/* Full-Width Front Laser DRL Lightbar */}
        <mesh position={[0, -0.05, -2.33]}>
          <boxGeometry args={[hasWidebody ? 1.86 : 1.68, 0.075, 0.06]} />
          <meshStandardMaterial
            color="#e0f2fe"
            emissive="#7dd3fc"
            emissiveIntensity={car.headlights ? 4.8 : 1.6}
          />
        </mesh>

        {car.headlights && (
          <spotLight
            position={[0, 0.28, -2.2]}
            angle={0.58}
            penumbra={0.5}
            intensity={50}
            distance={52}
            color="#e0f2fe"
          />
        )}

        {/* Sequential Front Amber Blinkers */}
        <mesh position={[-0.92, -0.05, -2.3]}>
          <boxGeometry args={[0.16, 0.09, 0.07]} />
          <meshStandardMaterial color="#f59e0b" emissive="#f59e0b" emissiveIntensity={leftSignalActive ? 5.5 : 0} />
        </mesh>
        <mesh position={[0.92, -0.05, -2.3]}>
          <boxGeometry args={[0.16, 0.09, 0.07]} />
          <meshStandardMaterial color="#f59e0b" emissive="#f59e0b" emissiveIntensity={rightSignalActive ? 5.5 : 0} />
        </mesh>

        {/* Full-Width Rear Cyber Plasma Tail-Blade */}
        <mesh position={[0, 0.06, 2.31]}>
          <boxGeometry args={[hasWidebody ? 1.88 : 1.7, 0.09, 0.06]} />
          <meshStandardMaterial
            color="#f43f5e"
            emissive="#ef4444"
            emissiveIntensity={car.speed < -0.1 ? 5.5 : 2.4}
          />
        </mesh>
      </group>

      {/* Steerable & Spinning Cyber Turbo-Fan Wheels */}
      {[
        [-halfTrack, 0.38, -1.36, true],
        [halfTrack, 0.38, -1.36, true],
        [-halfTrack, 0.38, 1.36, false],
        [halfTrack, 0.38, 1.36, false],
      ].map(([wx, wy, wz, isFront], idx) => (
        <group
          key={idx}
          position={[wx as number, wy as number, wz as number]}
          rotation={[0, isFront ? car.steeringAngle : 0, 0]}
        >
          <group rotation={[car.wheelSpin, 0, Math.PI / 2]}>
            <mesh castShadow>
              <cylinderGeometry args={[0.39, 0.39, 0.3, 22]} />
              <meshStandardMaterial color="#0f172a" roughness={0.75} />
            </mesh>
            {/* Glowing Aero Rim Ring */}
            <mesh>
              <cylinderGeometry args={[0.26, 0.26, 0.31, 18]} />
              <meshStandardMaterial
                color={rimColor}
                emissive={rimColor}
                emissiveIntensity={1.6}
                metalness={0.9}
                roughness={0.14}
              />
            </mesh>
            <mesh>
              <boxGeometry args={[0.32, 0.56, 0.06]} />
              <meshStandardMaterial color="#090d16" metalness={0.9} roughness={0.2} />
            </mesh>
          </group>
        </group>
      ))}
    </group>
  );
}

