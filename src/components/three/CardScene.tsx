// 3D otkrivanje nove karte (three.js): karta doleti vrteći se poleđinom naprijed, zastane i zasija
// u boji rijetkosti, pa se okrene na lice uz varnice.

/* eslint-disable react/no-unknown-property -- three.js svojstva (position, args, intensity...) */
import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useLoader } from '@react-three/fiber';
import { texSrc } from './Canvas3D';
import { PORTRAIT_IMG } from '../Portret';
import { CARD_BACK, CARD_FRAME } from '../ui';
import { useSettings } from '../../state/settings';
import { CARDS, RARITY_COLOR } from '../../game/display';

const T_FLY = 0.8;
const T_HOLD = 1.45;
const T_FLIP = 2.0;
export const CARD_FLIP_AT = T_FLIP;

const CW = 1.48; // širina karte (odnos kao poleđina, 0.74)
const CH = 2.0;
const SPARKS = 40;

// natpis rijetkosti na karti (slika, jer 3D nema tekst): latinica i ćirilica, prati podešeno pismo
const RARITY_TAG = {
  obicna: { lat: require('../../../assets/ui/rijetkost/obicna-lat.webp'), cyr: require('../../../assets/ui/rijetkost/obicna-cyr.webp') },
  rijetka: { lat: require('../../../assets/ui/rijetkost/rijetka-lat.webp'), cyr: require('../../../assets/ui/rijetkost/rijetka-cyr.webp') },
  epska: { lat: require('../../../assets/ui/rijetkost/epska-lat.webp'), cyr: require('../../../assets/ui/rijetkost/epska-cyr.webp') },
  legendarna: { lat: require('../../../assets/ui/rijetkost/legendarna-lat.webp'), cyr: require('../../../assets/ui/rijetkost/legendarna-cyr.webp') },
};
const PARCHMENT = require('../../../assets/ui/tex-pergament-ravno.webp');

// stalni "slučajni" brojevi (render mora biti čist, bez Math.random)
const rnd = (n: number) => {
  const x = Math.sin(n * 12.9898) * 43758.5453;
  return x - Math.floor(x);
};
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const easeOutCubic = (x: number) => 1 - Math.pow(1 - x, 3);
const easeOutBack = (x: number) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};

