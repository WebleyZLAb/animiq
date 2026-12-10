// 3D škrinja (three.js): naslikana škrinja (iz Higgsa, isti stil kao dekori) padne na tlo, zatrese se,
// pa iskoči otvorena, uz varnice. Slike su ravne (zatvorena i otvorena), a dubinu
// daju pokret, njihanje i efekti oko njih.

/* eslint-disable react/no-unknown-property -- three.js svojstva (position, args, intensity...) */
import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useLoader } from '@react-three/fiber';
import { texSrc } from './Canvas3D';
import { CHEST_TEX } from './textures';

export type ChestKind = 'drvena' | 'srebrna' | 'zlatna';

export const CHEST_IMG: Record<ChestKind, { zatvorena: number; otvorena: number }> = {
  drvena: { zatvorena: require('../../../assets/ui/skrinja-drvena-zatvorena.webp'), otvorena: require('../../../assets/ui/skrinja-drvena-otvorena.webp') },
  srebrna: { zatvorena: require('../../../assets/ui/skrinja-srebrna-zatvorena.webp'), otvorena: require('../../../assets/ui/skrinja-srebrna-otvorena.webp') },
  zlatna: { zatvorena: require('../../../assets/ui/skrinja-zlatna-zatvorena.webp'), otvorena: require('../../../assets/ui/skrinja-zlatna-otvorena.webp') },
};
// veličina isječka u pikselima i sredina dna (0..1), da zatvorena i otvorena stoje na istom mjestu
const SIZE: Record<string, { w: number; h: number; cx: number }> = {
  'drvena-zatvorena': { w: 467, h: 461, cx: 0.434 },
  'drvena-otvorena': { w: 475, h: 546, cx: 0.422 },
  'srebrna-zatvorena': { w: 483, h: 478, cx: 0.44 },
  'srebrna-otvorena': { w: 492, h: 570, cx: 0.419 },
  'zlatna-zatvorena': { w: 476, h: 460, cx: 0.419 },
  'zlatna-otvorena': { w: 480, h: 567, cx: 0.43 },
};
const GLOW: Record<ChestKind, string> = { drvena: '#FFD27A', srebrna: '#BFE6FF', zlatna: '#FFD54A' };

// vremenska linija animacije (sekunde)
const T_DROP = 0.55;
const T_POP = 1.45; // zatvorena → otvorena (iskoči)
const T_OPEN = 1.85;
export const CHEST_OPEN_AT = T_OPEN; // kad je škrinja otvorena (za prikaz nagrade)

const PX = 2.05 / 480; // jedinica po pikselu isječka
const SPARKS = 46;

// stalni "slučajni" brojevi (render mora biti čist, bez Math.random)
const rnd = (n: number) => {
  const x = Math.sin(n * 12.9898) * 43758.5453;
  return x - Math.floor(x);
};
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const easeOutBounce = (x: number) => {
  const n1 = 7.5625;
  const d1 = 2.75;
  if (x < 1 / d1) return n1 * x * x;
  if (x < 2 / d1) return n1 * (x -= 1.5 / d1) * x + 0.75;
  if (x < 2.5 / d1) return n1 * (x -= 2.25 / d1) * x + 0.9375;
  return n1 * (x -= 2.625 / d1) * x + 0.984375;
};
const easeOutBack = (x: number) => {
  const c1 = 2.2;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};

function Sprite({ tex, k, mat }: { tex: THREE.Texture; k: string; mat: React.RefObject<THREE.MeshBasicMaterial | null> }) {
  const s = SIZE[k];
  const w = s.w * PX;
  const h = s.h * PX;
  return (
    <mesh position={[(0.5 - s.cx) * w, h / 2, 0]}>
      <planeGeometry args={[w, h]} />
      <meshBasicMaterial ref={mat} map={tex} transparent toneMapped={false} depthWrite={false} />
    </mesh>
  );
}

