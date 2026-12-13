import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import type { BuildingBox, CashCrate, MissionCheckpoint, RaceState } from '../types/game';
import { CITY_RAMPS, RACE_TRACKS, type RaceTrackDef } from '../systems/vehiclePhysics';

interface Props {
  buildings: BuildingBox[];
  checkpoint: MissionCheckpoint;
  isNight: boolean;
  crates: CashCrate[];
  race: RaceState;
  activeTrack?: RaceTrackDef;
}

function createAsphaltTextures() {
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = 256;
  colorCanvas.height = 256;
  const cCtx = colorCanvas.getContext('2d');
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 256;
  bumpCanvas.height = 256;
  const bCtx = bumpCanvas.getContext('2d');

  if (cCtx && bCtx) {
    cCtx.fillStyle = '#27272a';
    cCtx.fillRect(0, 0, 256, 256);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 4200; i++) {
      const x = Math.random() * 256;
      const y = Math.random() * 256;
      const shade = 28 + Math.floor(Math.random() * 28);
      cCtx.fillStyle = `rgb(${shade},${shade},${shade + 3})`;
      cCtx.fillRect(x, y, 2, 2);

      const bVal = 95 + Math.floor(Math.random() * 75);
      bCtx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
      bCtx.fillRect(x, y, 2, 2);
    }
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(28, 28);

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(28, 28);

  return { map, bumpMap };
}