export function CardScene({ id, onRevealed }: { id: string; onRevealed?: () => void }) {
  const card = CARDS[id];
  const rarity = card.rijetkost;
  const color = RARITY_COLOR[rarity];
  const legendary = rarity === 'legendarna';
  const pismo = useSettings((st) => st.pismo);
  const [portrait, back, frame, tag, parchment] = useLoader(THREE.TextureLoader, [
    texSrc(PORTRAIT_IMG[id]),
    texSrc(CARD_BACK[rarity]),
    texSrc(CARD_FRAME[rarity]),
    texSrc(RARITY_TAG[rarity][pismo === 'cyr' ? 'cyr' : 'lat']),
    texSrc(PARCHMENT),
  ]);

  const group = useRef<THREE.Group>(null);
  const glow = useRef<THREE.PointLight>(null);
  const sparks = useRef<THREE.InstancedMesh>(null);
  const start = useRef<number | null>(null);
  const revealed = useRef(false);
  const tmp = useMemo(() => new THREE.Object3D(), []);
  const seeds = useMemo(
    () =>
      Array.from({ length: SPARKS }, (_, i) => {
        const a = (i / SPARKS) * Math.PI * 2 + rnd(i * 7 + 1) * 0.3;
        return { dx: Math.cos(a), dy: Math.sin(a), sp: 1.4 + rnd(i * 7 + 2) * 1.6, s: 0.03 + rnd(i * 7 + 3) * 0.04 };
      }),
    [],
  );

  useFrame((state) => {
    const now = state.clock.getElapsedTime();
    if (start.current === null) start.current = now;
    const t = now - start.current;
    const g = group.current;
    if (!g) return;

    // 1) doleti iz daljine vrteći se (završi okrenuta poleđinom)
    const fly = easeOutCubic(clamp01(t / T_FLY));
    g.position.set(0, (1 - fly) * 1.2, -7 * (1 - fly));
    let rotY = Math.PI + (1 - fly) * Math.PI * 4;

    // 2) zastane i lagano se njiše, svjetlo raste
    const hold = clamp01((t - T_FLY) / (T_HOLD - T_FLY));
    g.position.y += Math.sin(t * 6) * 0.03 * hold;

    // 3) okrene se na lice
    const flip = easeOutBack(clamp01((t - T_HOLD) / (T_FLIP - T_HOLD)));
    rotY -= Math.PI * flip;
    if (t > T_FLIP) rotY += Math.sin((t - T_FLIP) * 1.1) * 0.12; // mirno lebdenje
    g.rotation.y = rotY;
    g.rotation.z = (1 - fly) * 0.4;
    const pop = t > T_HOLD && t < T_FLIP + 0.3 ? Math.sin(clamp01((t - T_HOLD) / (T_FLIP + 0.3 - T_HOLD)) * Math.PI) * 0.12 : 0;
    g.scale.setScalar(1 + pop);

    if (!revealed.current && t >= T_FLIP) {
      revealed.current = true;
      onRevealed?.();
    }

    const flash = t > T_FLIP - 0.2 ? Math.max(0, 1 - (t - (T_FLIP - 0.2)) / 1.0) : 0;
    if (glow.current) glow.current.intensity = (hold * 1.2 + flash * 4) * 3;

    const sm = sparks.current;
    if (sm) {
      seeds.forEach((s, i) => {
        const st = t - T_FLIP + 0.15;
        if (st <= 0) {
          tmp.position.set(0, -50, 0);
          tmp.scale.setScalar(0.0001);
        } else {
          const life = st % 2.4;
          const r = s.sp * life;
          tmp.position.set(s.dx * r * 1.1, s.dy * r * 1.1 - 0.5 * life * life, 0.3);
          tmp.scale.setScalar(s.s * Math.max(0, 1 - life / 2.4) * 2);
          tmp.rotation.set(life * 3, life * 4, 0);
        }
        tmp.updateMatrix();
        sm.setMatrixAt(i, tmp.matrix);
      });
      sm.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <>
      <ambientLight intensity={0.9} />
      <directionalLight position={[2, 3, 5]} intensity={0.8} />
      <pointLight ref={glow} position={[0, 0, 1.5]} color={color} intensity={0} distance={6} />

      <group ref={group}>
        {/* lice: pergament, slika, natpis rijetkosti i preko svega okvir rijetkosti (isti kao u Albumu) */}
        <mesh>
          <planeGeometry args={[CW * 0.9, CH * 0.92]} />
          <meshBasicMaterial map={parchment} toneMapped={false} />
        </mesh>
        <mesh position={[0, 0.2, 0.004]}>
          <planeGeometry args={[CW * 0.74, CW * 0.74]} />
          <meshBasicMaterial map={portrait} toneMapped={false} />
        </mesh>
        {/* natpis na sredini prostora između slike (dno -0.35) i unutrašnje ivice okvira (-0.74) */}
        <mesh position={[0, -0.535, 0.006]}>
          <planeGeometry args={[CW * 0.74, CW * 0.74 * (110 / 640)]} />
          <meshBasicMaterial map={tag} transparent toneMapped={false} />
        </mesh>
        <mesh position={[0, 0, 0.01]}>
          <planeGeometry args={[CW, CH]} />
          <meshBasicMaterial map={frame} transparent toneMapped={false} />
        </mesh>
        {/* poleđina */}
        <mesh rotation={[0, Math.PI, 0]} position={[0, 0, -0.004]}>
          <planeGeometry args={[CW, CH]} />
          <meshBasicMaterial map={back} toneMapped={false} />
        </mesh>
      </group>

      <instancedMesh ref={sparks} args={[undefined, undefined, SPARKS]}>
        <octahedronGeometry args={[1, 0]} />
        <meshBasicMaterial color={legendary ? '#FFE27A' : color} />
      </instancedMesh>
    </>
  );
}
