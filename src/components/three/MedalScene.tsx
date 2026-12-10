// 3D medalja novog nivoa (three.js): naslikana medalja padne odozgo vrteći se kao novčić, uspori,
// lupi na mjesto (kratko se spljošti), rasprsnu se zlatne varnice i bljesne meki sjaj iza nje.
// Poslije se samo lagano njiše. Broj nivoa se crta preko scene (React Native), kad medalja sjedne.

/* eslint-disable react/no-unknown-property -- three.js svojstva (position, args, intensity...) */
import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useLoader } from '@react-three/fiber';
import { texSrc } from './Canvas3D';
import { MEDAL_TEX } from './textures';

const T_LAND = 1.1; // kad medalja sjedne
const SPIN = Math.PI * 4; // dva okreta u padu
export const MEDAL_SIZE = 2.7; // jedinice; kamera na z=5.2, fov 36 → vidi se visina ~3.38
const SPARKS = 44;

const rnd = (n: number) => {
  const x = Math.sin(n * 12.9898) * 43758.5453;
  return x - Math.floor(x);
};
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const easeOutCubic = (x: number) => 1 - Math.pow(1 - x, 3);

/** meki topli sjaj (radijalni prelaz), napravljen u kodu */
function useGlowTexture() {
  return useMemo(() => {
    const N = 128;
    const data = new Uint8Array(N * N * 4);
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        const d = Math.hypot(x - N / 2 + 0.5, y - N / 2 + 0.5) / (N / 2);
        const a = Math.pow(clamp01(1 - d), 2.2);
        const i = (y * N + x) * 4;
        data[i] = 255;
        data[i + 1] = 214;
        data[i + 2] = 120;
        data[i + 3] = Math.round(a * 255);
      }
    }
    const tex = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
    tex.needsUpdate = true;
    return tex;
  }, []);
}

export function MedalScene({ onLanded }: { onLanded?: () => void }) {
  const [tex] = useLoader(THREE.TextureLoader, [texSrc(MEDAL_TEX)]);
  const glowTex = useGlowTexture();
  const medal = useRef<THREE.Group>(null);
  const glow = useRef<THREE.MeshBasicMaterial>(null);
  const glowMesh = useRef<THREE.Mesh>(null);
  const sparks = useRef<THREE.InstancedMesh>(null);
  const start = useRef<number | null>(null);
  const landed = useRef(false);
  const tmp = useMemo(() => new THREE.Object3D(), []);
  const seeds = useMemo(
    () =>
      Array.from({ length: SPARKS }, (_, i) => {
        const a = (i / SPARKS) * Math.PI * 2 + rnd(i * 5 + 1) * 0.5;
        const sp = 1.2 + rnd(i * 5 + 2) * 1.6;
        return { vx: Math.cos(a) * sp, vy: Math.sin(a) * sp + 1.2, vz: (rnd(i * 5 + 3) - 0.5) * 1.2, s: 0.04 + rnd(i * 5 + 4) * 0.05, d: rnd(i * 5 + 5) * 0.12 };
      }),
    [],
  );

  useFrame((state) => {
    const now = state.clock.getElapsedTime();
    if (start.current === null) start.current = now;
    const t = now - start.current;
    const g = medal.current;
    if (!g) return;

    // pad uz okretanje koje se usporava
    const k = easeOutCubic(clamp01(t / T_LAND));
    g.position.y = (1 - k) * 4.2;
    const after = t - T_LAND;
    // poslije: blago njihanje i lebdenje
    g.rotation.y = t < T_LAND ? (1 - k) * SPIN : Math.sin(after * 0.9) * 0.07;
    // udarac: kratko spljoštenje pa nazad
    const thump = after > 0 && after < 0.32 ? Math.sin((after / 0.32) * Math.PI) : 0;
    const s = 0.55 + 0.45 * k;
    g.scale.set(s * (1 + thump * 0.08), s * (1 - thump * 0.08), 1);

    if (!landed.current && t >= T_LAND) {
      landed.current = true;
      onLanded?.();
    }

    // sjaj: bljesne pri udarcu, pa diše
    if (glow.current && glowMesh.current) {
      const flash = after > 0 ? Math.max(0, 1 - after / 0.6) : 0;
      const breathe = after > 0 ? 0.5 + Math.sin(after * 1.6) * 0.08 : 0;
      glow.current.opacity = Math.min(1, breathe + flash * 0.6);
      const gs = after > 0 ? 1 + flash * 0.35 : 0.001;
      glowMesh.current.scale.set(gs, gs, 1);
    }

    // varnice: jedan prasak iz sredine medalje
    const sm = sparks.current;
    if (sm) {
      seeds.forEach((sd, i) => {
        const st = after - sd.d;
        if (st <= 0 || st > 1.6) {
          tmp.position.set(0, -50, 0);
          tmp.scale.setScalar(0.0001);
        } else {
          tmp.position.set(sd.vx * st, sd.vy * st - 2.2 * st * st, 0.4 + sd.vz * st);
          tmp.scale.setScalar(sd.s * (1 - st / 1.6) * 2);
          tmp.rotation.set(st * 5, st * 4, st * 3);
        }
        tmp.updateMatrix();
        sm.setMatrixAt(i, tmp.matrix);
      });
      sm.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <>
      <mesh ref={glowMesh} position={[0, 0.1, -0.3]}>
        <planeGeometry args={[MEDAL_SIZE * 1.9, MEDAL_SIZE * 1.9]} />
        <meshBasicMaterial ref={glow} map={glowTex} transparent opacity={0} depthWrite={false} toneMapped={false} blending={THREE.AdditiveBlending} />
      </mesh>
      <group ref={medal}>
        <mesh>
          <planeGeometry args={[MEDAL_SIZE, MEDAL_SIZE]} />
          <meshBasicMaterial map={tex} transparent side={THREE.DoubleSide} toneMapped={false} depthWrite={false} />
        </mesh>
      </group>
      <instancedMesh ref={sparks} args={[undefined, undefined, SPARKS]}>
        <octahedronGeometry args={[1, 0]} />
        <meshBasicMaterial color="#FFD54A" toneMapped={false} />
      </instancedMesh>
    </>
  );
}
