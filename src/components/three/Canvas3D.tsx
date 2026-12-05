// 3D platno na telefonu: React Three Fiber preko expo-gl.
export { Canvas } from '@react-three/fiber/native';

/** Izvor slike za TextureLoader: na telefonu r3f/native sam učita require() modul. */
export const texSrc = (mod: unknown) => mod as string;
