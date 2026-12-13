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
        cy: road.elevated ? 9.5 : 0.03,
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

export function CityWorld({ buildings, checkpoint, isNight, crates, race, activeTrack, weather }: Props) {
  const roadSegments = useMemo(() => buildRoadSegments(), []);
  const { map, bumpMap } = useMemo(() => createAsphaltTextures(), []);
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
      map.dispose();
      bumpMap.dispose();
      waiyakiBanner.dispose();
      mombasaBanner.dispose();
      uhuruBanner.dispose();
    };
  }, [map, bumpMap, waiyakiBanner, mombasaBanner, uhuruBanner]);

  const gateCoords: [number, number][] = useMemo(() => {
    const t = activeTrack ?? RACE_TRACKS[0];
    return t.gates;
  }, [activeTrack]);

  return (
    <group>
      {/* Ground Plane */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
        <planeGeometry args={[420, 420]} />
        <meshStandardMaterial
          map={map}
          bumpMap={bumpMap}
          bumpScale={0.08}
          color={isNight ? '#161b26' : '#334155'}
          roughness={weather === 'Rain' || weather === 'Thunderstorms' ? 0.16 : isNight ? 0.52 : 0.78}
          metalness={isNight ? 0.28 : 0.1}
        />
      </mesh>

      {/* Real Nairobi CBD Street Ribbons & Elevated Expressway Viaduct */}
      {roadSegments.map((seg) => (
        <group key={seg.key} position={[seg.cx, seg.cy, seg.cz]} rotation={[0, seg.yaw, 0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[seg.width, seg.length]} />
            <meshStandardMaterial
              map={map}
              bumpMap={bumpMap}
              bumpScale={0.05}
              color={seg.elevated ? '#1e293b' : '#27272a'}
              roughness={weather === 'Rain' || weather === 'Thunderstorms' ? 0.14 : isNight ? 0.44 : 0.72}
              metalness={seg.elevated ? 0.35 : 0.15}
            />
          </mesh>

          {/* Centerline cyber guide strip */}
          <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.24, seg.length * 0.96]} />
            <meshStandardMaterial
              color={seg.elevated ? '#38bdf8' : '#facc15'}
              emissive={seg.elevated ? '#0ea5e9' : '#eab308'}
              emissiveIntensity={isNight ? 2.4 : 1.1}
            />
          </mesh>

          {/* Viaduct support pillars under elevated Nairobi Expressway */}
          {seg.elevated && (
            <group position={[0, -seg.cy / 2, 0]}>
              <mesh position={[-seg.width * 0.36, 0, 0]}>
                <boxGeometry args={[0.9, seg.cy, 0.9]} />
                <meshStandardMaterial color="#334155" metalness={0.5} roughness={0.5} />
              </mesh>
              <mesh position={[seg.width * 0.36, 0, 0]}>
                <boxGeometry args={[0.9, seg.cy, 0.9]} />
                <meshStandardMaterial color="#334155" metalness={0.5} roughness={0.5} />
              </mesh>
            </group>
          )}
        </group>
      ))}

      {/* Nairobi CBD Skyscrapers & Blocks */}
      {buildings.map((b, i) => (
        <group key={i} position={[b.x, 0, b.z]}>
          <mesh position={[0, b.h / 2, 0]} castShadow receiveShadow>
            <boxGeometry args={[b.halfW * 2, b.h, b.halfD * 2]} />
            <meshStandardMaterial
              color={b.color}
              roughness={0.45}
              metalness={0.45}
              emissive={isNight ? b.color : '#000000'}
              emissiveIntensity={isNight ? 0.18 : 0}
            />
          </mesh>
          {isNight && (
            <mesh position={[0, b.h + 0.25, 0]}>
              <boxGeometry args={[b.halfW * 1.6, 0.14, b.halfD * 1.6]} />
              <meshStandardMaterial color="#38bdf8" emissive="#0ea5e9" emissiveIntensity={2.6} />
            </mesh>
          )}
        </group>
      ))}

      {/* Iconic Nairobi Landmarks: KICC, Times Tower & GTC Spire */}
      {nairobiMapData.landmarks.map((lm) => (
        <group key={lm.id} position={[lm.x, 0, lm.z]}>
          <mesh position={[0, lm.height / 2, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[lm.radius * 0.72, lm.radius, lm.height, 24]} />
            <meshPhysicalMaterial
              color="#0f172a"
              metalness={0.82}
              roughness={0.18}
              clearcoat={0.8}
            />
          </mesh>
          {/* Neon Crown Beacon */}
          <mesh position={[0, lm.height + 0.8, 0]}>
            <cylinderGeometry args={[lm.radius * 0.82, lm.radius * 0.82, 0.65, 24]} />
            <meshStandardMaterial
              color={lm.accent}
              emissive={lm.accent}
              emissiveIntensity={3.5}
            />
          </mesh>
          {/* Spire Mast */}
          <mesh position={[0, lm.height + 5.5, 0]}>
            <cylinderGeometry args={[0.14, 0.32, 9.5, 12]} />
            <meshStandardMaterial color="#e2e8f0" emissive={lm.accent} emissiveIntensity={2.2} />
          </mesh>
        </group>
      ))}

      {/* Nairobi Corridor Gantries & Tuning Ring */}
      <group position={[0, 0, -34]}>
        <mesh position={[-8.2, 4.2, 0]}>
          <boxGeometry args={[0.35, 8.4, 0.35]} />
          <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.3} />
        </mesh>
        <mesh position={[8.2, 4.2, 0]}>
          <boxGeometry args={[0.35, 8.4, 0.35]} />
          <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.3} />
        </mesh>
        <mesh position={[0, 7.6, 0]}>
          <boxGeometry args={[16.8, 1.4, 0.25]} />
          <meshStandardMaterial map={uhuruBanner} emissiveMap={uhuruBanner} emissive="#ffffff" emissiveIntensity={isNight ? 1.5 : 0.7} />
        </mesh>
      </group>

      <group position={[-26, 0.04, -22]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[3.4, 4.3, 32]} />
          <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={2.6} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 3.6, 0]}>
          <boxGeometry args={[7.2, 1.3, 0.16]} />
          <meshStandardMaterial map={waiyakiBanner} emissiveMap={waiyakiBanner} emissive="#ffffff" emissiveIntensity={isNight ? 1.4 : 0.7} />
        </mesh>
      </group>

      <group position={[26, 0.04, 26]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[3.4, 4.3, 32]} />
          <meshStandardMaterial color="#f59e0b" emissive="#f59e0b" emissiveIntensity={2.6} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 3.6, 0]}>
          <boxGeometry args={[7.2, 1.3, 0.16]} />
          <meshStandardMaterial map={mombasaBanner} emissiveMap={mombasaBanner} emissive="#ffffff" emissiveIntensity={isNight ? 1.4 : 0.7} />
        </mesh>
      </group>

      {/* Stunt Ramps */}
      {CITY_RAMPS.map((r, i) => (
        <mesh
          key={i}
          position={[r.x, (r.height ?? 3.2) / 2, r.z]}
          rotation={[0, r.rotation, 0]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[r.width, r.height ?? 3.2, r.length]} />
          <meshStandardMaterial color="#ea580c" roughness={0.45} metalness={0.35} />
        </mesh>
      ))}

      {/* Active Mission Checkpoint Beacon */}
      <group position={[checkpoint.x, 0.06, checkpoint.z]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[2.8, 3.7, 32]} />
          <meshStandardMaterial color="#10b981" emissive="#10b981" emissiveIntensity={3.2} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 2.2, 0]}>
          <cylinderGeometry args={[0.25, 0.25, 4.4, 16]} />
          <meshStandardMaterial color="#10b981" emissive="#34d399" emissiveIntensity={2.8} transparent opacity={0.45} />
        </mesh>
      </group>

      {/* Cash Crates */}
      {crates
        .filter((c) => c.respawnTimer <= 0)
        .map((c) => (
          <mesh key={c.id} position={[c.x, 0.65, c.z]} castShadow>
            <boxGeometry args={[1.2, 1.2, 1.2]} />
            <meshStandardMaterial color="#facc15" emissive="#eab308" emissiveIntensity={2.2} metalness={0.6} roughness={0.25} />
          </mesh>
        ))}

      {/* Active Race Gates */}
      {race.active &&
        gateCoords.map(([gx, gz], idx) => {
          const isCurrent = idx === race.gateIndex;
          return (
            <group key={idx} position={[gx, 0.08, gz]}>
              <mesh rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[3.6, 4.6, 32]} />
                <meshStandardMaterial
                  color={isCurrent ? '#38bdf8' : '#64748b'}
                  emissive={isCurrent ? '#38bdf8' : '#1e293b'}
                  emissiveIntensity={isCurrent ? 3.5 : 0.8}
                  side={THREE.DoubleSide}
                />
              </mesh>
            </group>
          );
        })}
    </group>
  );
}

