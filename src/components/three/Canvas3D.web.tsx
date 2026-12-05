// 3D platno na webu: obični React Three Fiber (WebGL canvas u DOM-u).
import { Asset } from 'expo-asset';
export { Canvas } from '@react-three/fiber';

/** Izvor slike za TextureLoader: na webu adresa slike iz require() modula. */
export const texSrc = (mod: unknown) => Asset.fromModule(mod as number).uri;
