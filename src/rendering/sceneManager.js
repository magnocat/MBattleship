import * as THREE from 'three';
import { buildProceduralBiome } from './proceduralWorld.js';
import { coordToRowCol } from '../core/battleshipEngine.js';

const CELL_SIZE = 1.1;
const ALLY_Z_OFFSET = 7.0;
const ENEMY_Z_OFFSET = -7.0;

/**
 * Gerenciador da cena 3D (oceano animado, iluminação, bioma e frotas).
 */
export class SceneManager {
  /**
   * @param {HTMLElement} container
   */
  constructor(container) {
    this.container = container;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(48, 16 / 9, 0.1, 140);
    this.defaultCameraPos = new THREE.Vector3(0, 14.5, 18.5);
    this.defaultLookAt = new THREE.Vector3(0, 0, 0);
    this.camera.position.copy(this.defaultCameraPos);
    this.camera.lookAt(this.defaultLookAt);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = false;
    container.appendChild(this.renderer.domElement);

    this.ambientLight = new THREE.AmbientLight(0xffffff, 0.9);
    this.sunLight = new THREE.DirectionalLight(0xfff4d6, 1.4);
    this.sunLight.position.set(12, 22, 10);
    this.scene.add(this.ambientLight, this.sunLight);

    this.biomeGroup = null;
    this.lightningLight = null;
    this.waveAmplitude = 0.14;
    this.lightMode = false;
    this.oceanMesh = null;
    this.oceanBaseY = null;
    this.shipsGroup = new THREE.Group();
    this.effectsGroup = new THREE.Group();
    this.scene.add(this.shipsGroup, this.effectsGroup);

    this.shipMeshes = new Map(); // key: `${side}:${shipId}` -> THREE.Group
    this.clock = new THREE.Clock();
    this.isDisposed = false;
    this.cinematicLock = false;

    this._buildOcean(false);
    this.applyBiome('calm_sea', 1337);
    this._handleResize();
    window.addEventListener('resize', () => this._handleResize());
    this._animate();
  }

  _buildOcean(lightMode) {
    if (this.oceanMesh) {
      this.scene.remove(this.oceanMesh);
      this.oceanMesh.geometry.dispose();
      this.oceanMesh.material.dispose();
    }
    const segs = lightMode ? 24 : 56;
    const geo = new THREE.PlaneGeometry(80, 80, segs, segs);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshStandardMaterial({
      color: 0x0a6e9e,
      roughness: 0.35,
      metalness: 0.15,
      flatShading: true,
    });
    this.oceanMesh = new THREE.Mesh(geo, mat);
    this.oceanBaseY = new Float32Array(geo.attributes.position.count);
    this.scene.add(this.oceanMesh);
  }

  setLightMode(enabled) {
    this.lightMode = Boolean(enabled);
    this.renderer.setPixelRatio(this.lightMode ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this._buildOcean(this.lightMode);
  }

  applyBiome(biomeId, seed) {
    if (this.biomeGroup) {
      this.scene.remove(this.biomeGroup);
    }
    const { group, preset, lightningLight } = buildProceduralBiome(biomeId, seed, this.lightMode);
    this.biomeGroup = group;
    this.lightningLight = lightningLight;
    this.waveAmplitude = preset.waveAmplitude;
    this.scene.add(group);
    this.scene.background = new THREE.Color(preset.skyColor);
    this.scene.fog = new THREE.FogExp2(preset.fogColor, 0.018);
    this.ambientLight.intensity = preset.ambientIntensity;
    this.sunLight.color.setHex(preset.sunColor);
    this.sunLight.intensity = preset.sunIntensity;
    if (this.oceanMesh) {
      this.oceanMesh.material.color.setHex(preset.waterColor);
    }
  }

  /**
   * Converte coordenada (A1..J10) e lado ('player'|'enemy') para posição 3D no oceano.
   */
  coordToWorld(side, coord) {
    const rc = coordToRowCol(coord);
    if (!rc) return new THREE.Vector3(0, 0.2, 0);
    const x = (rc.col - 4.5) * CELL_SIZE;
    const zBase = side === 'player' ? ALLY_Z_OFFSET : ENEMY_Z_OFFSET;
    const z = zBase + (rc.row - 4.5) * CELL_SIZE;
    return new THREE.Vector3(x, 0.25, z);
  }

  resetCamera() {
    this.camera.position.copy(this.defaultCameraPos);
    this.camera.lookAt(this.defaultLookAt);
  }

  _handleResize() {
    if (!this.container || this.isDisposed) return;
    const w = Math.max(300, this.container.clientWidth || 640);
    const h = Math.max(240, this.container.clientHeight || 420);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  _animate() {
    if (this.isDisposed) return;
    requestAnimationFrame(() => this._animate());

    const t = this.clock.getElapsedTime();
    if (this.oceanMesh && !this.lightMode) {
      const pos = this.oceanMesh.geometry.attributes.position;
      for (let i = 0; i < pos.count; i += 1) {
        const x = pos.getX(i);
        const z = pos.getZ(i);
        const y =
          Math.sin(x * 0.35 + t * 1.4) * this.waveAmplitude +
          Math.cos(z * 0.3 + t * 1.1) * (this.waveAmplitude * 0.7);
        pos.setY(i, y);
      }
      pos.needsUpdate = true;
    }

    if (this.lightningLight) {
      this.lightningLight.intensity = Math.sin(t * 7.3) > 0.985 ? 8.0 : 0;
    }

    // Flutuação suave dos navios não afundados
    for (const mesh of this.shipMeshes.values()) {
      if (!mesh.userData.sunk) {
        mesh.position.y = 0.2 + Math.sin(t * 1.6 + mesh.position.x) * 0.06;
        mesh.rotation.z = Math.sin(t * 1.2 + mesh.position.z) * 0.025;
      }
    }

    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.isDisposed = true;
    this.renderer.dispose();
  }
}
