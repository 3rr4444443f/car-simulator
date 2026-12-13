import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import type { BuildingBox, CashCrate, MissionCheckpoint, RaceState } from '../types/game';
import { CITY_RAMPS, RACE_TRACKS, type RaceTrackDef } from '../systems/vehiclePhysics';
import nairobiMapData from '../data/nairobiMap.json';

interface Props {
  buildings: BuildingBox[];
  checkpoint: MissionCheckpoint;
  isNight: boolean;
  crates: CashCrate[];
  race: RaceState;
  activeTrack?: RaceTrackDef;
  weather?: string;
}

interface RoadSeg {
  key: string;
  name: string;
  elevated: boolean;
  cx: number;
  cz: number;
  cy: number;
  length: number;
  width: number;
  yaw: number;
}

function buildRoadSegments(): RoadSeg[] {
  const segs: RoadSeg[] = [];
  for (const road of nairobiMapData.roads) {
    const pts = road.points as number[][];
    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, z1] = pts[i];
      const [x2, z2] = pts[i + 1];
      const dx = x2 - x1;
      const dz = z2 - z1;
      const len = Math.hypot(dx, dz);
      if (len < 1) continue;
      segs.push({
        key: `${road.id}-${i}`,
        name: road.name,
        elevated: Boolean(road.elevated),
        cx: (x1 + x2) / 2,
        cz: (z1 + z2) / 2,
        cy: road.elevated ? 9.5 : 0.04,
        length: len,
        width: road.width,
        yaw: Math.atan2(dx, dz),
      });
    }
  }
  return segs;
}

function createAsphaltTextures() {
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = 256;
  colorCanvas.height = 256;
  const cCtx = colorCanvas.getContext('2d');

  if (cCtx) {
    cCtx.fillStyle = '#18181b';
    cCtx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 3600; i++) {
      const x = Math.random() * 256;
      const y = Math.random() * 256;
      const shade = 20 + Math.floor(Math.random() * 22);
      cCtx.fillStyle = `rgb(${shade},${shade},${shade + 4})`;
      cCtx.fillRect(x, y, 2, 2);
    }

    // Dashed lane dividers
    cCtx.fillStyle = 'rgba(226, 232, 240, 0.55)';
    for (let y = 8; y < 256; y += 32) {
      cCtx.fillRect(62, y, 4, 16);
      cCtx.fillRect(190, y, 4, 16);
    }
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1, 14);
  return map;
}

