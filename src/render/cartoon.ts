import { DataTexture, MeshToonMaterial, NearestFilter, RedFormat, UnsignedByteType } from 'three';
import type { MeshToonMaterialParameters } from 'three';

// El HUD y los modelos comparten el código cromático de los cuatro enemigos.
export const zombieColors = { comun: 0x90d253, corredor: 0xff8a66, bruto: 0xbd4f9d, lanzador: 0x74aa93, hinchado: 0xd5a650 } as const;
export const colorSwatch = (kind: keyof typeof zombieColors) => '#' + zombieColors[kind].toString(16).padStart(6, '0');

// Cuatro tonos de tinta originales, compartidos, sin texturas externas ni pase de postprocesado.
export const cartoonRamp = new DataTexture(new Uint8Array([57, 123, 194, 255]), 4, 1, RedFormat, UnsignedByteType);
cartoonRamp.name = 'Última Señal · tinta de cuatro tonos';
cartoonRamp.minFilter = cartoonRamp.magFilter = NearestFilter;
cartoonRamp.generateMipmaps = false;
cartoonRamp.needsUpdate = true;

export function inkMaterial(options: MeshToonMaterialParameters = {}) {
  return new MeshToonMaterial({ ...options, gradientMap: cartoonRamp });
}