function createCorridorBannerTexture(title: string, subtitle: string, accentHex: string) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#090d16';
    ctx.fillRect(0, 0, 512, 128);

    ctx.fillStyle = accentHex;
    ctx.fillRect(0, 0, 512, 10);
    ctx.fillRect(0, 118, 512, 10);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 256, 48);

    ctx.fillStyle = accentHex;
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(subtitle, 256, 88);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}
function createFacadeTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#18181b';
    ctx.fillRect(0, 0, 256, 512);

    const cols = 8;
    const rows = 20;
    const padX = 10;
    const padY = 8;
    const cellW = (256 - padX * (cols + 1)) / cols;
    const cellH = (512 - padY * (rows + 1)) / rows;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = padX + c * (cellW + padX);
        const y = padY + r * (cellH + padY);
        const lit = Math.random() > 0.62;
        ctx.fillStyle = lit ? '#fde68a' : '#27272a';
        ctx.globalAlpha = lit ? 0.42 : 0.78;
        ctx.fillRect(x, y, cellW, cellH);
      }
    }
    ctx.globalAlpha = 1;
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 2);
  return tex;
}
export function CityWorld({ buildings, checkpoint, isNight, crates, race, activeTrack = RACE_TRACKS[0] }: Props) {
  const lampPositions = useMemo(() => {
    const coords: [number, number][] = [];
    for (let d = -112; d <= 112; d += 28) {
      if (d === 0) continue;
      coords.push([8.5, d]);
      coords.push([-8.5, d]);
      coords.push([d, 8.5]);
      coords.push([d, -8.5]);
    }
    return coords;
  }, []);

  const dashes = useMemo(() => {
    const list: { pos: [number, number, number]; rot: [number, number, number] }[] = [];
    for (let d = -150; d <= 150; d += 12) {
      if (Math.abs(d) < 11) continue;
      list.push({ pos: [0, 0.03, d], rot: [-Math.PI / 2, 0, 0] });
      list.push({ pos: [d, 0.03, 0], rot: [-Math.PI / 2, 0, Math.PI / 2] });
    }
    return list;
  }, []);

  const { map: asphaltMap, bumpMap: asphaltBump } = useMemo(() => createAsphaltTextures(), []);
  const facadeTex = useMemo(() => createFacadeTexture(), []);
  const westlandsSignTex = useMemo(() => createCorridorBannerTexture('WAIYAKI WAY', 'WESTLANDS • TUNING', '#22c55e'), []);
  const mombasaSignTex = useMemo(() => createCorridorBannerTexture('MOMBASA RD', 'INDUSTRIAL • REFUEL', '#ef4444'), []);
  const uhuruSignTex = useMemo(() => createCorridorBannerTexture('UHURU HWY', 'NAIROBI CBD • SPEEDWAY', '#eab308'), []);

  useEffect(() => {
    return () => {
      asphaltMap.dispose();
      asphaltBump.dispose();
      facadeTex.dispose();
      westlandsSignTex.dispose();
      mombasaSignTex.dispose();
      uhuruSignTex.dispose();
    };
  }, [asphaltMap, asphaltBump, facadeTex]);

  const activeRaceGate = race.active ? activeTrack.gates[race.gateIndex] : null;
  const nextRaceGate = race.active ? activeTrack.gates[race.gateIndex + 1] : null;
  const trackSegments = useMemo(() => {
    const pts: [number, number][] = [
      [activeTrack.start.x, activeTrack.start.z],
      ...activeTrack.gates,
    ];
    const segs: { x: number; z: number; len: number; rotY: number; idx: number }[] = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, z1] = pts[i];
      const [x2, z2] = pts[i + 1];
      const dx = x2 - x1;
      const dz = z2 - z1;
      const len = Math.hypot(dx, dz);
      if (len < 0.5) continue;
      segs.push({
        x: (x1 + x2) / 2,
        z: (z1 + z2) / 2,
        len,
        rotY: Math.atan2(dx, dz),
        idx: i,
      });
    }
    return segs;
  }, [activeTrack]);

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[400, 400]} />
        <meshStandardMaterial color="#18181b" roughness={0.85} />
      </mesh>

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} receiveShadow>
        <planeGeometry args={[14, 360]} />
        <meshStandardMaterial map={asphaltMap} bumpMap={asphaltBump} bumpScale={0.04} roughness={0.78} metalness={0.08} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} receiveShadow>
        <planeGeometry args={[360, 14]} />
        <meshStandardMaterial map={asphaltMap} bumpMap={asphaltBump} bumpScale={0.04} roughness={0.78} metalness={0.08} />
      </mesh>

      {/* Road Center Dashes */}
      {dashes.map((item, idx) => (
        <mesh key={idx} position={item.pos} rotation={item.rot}>
          <planeGeometry args={[0.25, 5]} />
          <meshBasicMaterial color="#eab308" />
        </mesh>
      ))}

      {/* Intersection Crosswalks */}
      {[-9.5, 9.5].map((offset, i) => (
        <group key={i}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, offset]}>
            <planeGeometry args={[12, 1.4]} />
            <meshBasicMaterial color="#e2e8f0" />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[offset, 0.03, 0]}>
            <planeGeometry args={[1.4, 12]} />
            <meshBasicMaterial color="#e2e8f0" />
          </mesh>
        </group>
      ))}

      {/* Streetlamp Poles */}
      {lampPositions.map(([lx, lz], idx) => (
        <group key={`lamp-${idx}`} position={[lx, 0, lz]}>
          <mesh position={[0, 2.6, 0]} castShadow>
            <cylinderGeometry args={[0.07, 0.1, 5.2, 8]} />
            <meshStandardMaterial color="#27272a" metalness={0.8} roughness={0.3} />
          </mesh>
          <mesh position={[0, 5.25, 0]}>
            <sphereGeometry args={[0.24, 10, 10]} />
            <meshStandardMaterial
              color={isNight ? '#fef08a' : '#e4e4e7'}
              emissive={isNight ? '#f59e0b' : '#000000'}
              emissiveIntensity={isNight ? 3.5 : 0}
            />
          </mesh>
        </group>
      ))}

      {/* City Skyline & Night Neon Window Bands */}
      {buildings.map((b, idx) => (
        <group key={`bldg-${idx}`} position={[b.x, 0, b.z]}>
          <mesh position={[0, b.h / 2, 0]} castShadow receiveShadow>
            <boxGeometry args={[b.halfW * 2, b.h, b.halfD * 2]} />
            <meshStandardMaterial color={b.color || '#27272a'} map={facadeTex} emissiveMap={facadeTex} emissive={isNight ? '#fbbf24' : '#000000'} emissiveIntensity={isNight ? 0.55 : 0} roughness={0.58} metalness={0.28} />
          </mesh>
          {isNight && b.h > 10 && (
            <mesh position={[0, Math.min(b.h - 1.2, 12), 0]}>
              <boxGeometry args={[b.halfW * 2 + 0.12, 0.35, b.halfD * 2 + 0.12]} />
              <meshStandardMaterial
                color={idx % 2 === 0 ? '#22d3ee' : '#e879f9'}
                emissive={idx % 2 === 0 ? '#06b6d4' : '#d946ef'}
                emissiveIntensity={2.2}
              />
            </mesh>
          )}
        </group>
      ))}
      {/* Stunt Ramps */}
      {CITY_RAMPS.map((r, idx) => (
        <group key={idx} position={[r.x, 0.65, r.z]} rotation={[0.22, r.rotation, 0]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[r.width, 0.4, r.length]} />
            <meshStandardMaterial color="#f97316" metalness={0.4} roughness={0.4} />
          </mesh>
        </group>
      ))}

      {/* Smashable Gold Cash Crates */}
      {crates.map((crate) =>
        crate.respawnTimer > 0 ? null : (
          <mesh key={crate.id} position={[crate.x, 0.65, crate.z]} castShadow>
            <boxGeometry args={[1.3, 1.3, 1.3]} />
            <meshStandardMaterial
              color="#fbbf24"
              emissive="#f59e0b"
              emissiveIntensity={1.6}
              metalness={0.5}
              roughness={0.25}
            />
          </mesh>
        )
      )}

      {/* Avenue Streetlights */}
      {lampPositions.map(([lx, lz], i) => (
        <group key={i} position={[lx, 0, lz]}>
          <mesh position={[0, 3.2, 0]}>
            <cylinderGeometry args={[0.1, 0.14, 6.4]} />
            <meshStandardMaterial color="#3f3f46" />
          </mesh>
          <mesh position={[0, 6.45, 0]}>
            <boxGeometry args={[0.6, 0.18, 0.35]} />
            <meshStandardMaterial
              color="#fef9c3"
              emissive="#fef08a"
              emissiveIntensity={isNight ? 3.5 : 0.2}
            />
          </mesh>
        </group>
      ))}

            {/* Nairobi Corridor Gantries & Matatu-Inspired Street Accents */}
      <group position={[0, 0, -14]}>
        <mesh position={[-7.2, 3.2, 0]} castShadow>
          <boxGeometry args={[0.35, 6.4, 0.35]} />
          <meshStandardMaterial color="#18181b" metalness={0.7} roughness={0.3} />
        </mesh>
        <mesh position={[7.2, 3.2, 0]} castShadow>
          <boxGeometry args={[0.35, 6.4, 0.35]} />
          <meshStandardMaterial color="#18181b" metalness={0.7} roughness={0.3} />
        </mesh>
        <mesh position={[0, 6.3, 0]}>
          <boxGeometry args={[14.8, 1.5, 0.45]} />
          <meshStandardMaterial map={uhuruSignTex} emissiveMap={uhuruSignTex} emissive="#ffffff" emissiveIntensity={isNight ? 0.85 : 0.25} roughness={0.4} />
        </mesh>
        <mesh position={[0, 5.45, 0.24]}>
          <boxGeometry args={[14.4, 0.14, 0.04]} />
          <meshStandardMaterial color="#16a34a" emissive="#16a34a" emissiveIntensity={1.4} />
        </mesh>
        <mesh position={[0, 5.3, 0.24]}>
          <boxGeometry args={[14.4, 0.14, 0.04]} />
          <meshStandardMaterial color="#dc2626" emissive="#dc2626" emissiveIntensity={1.4} />
        </mesh>
      </group>

      <group position={[-28, 0, -22]}>
        <mesh position={[0, 4.4, 0]}>
          <boxGeometry args={[7.2, 1.2, 0.3]} />
          <meshStandardMaterial map={westlandsSignTex} emissiveMap={westlandsSignTex} emissive="#ffffff" emissiveIntensity={isNight ? 0.85 : 0.25} roughness={0.4} />
        </mesh>
      </group>

      <group position={[28, 0, -22]}>
        <mesh position={[0, 4.4, 0]}>
          <boxGeometry args={[7.2, 1.2, 0.3]} />
          <meshStandardMaterial map={mombasaSignTex} emissiveMap={mombasaSignTex} emissive="#ffffff" emissiveIntensity={isNight ? 0.85 : 0.25} roughness={0.4} />
        </mesh>
      </group>
      {/* Speed Trap Ring at (0,0) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
        <ringGeometry args={[7.2, 7.6, 32]} />
        <meshStandardMaterial color="#f43f5e" emissive="#f43f5e" emissiveIntensity={1.5} />
      </mesh>

            {/* 3D Circuit Preview Ribbon */}
      {trackSegments.map((seg) => {
        const isCurrentLeg = race.active && seg.idx === race.gateIndex;
        const isUpcomingLeg = race.active && seg.idx > race.gateIndex;
        if (race.active && !isCurrentLeg && !isUpcomingLeg) return null;
        return (
          <mesh
            key={`${activeTrack.id}-seg-${seg.idx}`}
            position={[seg.x, 0.045, seg.z]}
            rotation={[-Math.PI / 2, 0, -seg.rotY]}
          >
            <planeGeometry args={[isCurrentLeg ? 1.1 : 0.65, seg.len]} />
            <meshStandardMaterial
              color={isCurrentLeg ? '#22d3ee' : '#d946ef'}
              emissive={isCurrentLeg ? '#06b6d4' : '#c026d3'}
              emissiveIntensity={isCurrentLeg ? 2.4 : 1.3}
              transparent
              opacity={isCurrentLeg ? 0.55 : 0.28}
            />
          </mesh>
        );
      })}

      {/* Next-Ahead Gate Preview Ring */}
      {nextRaceGate && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[nextRaceGate[0], 0.04, nextRaceGate[1]]}>
          <ringGeometry args={[3.4, 4.1, 24]} />
          <meshStandardMaterial color="#a855f7" emissive="#9333ea" emissiveIntensity={1.8} transparent opacity={0.65} />
        </mesh>
      )}
      {/* 1v1 Street Race Start Trigger */}
      {!race.active && (
        <group position={[activeTrack.start.x, 0, activeTrack.start.z]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}>
            <ringGeometry args={[3.8, 4.7, 32]} />
            <meshStandardMaterial color="#d946ef" emissive="#d946ef" emissiveIntensity={2.8} />
          </mesh>
          <mesh position={[0, 6, 0]}>
            <cylinderGeometry args={[0.25, 2.2, 12, 16, 1, true]} />
            <meshStandardMaterial color="#e879f9" transparent opacity={0.2} />
          </mesh>
        </group>
      )}

      {/* Active 1v1 Race Checkpoint Gate */}
      {activeRaceGate && (
        <group position={[activeRaceGate[0], 0, activeRaceGate[1]]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]}>
            <ringGeometry args={[4.2, 5.2, 32]} />
            <meshStandardMaterial color="#22d3ee" emissive="#06b6d4" emissiveIntensity={3.2} />
          </mesh>
          <mesh position={[0, 9, 0]}>
            <cylinderGeometry args={[0.35, 3.0, 18, 16, 1, true]} />
            <meshStandardMaterial color="#22d3ee" transparent opacity={0.24} />
          </mesh>
        </group>
      )}

      {/* Active Cash Checkpoint */}
      <group position={[checkpoint.x, 0, checkpoint.z]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}>
          <ringGeometry args={[3.5, 4.4, 32]} />
          <meshStandardMaterial color="#facc15" emissive="#facc15" emissiveIntensity={2.5} />
        </mesh>
        <mesh position={[0, 8, 0]}>
          <cylinderGeometry args={[0.3, 2.5, 16, 16, 1, true]} />
          <meshStandardMaterial color="#fef08a" transparent opacity={0.18} />
        </mesh>
      </group>

            {/* Nairobi Corridor Markers (Waiyaki Way / Westlands & Mombasa Rd / Industrial) */}
      <group position={[-28, 0.03, -28]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[5.8, 6.3, 32]} />
          <meshStandardMaterial color="#16a34a" emissive="#16a34a" emissiveIntensity={1.6} />
        </mesh>
      </group>
      <group position={[28, 0.03, -28]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[5.8, 6.3, 32]} />
          <meshStandardMaterial color="#dc2626" emissive="#dc2626" emissiveIntensity={1.6} />
        </mesh>
      </group>
      {/* Nairobi Refuel Stop - Mombasa Rd Corridor at (28, 0, -28) */}
      <group position={[28, 0, -28]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
          <ringGeometry args={[4.5, 5.2, 32]} />
          <meshStandardMaterial color="#10b981" emissive="#10b981" emissiveIntensity={2} />
        </mesh>
        <mesh position={[0, 4.5, 0]} castShadow>
          <boxGeometry args={[10, 0.6, 8]} />
          <meshStandardMaterial color="#059669" />
        </mesh>
      </group>

      {/* Nairobi Tuning Garage - Waiyaki Way Corridor at (-28, 0, -28) */}
      <group position={[-28, 0, -28]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
          <ringGeometry args={[4.5, 5.2, 32]} />
          <meshStandardMaterial color="#3b82f6" emissive="#3b82f6" emissiveIntensity={2.2} />
        </mesh>
        <mesh position={[0, 4.8, 0]} castShadow>
          <boxGeometry args={[11, 0.6, 9]} />
          <meshStandardMaterial color="#1d4ed8" />
        </mesh>
      </group>

      {buildings.map((b, i) => (
        <mesh key={i} position={[b.x, b.h / 2, b.z]} castShadow receiveShadow>
          <boxGeometry args={[b.halfW * 2, b.h, b.halfD * 2]} />
          <meshStandardMaterial color={b.color} roughness={0.6} />
        </mesh>
      ))}
      {/* Active Race Gate Beacon & Mission Checkpoint */}
      {activeRaceGate && (
        <group position={[activeRaceGate[0], 0.08, activeRaceGate[1]]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[3.4, 4.1, 32]} />
            <meshStandardMaterial color="#22d3ee" emissive="#06b6d4" emissiveIntensity={3.5} />
          </mesh>
          <mesh position={[0, 2.2, 0]}>
            <cylinderGeometry args={[0.14, 0.14, 4.4, 12]} />
            <meshStandardMaterial color="#67e8f9" emissive="#22d3ee" emissiveIntensity={3} transparent opacity={0.45} />
          </mesh>
        </group>
      )}

      {nextRaceGate && (
        <mesh position={[nextRaceGate[0], 0.06, nextRaceGate[1]]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[2.6, 3.0, 24]} />
          <meshStandardMaterial color="#e879f9" emissive="#d946ef" emissiveIntensity={2.2} />
        </mesh>
      )}

      <group position={[checkpoint.x, 0.07, checkpoint.z]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[3.2, 3.8, 32]} />
          <meshStandardMaterial color="#34d399" emissive="#10b981" emissiveIntensity={3} />
        </mesh>
        <mesh position={[0, 1.8, 0]}>
          <cylinderGeometry args={[0.1, 0.1, 3.6, 12]} />
          <meshStandardMaterial color="#6ee7b7" emissive="#10b981" emissiveIntensity={2.5} transparent opacity={0.38} />
        </mesh>
      </group>

    </group>
  );
}










