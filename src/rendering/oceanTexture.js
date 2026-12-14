import * as THREE from 'three';

/**
 * Gera um mapa normal procedural contínuo (256x256) para o shader Water do Three.js.
 * Evita dependência de imagens externas e garante animação realista de ondas.
 */
export function createProceduralWaterNormals(size = 256) {
  const data = new Uint8Array(size * size * 4);
  const twoPi = Math.PI * 2;

  const heightAt = (u, v) => {
    const a = Math.sin(u * twoPi * 3 + v * twoPi * 2) * 0.35;
    const b = Math.cos(u * twoPi * 5 - v * twoPi * 4) * 0.25;
    const c = Math.sin(u * twoPi * 9 + v * twoPi * 7) * 0.12;
    const d = Math.cos(u * twoPi * 13 - v * twoPi * 11) * 0.08;
    return a + b + c + d;
  };

  const eps = 1 / size;
  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const dx = (heightAt(u + eps, v) - heightAt(u - eps, v)) * 2.2;
      const dy = (heightAt(u, v + eps) - heightAt(u, v - eps)) * 2.2;

      const nx = -dx;
      const ny = -dy;
      const nz = 1.0;
      const len = Math.hypot(nx, ny, nz) || 1;

      const idx = (y * size + x) * 4;
      data[idx] = Math.round(((nx / len) * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.round(((ny / len) * 0.5 + 0.5) * 255);
      data[idx + 2] = Math.round(((nz / len) * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }

  const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.needsUpdate = true;
  return texture;
}