export function ChestScene({ kind, onOpened }: { kind: ChestKind; onOpened?: () => void }) {
  const [closedTex, openTex] = useLoader(THREE.TextureLoader, [texSrc(CHEST_TEX[kind].zatvorena), texSrc(CHEST_TEX[kind].otvorena)]);
  const chest = useRef<THREE.Group>(null);
  const closed = useRef<THREE.MeshBasicMaterial>(null);
  const open = useRef<THREE.MeshBasicMaterial>(null);
  const sparks = useRef<THREE.InstancedMesh>(null);
  const start = useRef<number | null>(null);
  const opened = useRef(false);
  const glow = GLOW[kind];

  // varnice: početni pravac i brzina svake
  const seeds = useMemo(
    () =>
      Array.from({ length: SPARKS }, (_, i) => {
        const a = (i / SPARKS) * Math.PI * 2 + rnd(i * 7 + 1) * 0.4;
        const sp = 0.7 + rnd(i * 7 + 2) * 1.2;
        return { vx: Math.cos(a) * sp, vz: Math.sin(a) * sp * 0.4, vy: 2.4 + rnd(i * 7 + 3) * 2.2, s: 0.035 + rnd(i * 7 + 4) * 0.045, delay: rnd(i * 7 + 5) * 0.25 };
      }),
    [],
  );
  const tmp = useMemo(() => new THREE.Object3D(), []);

  useFrame((state) => {
    const now = state.clock.getElapsedTime();
    if (start.current === null) start.current = now;
    const t = now - start.current;
    const g = chest.current;
    if (!g) return;

    // 1) pad sa odskokom
    const drop = easeOutBounce(clamp01(t / T_DROP));
    g.position.y = (1 - drop) * 3.4;

    // 2) trešenje (sve jače) i spljoštavanje prije otvaranja
    const shake = t > T_DROP && t < T_POP ? clamp01((t - T_DROP) / (T_POP - T_DROP)) : 0;
    const squash = t > T_POP - 0.3 && t < T_POP ? Math.sin(((t - (T_POP - 0.3)) / 0.3) * Math.PI * 0.5) * 0.12 : 0;
    // 3) otvaranje: škrinja "iskoči" (preskok pa smiri se)
    const pop = t >= T_POP ? easeOutBack(clamp01((t - T_POP) / (T_OPEN - T_POP))) : 0;
    const popS = t >= T_POP ? 0.82 + 0.18 * pop : 1;
    g.scale.set(popS * (1 + squash), popS * (1 - squash), 1);
    g.rotation.z = Math.sin(t * 38) * 0.06 * shake;
    // njihanje u prostoru (daje dubinu ravnoj slici)
    g.rotation.y = t > T_POP ? Math.sin((t - T_POP) * 0.9) * 0.16 : (1 - drop) * -0.6;
    g.rotation.x = t > T_POP ? Math.sin((t - T_POP) * 0.7) * 0.04 : 0;

    const isOpen = t >= T_POP;
    if (closed.current) closed.current.opacity = isOpen ? 0 : 1;
    if (open.current) open.current.opacity = isOpen ? 1 : 0;
    if (!opened.current && t >= T_OPEN) {
      opened.current = true;
      onOpened?.();
    }


    // varnice izlete iz škrinje i padaju
    const sm = sparks.current;
    if (sm) {
      seeds.forEach((s, i) => {
        const st = t - T_POP - s.delay;
        if (st <= 0) {
          tmp.position.set(0, -50, 0);
          tmp.scale.setScalar(0.0001);
        } else {
          const life = st % 2.2; // ponavljaju se, kao da škrinja i dalje sija
          tmp.position.set(s.vx * life, 1.3 + s.vy * life - 2.4 * life * life, 0.3 + s.vz * life);
          tmp.scale.setScalar(s.s * Math.max(0, 1 - life / 2.2) * 2);
          tmp.rotation.set(life * 4, life * 3, 0);
        }
        tmp.updateMatrix();
        sm.setMatrixAt(i, tmp.matrix);
      });
      sm.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <>
      {/* sjenka na tlu */}
      <mesh position={[0, 0.02, -0.05]} scale={[1, 0.22, 1]}>
        <circleGeometry args={[1.15, 32]} />
        <meshBasicMaterial color="#000" transparent opacity={0.3} depthWrite={false} />
      </mesh>

      <group ref={chest}>
        <Sprite tex={closedTex} k={`${kind}-zatvorena`} mat={closed} />
        <Sprite tex={openTex} k={`${kind}-otvorena`} mat={open} />
      </group>

      {/* varnice */}
      <instancedMesh ref={sparks} args={[undefined, undefined, SPARKS]}>
        <octahedronGeometry args={[1, 0]} />
        <meshBasicMaterial color={glow} toneMapped={false} />
      </instancedMesh>
    </>
  );
}