function createSkyscraperWindowTexture(accentHex: string) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#090d16';
    ctx.fillRect(0, 0, 256, 512);

    // Architectural vertical mullions
    ctx.fillStyle = '#1e293b';
    for (let x = 0; x < 256; x += 32) {
      ctx.fillRect(x, 0, 4, 512);
    }

    const cols = 8;
    const rows = 24;
    const padX = 6;
    const padY = 5;
    const cellW = 256 / cols;
    const cellH = 512 / rows;

    for (let r = 0; r < rows; r++) {
      const floorLit = ((r * 7 + 3) % 5) !== 0;
      for (let c = 0; c < cols; c++) {
        const hash = (r * 13 + c * 29) % 11;
        if (!floorLit && hash < 7) {
          ctx.fillStyle = '#111827';
        } else if (hash === 0 || hash === 5) {
          ctx.fillStyle = accentHex;
        } else if (hash % 2 === 0) {
          ctx.fillStyle = '#fef3c7';
        } else {
          ctx.fillStyle = '#bae6fd';
        }
        ctx.fillRect(c * cellW + padX, r * cellH + padY, cellW - padX * 2, cellH - padY * 2);
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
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

export function CityWorld({ buildings, checkpoint, isNight, crates, race, activeTrack, weather }: Props) {
  const roadSegments = useMemo(() => buildRoadSegments(), []);
  const roadMap = useMemo(() => createAsphaltTextures(), []);
  const cyanWinTex = useMemo(() => createSkyscraperWindowTexture('#38bdf8'), []);
  const amberWinTex = useMemo(() => createSkyscraperWindowTexture('#fbbf24'), []);
  const purpleWinTex = useMemo(() => createSkyscraperWindowTexture('#c084fc'), []);

  const waiyakiBanner = useMemo(
    () => createCorridorBannerTexture('WAIYAKI WAY', 'WESTLANDS CORRIDOR', '#22d3ee'),
    []
  );
  const mombasaBanner = useMemo(
    () => createCorridorBannerTexture('MOMBASA RD', 'EXPRESSWAY SOUTH', '#f59e0b'),
    []
  );
  const uhuruBanner = useMemo(
    () => createCorridorBannerTexture('UHURU HWY', 'CBD CENTRAL ARTERY', '#a855f7'),
    []
  );

  useEffect(() => {
    return () => {
      roadMap.dispose();
      cyanWinTex.dispose();
      amberWinTex.dispose();
      purpleWinTex.dispose();
      waiyakiBanner.dispose();
      mombasaBanner.dispose();
      uhuruBanner.dispose();
    };
  }, [roadMap, cyanWinTex, amberWinTex, purpleWinTex, waiyakiBanner, mombasaBanner, uhuruBanner]);

  const gateCoords: [number, number][] = useMemo(() => {
    const t = activeTrack ?? RACE_TRACKS[0];
    return t.gates;
  }, [activeTrack]);

  const isWet = weather === 'Rain' || weather === 'Thunderstorms';
  const streetLampZ = [-160, -100, -60, -20, 20, 60, 100, 160];

  return (
    <group>
      {/* Concrete City Sidewalk Base */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
        <planeGeometry args={[460, 460]} />
        <meshStandardMaterial
          color={isNight ? '#0b1120' : '#475569'}
          roughness={isWet ? 0.25 : 0.85}
          metalness={0.15}
        />
      </mesh>

      {/* Multi-Lane Nairobi Streets & Elevated Expressway Viaduct */}
      {roadSegments.map((seg) => (
        <group key={seg.key} position={[seg.cx, seg.cy, seg.cz]} rotation={[0, seg.yaw, 0]}>
          {/* Raised curb / viaduct deck */}
          <mesh position={[0, -0.02, 0]} receiveShadow>
            <boxGeometry args={[seg.width + 1.6, seg.elevated ? 0.85 : 0.14, seg.length]} />
            <meshStandardMaterial color="#334155" roughness={0.6} metalness={0.35} />
          </mesh>

          {/* Asphalt surface */}
          <mesh position={[0, seg.elevated ? 0.43 : 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[seg.width, seg.length]} />
            <meshStandardMaterial
              map={roadMap}
              color={seg.elevated ? '#1e293b' : '#27272a'}
              roughness={isWet ? 0.12 : isNight ? 0.42 : 0.72}
              metalness={isWet ? 0.45 : 0.15}
            />
          </mesh>

          {/* Centerline double cyber stripe */}
          <mesh position={[-0.22, seg.elevated ? 0.45 : 0.08, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.16, seg.length * 0.98]} />
            <meshStandardMaterial
              color={seg.elevated ? '#38bdf8' : '#facc15'}
              emissive={seg.elevated ? '#0ea5e9' : '#eab308'}
              emissiveIntensity={isNight ? 2.4 : 1.0}
            />
          </mesh>
          <mesh position={[0.22, seg.elevated ? 0.45 : 0.08, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.16, seg.length * 0.98]} />
            <meshStandardMaterial
              color={seg.elevated ? '#38bdf8' : '#facc15'}
              emissive={seg.elevated ? '#0ea5e9' : '#eab308'}
              emissiveIntensity={isNight ? 2.4 : 1.0}
            />
          </mesh>

          {/* Viaduct support columns + guardrails */}
          {seg.elevated && (
            <>
              <mesh position={[-seg.width * 0.5, 0.9, 0]}>
                <boxGeometry args={[0.35, 1.0, seg.length]} />
                <meshStandardMaterial color="#38bdf8" emissive="#0284c7" emissiveIntensity={1.6} />
              </mesh>
              <mesh position={[seg.width * 0.5, 0.9, 0]}>
                <boxGeometry args={[0.35, 1.0, seg.length]} />
                <meshStandardMaterial color="#38bdf8" emissive="#0284c7" emissiveIntensity={1.6} />
              </mesh>
              {[-140, -70, 0, 70, 140].map((pz) => (
                <group key={pz} position={[0, -seg.cy / 2, pz]}>
                  <mesh position={[-seg.width * 0.34, 0, 0]}>
                    <cylinderGeometry args={[0.75, 0.95, seg.cy, 12]} />
                    <meshStandardMaterial color="#334155" metalness={0.6} roughness={0.4} />
                  </mesh>
                  <mesh position={[seg.width * 0.34, 0, 0]}>
                    <cylinderGeometry args={[0.75, 0.95, seg.cy, 12]} />
                    <meshStandardMaterial color="#334155" metalness={0.6} roughness={0.4} />
                  </mesh>
                </group>
              ))}
            </>
          )}
        </group>
      ))}

      {/* Uhuru Highway Cyber Streetlamps */}
      {streetLampZ.map((lz) => (
        <group key={lz} position={[0, 0, lz]}>
          {[-10.2, 10.2].map((lx, idx) => (
            <group key={idx} position={[lx, 0, 0]}>
              <mesh position={[0, 4.2, 0]}>
                <cylinderGeometry args={[0.1, 0.16, 8.4, 8]} />
                <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.3} />
              </mesh>
              <mesh position={[lx < 0 ? 1.1 : -1.1, 8.3, 0]}>
                <boxGeometry args={[2.2, 0.14, 0.32]} />
                <meshStandardMaterial
                  color="#e0f2fe"
                  emissive="#38bdf8"
                  emissiveIntensity={isNight ? 3.5 : 0.6}
                />
              </mesh>
            </group>
          ))}
        </group>
      ))}

      {/* Lit Nairobi CBD Skyscrapers & Architectural Setbacks */}
      {buildings.map((b, i) => {
        const winTex = i % 3 === 0 ? cyanWinTex : i % 3 === 1 ? amberWinTex : purpleWinTex;
        const crownColor = i % 3 === 0 ? '#38bdf8' : i % 3 === 1 ? '#f59e0b' : '#a855f7';
        return (
          <group key={i} position={[b.x, 0, b.z]}>
            {/* Raised Concrete Podium */}
            <mesh position={[0, 0.35, 0]} receiveShadow>
              <boxGeometry args={[b.halfW * 2.15, 0.7, b.halfD * 2.15]} />
              <meshStandardMaterial color="#1e293b" roughness={0.7} metalness={0.3} />
            </mesh>

            {/* Main Tower with Illuminated Window Grid */}
            <mesh position={[0, b.h / 2, 0]} castShadow receiveShadow>
              <boxGeometry args={[b.halfW * 2, b.h, b.halfD * 2]} />
              <meshStandardMaterial
                map={winTex}
                emissiveMap={winTex}
                emissive="#ffffff"
                emissiveIntensity={isNight ? 1.15 : 0.25}
                roughness={0.25}
                metalness={0.65}
              />
            </mesh>

            {/* Upper Architectural Setback */}
            <mesh position={[0, b.h + 2.2, 0]}>
              <boxGeometry args={[b.halfW * 1.35, 4.4, b.halfD * 1.35]} />
              <meshStandardMaterial color="#0f172a" metalness={0.8} roughness={0.2} />
            </mesh>

            {/* Glowing Rooftop Neon Trim */}
            <mesh position={[0, b.h + 4.5, 0]}>
              <boxGeometry args={[b.halfW * 1.42, 0.24, b.halfD * 1.42]} />
              <meshStandardMaterial
                color={crownColor}
                emissive={crownColor}
                emissiveIntensity={isNight ? 3.2 : 1.0}
              />
            </mesh>
          </group>
        );
      })}

      {/* Iconic Nairobi Landmarks: KICC (Amphitheater + Helipad), Times Tower & GTC Spire */}
      {nairobiMapData.landmarks.map((lm) => (
        <group key={lm.id} position={[lm.x, 0, lm.z]}>
          {/* KICC Iconic Plenary Amphitheater Base */}
          {lm.id === 'kicc' && (
            <mesh position={[11, 4.5, 6]} castShadow receiveShadow>
              <coneGeometry args={[12, 9, 24]} />
              <meshStandardMaterial color="#78350f" roughness={0.5} metalness={0.3} />
            </mesh>
          )}

          <mesh position={[0, lm.height / 2, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[lm.radius * 0.76, lm.radius, lm.height, 28]} />
            <meshPhysicalMaterial
              map={lm.id === 'kicc' ? cyanWinTex : lm.id === 'times-tower' ? amberWinTex : purpleWinTex}
              emissiveMap={lm.id === 'kicc' ? cyanWinTex : lm.id === 'times-tower' ? amberWinTex : purpleWinTex}
              emissive="#ffffff"
              emissiveIntensity={isNight ? 1.1 : 0.3}
              color="#0f172a"
              metalness={0.85}
              roughness={0.16}
              clearcoat={0.9}
            />
          </mesh>

          {/* Helipad / Crown Ring */}
          <mesh position={[0, lm.height + 0.6, 0]}>
            <cylinderGeometry args={[lm.radius * 0.95, lm.radius * 0.85, 0.8, 28]} />
            <meshStandardMaterial color={lm.accent} emissive={lm.accent} emissiveIntensity={3.6} />
          </mesh>

          {/* Communications Spire */}
          <mesh position={[0, lm.height + 6.5, 0]}>
            <cylinderGeometry args={[0.14, 0.35, 11.5, 12]} />
            <meshStandardMaterial color="#f8fafc" emissive={lm.accent} emissiveIntensity={2.6} />
          </mesh>
        </group>
      ))}

      {/* Nairobi Corridor Gantries & Tuning Rings */}
      <group position={[0, 0, -24]}>
        <mesh position={[-9.5, 4.4, 0]}>
          <boxGeometry args={[0.4, 8.8, 0.4]} />
          <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.3} />
        </mesh>
        <mesh position={[9.5, 4.4, 0]}>
          <boxGeometry args={[0.4, 8.8, 0.4]} />
          <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.3} />
        </mesh>
        <mesh position={[0, 7.9, 0]}>
          <boxGeometry args={[19.4, 1.5, 0.28]} />
          <meshStandardMaterial map={uhuruBanner} emissiveMap={uhuruBanner} emissive="#ffffff" emissiveIntensity={isNight ? 1.6 : 0.8} />
        </mesh>
      </group>

      <group position={[-56, 0.08, -22]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[3.4, 4.3, 32]} />
          <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={2.6} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 3.6, 0]}>
          <boxGeometry args={[7.2, 1.3, 0.16]} />
          <meshStandardMaterial map={waiyakiBanner} emissiveMap={waiyakiBanner} emissive="#ffffff" emissiveIntensity={isNight ? 1.4 : 0.7} />
        </mesh>
      </group>

      <group position={[56, 0.08, 22]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[3.4, 4.3, 32]} />
          <meshStandardMaterial color="#f59e0b" emissive="#f59e0b" emissiveIntensity={2.6} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 3.6, 0]}>
          <boxGeometry args={[7.2, 1.3, 0.16]} />
          <meshStandardMaterial map={mombasaBanner} emissiveMap={mombasaBanner} emissive="#ffffff" emissiveIntensity={isNight ? 1.4 : 0.7} />
        </mesh>
      </group>

      {/* Stunt & Expressway Access Ramps */}
      {CITY_RAMPS.map((r, i) => (
        <mesh
          key={i}
          position={[r.x, (r.height ?? 3.2) / 2, r.z]}
          rotation={[0, r.rotation, 0]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[r.width, r.height ?? 3.2, r.length]} />
          <meshStandardMaterial color="#ea580c" emissive="#9a3412" emissiveIntensity={0.45} roughness={0.4} metalness={0.45} />
        </mesh>
      ))}

      {/* Active Mission Checkpoint Beacon */}
      <group position={[checkpoint.x, 0.1, checkpoint.z]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[3.2, 4.2, 32]} />
          <meshStandardMaterial color="#10b981" emissive="#10b981" emissiveIntensity={3.5} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 4.0, 0]}>
          <cylinderGeometry args={[0.3, 0.3, 8.0, 16]} />
          <meshStandardMaterial color="#10b981" emissive="#34d399" emissiveIntensity={3.0} transparent opacity={0.45} />
        </mesh>
      </group>

      {/* Cash Crates */}
      {crates
        .filter((c) => c.respawnTimer <= 0)
        .map((c) => (
          <mesh key={c.id} position={[c.x, 0.7, c.z]} castShadow>
            <boxGeometry args={[1.25, 1.25, 1.25]} />
            <meshStandardMaterial color="#facc15" emissive="#eab308" emissiveIntensity={2.4} metalness={0.6} roughness={0.25} />
          </mesh>
        ))}

      {/* Active Race Gates */}
      {race.active &&
        gateCoords.map(([gx, gz], idx) => {
          const isCurrent = idx === race.gateIndex;
          return (
            <group key={idx} position={[gx, 0.12, gz]}>
              <mesh rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[4.0, 5.2, 32]} />
                <meshStandardMaterial
                  color={isCurrent ? '#38bdf8' : '#64748b'}
                  emissive={isCurrent ? '#38bdf8' : '#1e293b'}
                  emissiveIntensity={isCurrent ? 3.8 : 0.8}
                  side={THREE.DoubleSide}
                />
              </mesh>
            </group>
          );
        })}
    </group>
  );
}
