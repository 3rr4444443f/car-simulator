import type { SkidMark } from '../types/game';

interface Props {
  marks: SkidMark[];
}

export function SkidMarks({ marks }: Props) {
  return (
    <group>
      {marks.map((m, i) => {
        const cos = Math.cos(m.rotation);
        const sin = Math.sin(m.rotation);
        const trackOffset = 0.85;
        const leftX = m.x + cos * trackOffset;
        const leftZ = m.z - sin * trackOffset;
        const rightX = m.x - cos * trackOffset;
        const rightZ = m.z + sin * trackOffset;
        return (
          <group key={i}>
            <mesh position={[leftX, 0.015, leftZ]} rotation={[-Math.PI / 2, 0, m.rotation]}>
              <planeGeometry args={[0.28, 0.65]} />
              <meshBasicMaterial color="#09090b" transparent opacity={0.55} />
            </mesh>
            <mesh position={[rightX, 0.015, rightZ]} rotation={[-Math.PI / 2, 0, m.rotation]}>
              <planeGeometry args={[0.28, 0.65]} />
              <meshBasicMaterial color="#09090b" transparent opacity={0.55} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}
