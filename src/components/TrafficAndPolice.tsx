import { useState, useEffect } from 'react';
import type { PoliceCar, RaceState, TrafficCar } from '../types/game';
import { POLICE_ROADBLOCKS } from '../systems/vehiclePhysics';

interface Props {
  traffic: TrafficCar[];
  policeFleet: PoliceCar[];
  wantedLevel: number;
  race: RaceState;
}

export function TrafficAndPolice({ traffic, policeFleet, wantedLevel, race }: Props) {
  const [sirenFlip, setSirenFlip] = useState(false);

  useEffect(() => {
    const id = setInterval(() => setSirenFlip((s) => !s), 180);
    return () => clearInterval(id);
  }, []);

  return (
    <group>
      {traffic.map((t) => (
        <group key={t.id} position={[t.x, 0.55, t.z]} rotation={[0, t.rotation, 0]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[1.85, 0.55, 4.1]} />
            <meshStandardMaterial color={t.color} roughness={0.35} metalness={0.5} />
          </mesh>
          <mesh position={[0, 0.46, -0.2]}>
            <boxGeometry args={[1.55, 0.45, 2.0]} />
            <meshStandardMaterial color="#0f172a" />
          </mesh>
          <mesh position={[-0.6, 0, -2.06]}>
            <boxGeometry args={[0.3, 0.14, 0.05]} />
            <meshStandardMaterial color="#fff" emissive="#fef08a" emissiveIntensity={3} />
          </mesh>
          <mesh position={[0.6, 0, -2.06]}>
            <boxGeometry args={[0.3, 0.14, 0.05]} />
            <meshStandardMaterial color="#fff" emissive="#fef08a" emissiveIntensity={3} />
          </mesh>
          <mesh position={[-0.6, 0.05, 2.06]}>
            <boxGeometry args={[0.35, 0.14, 0.05]} />
            <meshStandardMaterial color="#dc2626" emissive="#ef4444" emissiveIntensity={2} />
          </mesh>
          <mesh position={[0.6, 0.05, 2.06]}>
            <boxGeometry args={[0.35, 0.14, 0.05]} />
            <meshStandardMaterial color="#dc2626" emissive="#ef4444" emissiveIntensity={2} />
          </mesh>
        </group>
      ))}

      {/* 1v1 Midnight Rival Supercar (Full Aero + Wheels + Beacon) */}
      {race.active && (
        <group position={[race.rivalX, 0.52, race.rivalZ]} rotation={[0, race.rivalRotation, 0]}>
          {/* Main Sculpted Chassis */}
          <mesh castShadow receiveShadow>
            <boxGeometry args={[2.02, 0.44, 4.4]} />
            <meshStandardMaterial color="#c026d3" metalness={0.82} roughness={0.16} />
          </mesh>
          {/* Sloped Carbon Hood & Splitter */}
          <mesh position={[0, 0.14, -1.35]} rotation={[0.14, 0, 0]} castShadow>
            <boxGeometry args={[1.86, 0.2, 1.55]} />
            <meshStandardMaterial color="#18181b" metalness={0.75} roughness={0.25} />
          </mesh>
          <mesh position={[0, -0.18, -2.15]}>
            <boxGeometry args={[2.06, 0.08, 0.35]} />
            <meshStandardMaterial color="#09090b" metalness={0.8} roughness={0.2} />
          </mesh>
          {/* Tinted Canopy Cabin */}
          <mesh position={[0, 0.38, -0.15]} castShadow>
            <boxGeometry args={[1.56, 0.38, 2.0]} />
            <meshStandardMaterial color="#09090b" metalness={0.92} roughness={0.08} />
          </mesh>
          {/* Carbon GT Rear Wing */}
          <mesh position={[-0.72, 0.42, 1.85]}>
            <boxGeometry args={[0.08, 0.36, 0.22]} />
            <meshStandardMaterial color="#18181b" metalness={0.8} roughness={0.2} />
          </mesh>
          <mesh position={[0.72, 0.42, 1.85]}>
            <boxGeometry args={[0.08, 0.36, 0.22]} />
            <meshStandardMaterial color="#18181b" metalness={0.8} roughness={0.2} />
          </mesh>
          <mesh position={[0, 0.62, 1.9]} rotation={[-0.1, 0, 0]} castShadow>
            <boxGeometry args={[2.08, 0.07, 0.38]} />
            <meshStandardMaterial color="#09090b" metalness={0.85} roughness={0.18} />
          </mesh>
          {/* Neon Underglow */}
          <mesh position={[0, -0.34, 0]}>
            <boxGeometry args={[1.82, 0.06, 3.9]} />
            <meshStandardMaterial color="#e879f9" emissive="#d946ef" emissiveIntensity={4.5} />
          </mesh>
          {/* Cyan LED Headlights */}
          <mesh position={[-0.65, 0.02, -2.21]}>
            <boxGeometry args={[0.38, 0.14, 0.05]} />
            <meshStandardMaterial color="#ffffff" emissive="#22d3ee" emissiveIntensity={5} />
          </mesh>
          <mesh position={[0.65, 0.02, -2.21]}>
            <boxGeometry args={[0.38, 0.14, 0.05]} />
            <meshStandardMaterial color="#ffffff" emissive="#22d3ee" emissiveIntensity={5} />
          </mesh>
          {/* Full-Width Crimson Taillight Bar */}
          <mesh position={[0, 0.06, 2.21]}>
            <boxGeometry args={[1.76, 0.12, 0.05]} />
            <meshStandardMaterial color="#ef4444" emissive="#dc2626" emissiveIntensity={4.5} />
          </mesh>
          {/* Twin Exhausts & Afterburner Glow */}
          {[-0.5, 0.5].map((ex, i) => (
            <group key={i} position={[ex, -0.18, 2.22]}>
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.075, 0.085, 0.18, 12]} />
                <meshStandardMaterial color="#d4d4d8" metalness={0.9} roughness={0.15} />
              </mesh>
              <mesh position={[0, 0, 0.32]} rotation={[Math.PI / 2, 0, 0]}>
                <coneGeometry args={[0.11, 0.55, 12]} />
                <meshStandardMaterial color="#e879f9" emissive="#d946ef" emissiveIntensity={5} transparent opacity={0.85} />
              </mesh>
            </group>
          ))}
          {/* 4 Performance Wheels */}
          {[
            [-0.96, -0.14, -1.35],
            [0.96, -0.14, -1.35],
            [-0.96, -0.14, 1.35],
            [0.96, -0.14, 1.35],
          ].map(([wx, wy, wz], idx) => (
            <group key={idx} position={[wx, wy, wz]} rotation={[0, 0, Math.PI / 2]}>
              <mesh castShadow>
                <cylinderGeometry args={[0.38, 0.38, 0.28, 16]} />
                <meshStandardMaterial color="#18181b" roughness={0.8} />
              </mesh>
              <mesh>
                <cylinderGeometry args={[0.22, 0.22, 0.3, 12]} />
                <meshStandardMaterial color="#22d3ee" emissive="#06b6d4" emissiveIntensity={1.6} metalness={0.85} roughness={0.15} />
              </mesh>
            </group>
          ))}
          {/* Floating Overhead Rival Target Beacon */}
          <mesh position={[0, 2.35, 0]} rotation={[Math.PI, 0, 0]}>
            <coneGeometry args={[0.35, 0.65, 4]} />
            <meshStandardMaterial color="#f0abfc" emissive="#d946ef" emissiveIntensity={4.5} />
          </mesh>
        </group>
      )}

      {/* 4+ Star Police Roadblock Barricades */}
      {wantedLevel >= 4 &&
        POLICE_ROADBLOCKS.map((rb, idx) => (
          <group
            key={idx}
            position={[rb.x, 0.55, rb.z]}
            rotation={[0, rb.axis === 'x' ? 0 : Math.PI / 2, 0]}
          >
            <mesh castShadow>
              <boxGeometry args={[8.4, 0.9, 0.7]} />
              <meshStandardMaterial color="#f97316" emissive="#ea580c" emissiveIntensity={0.8} />
            </mesh>
            <mesh position={[-2.4, 0.65, 0]}>
              <boxGeometry args={[0.8, 0.2, 0.3]} />
              <meshStandardMaterial
                color="#ef4444"
                emissive="#ef4444"
                emissiveIntensity={sirenFlip ? 6 : 0.4}
              />
            </mesh>
            <mesh position={[2.4, 0.65, 0]}>
              <boxGeometry args={[0.8, 0.2, 0.3]} />
              <meshStandardMaterial
                color="#3b82f6"
                emissive="#3b82f6"
                emissiveIntensity={!sirenFlip ? 6 : 0.4}
              />
            </mesh>
          </group>
        ))}

      {policeFleet.map((police) => (
        <group key={police.id} position={[police.x, 0.55, police.z]} rotation={[0, police.rotation, 0]}>
          <mesh castShadow>
            <boxGeometry args={[1.95, 0.58, 4.3]} />
            <meshStandardMaterial color="#09090b" metalness={0.6} roughness={0.2} />
          </mesh>
          <mesh position={[0, 0.02, 0]}>
            <boxGeometry args={[1.98, 0.52, 1.8]} />
            <meshStandardMaterial color="#f8fafc" />
          </mesh>
          <mesh position={[0, 0.48, -0.2]}>
            <boxGeometry args={[1.6, 0.46, 2.0]} />
            <meshStandardMaterial color="#111827" />
          </mesh>
          <mesh position={[-0.35, 0.78, -0.2]}>
            <boxGeometry args={[0.5, 0.12, 0.22]} />
            <meshStandardMaterial
              color="#ef4444"
              emissive="#ef4444"
              emissiveIntensity={wantedLevel > 0 && sirenFlip ? 6 : 0.4}
            />
          </mesh>
          <mesh position={[0.35, 0.78, -0.2]}>
            <boxGeometry args={[0.5, 0.12, 0.22]} />
            <meshStandardMaterial
              color="#3b82f6"
              emissive="#3b82f6"
              emissiveIntensity={wantedLevel > 0 && !sirenFlip ? 6 : 0.4}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}

