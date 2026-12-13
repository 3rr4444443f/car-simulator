import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { CarState } from '../types/game';
import type { WeatherType } from '../systems/weatherSystem';

interface Particle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  scale: number;
  kind: 'smoke' | 'spark' | 'nitro' | 'rain';
}

interface Props {
  car: CarState;
  weather?: WeatherType;
}

const MAX_PARTICLES = 120;

export function ParticleEffects({ car, weather = 'Clear' }: Props) {
  const particlesRef = useRef<Particle[]>([]);
  const meshRefs = useRef<(THREE.Mesh | null)[]>([]);
  const spawnTimer = useRef(0);
  const rainTimer = useRef(0);

  useFrame((_, dt) => {
    const clampedDt = Math.min(dt, 0.05);
    spawnTimer.current += clampedDt;
    rainTimer.current += clampedDt;

    const sin = Math.sin(car.rotation);
    const cos = Math.cos(car.rotation);

    // Spawn billowing tire smoke during drifts or burnouts
    if ((car.isDrifting || (car.isBoosting && Math.abs(car.speed) < 18)) && spawnTimer.current > 0.035) {
      spawnTimer.current = 0;
      [-0.85, 0.85].forEach((side) => {
        const rx = car.position[0] + sin * 1.45 + cos * side;
        const rz = car.position[2] + cos * 1.45 - sin * side;
        particlesRef.current.push({
          x: rx,
          y: 0.25,
          z: rz,
          vx: (Math.random() - 0.5) * 1.8,
          vy: 1.2 + Math.random() * 1.2,
          vz: (Math.random() - 0.5) * 1.8,
          life: 0,
          maxLife: 0.65 + Math.random() * 0.3,
          scale: 0.45,
          kind: 'smoke',
        });
      });
    }

    // Spawn twin nitro exhaust bursts when boosting
    if (car.isBoosting && spawnTimer.current > 0.025) {
      spawnTimer.current = 0;
      [-0.42, 0.42].forEach((side) => {
        const ex = car.position[0] + sin * 2.15 + cos * side;
        const ez = car.position[2] + cos * 2.15 - sin * side;
        particlesRef.current.push({
          x: ex,
          y: car.position[1] + 0.42,
          z: ez,
          vx: sin * (5 + Math.random() * 4) + (Math.random() - 0.5) * 0.8,
          vy: 0.25 + (Math.random() - 0.5) * 0.4,
          vz: cos * (5 + Math.random() * 4) + (Math.random() - 0.5) * 0.8,
          life: 0,
          maxLife: 0.22 + Math.random() * 0.1,
          scale: 0.24,
          kind: 'nitro',
        });
      });
    }

    // Spawn metallic collision sparks on impact
    if (car.impactIntensity > 0.45) {
      const burstCount = Math.min(12, Math.round(car.impactIntensity * 12));
      for (let i = 0; i < burstCount; i++) {
        const angle = Math.random() * Math.PI * 2;
        const spd = 4 + Math.random() * 9;
        particlesRef.current.push({
          x: car.position[0] + (Math.random() - 0.5) * 1.4,
          y: car.position[1] + 0.55,
          z: car.position[2] + (Math.random() - 0.5) * 1.4,
          vx: Math.cos(angle) * spd,
          vy: 2.5 + Math.random() * 5,
          vz: Math.sin(angle) * spd,
          life: 0,
          maxLife: 0.35 + Math.random() * 0.2,
          scale: 0.16,
          kind: 'spark',
        });
      }
    }

    // Spawn rain streaks around the player when weather is Rain
    if ((weather === 'Rain' || weather === 'Thunderstorms') && rainTimer.current > 0.02) {
      rainTimer.current = 0;
      for (let i = 0; i < 3; i++) {
        particlesRef.current.push({
          x: car.position[0] + (Math.random() - 0.5) * 34,
          y: car.position[1] + 10 + Math.random() * 6,
          z: car.position[2] + (Math.random() - 0.5) * 34,
          vx: -1.4,
          vy: -26,
          vz: 0.8,
          life: 0,
          maxLife: 0.55,
          scale: 0.14,
          kind: 'rain',
        });
      }
    }

    if (particlesRef.current.length > MAX_PARTICLES) {
      particlesRef.current = particlesRef.current.slice(-MAX_PARTICLES);
    }

    const alive: Particle[] = [];
    for (const p of particlesRef.current) {
      p.life += clampedDt;
      if (p.life >= p.maxLife) continue;
      p.x += p.vx * clampedDt;
      p.y += p.vy * clampedDt;
      p.z += p.vz * clampedDt;
      if (p.kind === 'spark') {
        p.vy -= 18 * clampedDt;
      } else if (p.kind === 'smoke') {
        p.scale += clampedDt * 1.45;
      }
      alive.push(p);
    }
    particlesRef.current = alive;

    for (let i = 0; i < MAX_PARTICLES; i++) {
      const mesh = meshRefs.current[i];
      if (!mesh) continue;
      const p = alive[i];
      if (!p) {
        mesh.visible = false;
        continue;
      }
      mesh.visible = true;
      mesh.position.set(p.x, Math.max(0.08, p.y), p.z);
      const fade = 1 - p.life / p.maxLife;
      const mat = mesh.material as THREE.MeshStandardMaterial;

      if (p.kind === 'rain') {
        mesh.scale.set(0.035, 0.55, 0.035);
        mat.color.set('#93c5fd');
        mat.emissive.set('#38bdf8');
        mat.emissiveIntensity = 0.6;
        mat.opacity = 0.45 * fade;
      } else if (p.kind === 'nitro') {
        const s = p.scale * (0.5 + fade * 0.9);
        mesh.scale.set(s, s, s * 1.8);
        mat.color.set('#38bdf8');
        mat.emissive.set('#0284c7');
        mat.emissiveIntensity = 6.5 * fade;
        mat.opacity = 0.85 * fade;
      } else if (p.kind === 'spark') {
        const s = p.scale * fade;
        mesh.scale.set(s, s, s);
        mat.color.set('#fb923c');
        mat.emissive.set('#f97316');
        mat.emissiveIntensity = 5 * fade;
        mat.opacity = fade;
      } else {
        const s = p.scale * (0.6 + fade * 0.6);
        mesh.scale.set(s, s, s);
        mat.color.set('#e2e8f0');
        mat.emissive.set('#64748b');
        mat.emissiveIntensity = 0.2;
        mat.opacity = fade * 0.45;
      }
    }
  });

  return (
    <group>
      {Array.from({ length: MAX_PARTICLES }).map((_, i) => (
        <mesh
          key={i}
          ref={(el) => {
            meshRefs.current[i] = el;
          }}
          visible={false}
        >
          <dodecahedronGeometry args={[1, 0]} />
          <meshStandardMaterial transparent opacity={0.4} roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
}

