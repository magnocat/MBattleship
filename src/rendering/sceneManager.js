import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Water } from 'three/examples/jsm/objects/Water.js';
import { buildProceduralBiome } from './proceduralWorld.js';
import { createProceduralWaterNormals } from './oceanTexture.js';
import { getLocalSolarState } from './weatherService.js';
import { coordToRowCol } from '../core/battleshipEngine.js';

const CELL_SIZE = 1.1;
const ALLY_Z_OFFSET = 7.0;
const ENEMY_Z_OFFSET = -7.0;

/**
 * Gerenciador da cena 3D com Water shader animado, OrbitControls,
 * grid tático transparente, ciclo solar em tempo real e partículas climáticas.
 */
export class SceneManager {
  constructor(container) {
    this.container = container;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(46, 16 / 9, 0.1, 200);
    this.defaultCameraPos = new THREE.Vector3(0, 15.5, 19.5);
    this.defaultLookAt = new THREE.Vector3(0, 0, 0);
    this.camera.position.copy(this.defaultCameraPos);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.85;
    container.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.maxPolarAngle = Math.PI * 0.46;
    this.controls.minDistance = 7;
    this.controls.maxDistance = 42;
    this.controls.target.copy(this.defaultLookAt);

    this.ambientLight = new THREE.AmbientLight(0xffffff, 0.9);
    this.sunLight = new THREE.DirectionalLight(0xfff4d6, 1.5);
    this.sunLight.position.set(14, 24, -18);
    this.scene.add(this.ambientLight, this.sunLight);

    // Disco solar / lunar visível no céu
    this.sunSphere = new THREE.Mesh(
      new THREE.SphereGeometry(2.2, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xfffbeb })
    );
    this.scene.add(this.sunSphere);

    this.biomeGroup = null;
    this.lightningLight = null;
    this.weatherGroup = new THREE.Group();
    this.weatherMode = 'clear';
    this.waveSpeed = 1.0;
    this.lightMode = false;
    this.water = null;
    this.waterNormals = createProceduralWaterNormals(256);

    this.shipsGroup = new THREE.Group();
    this.effectsGroup = new THREE.Group();
    this.gridsGroup = new THREE.Group();
    this.scene.add(this.shipsGroup, this.effectsGroup, this.gridsGroup, this.weatherGroup);

    this.shipMeshes = new Map();
    this.clock = new THREE.Clock();
    this.isDisposed = false;
    this.currentBiome = 'realtime';
    this.lastSolarCheck = 0;

    this._buildWater(false);
    this._buildTacticalGrids();
    this.applyBiome('realtime', 1337);
    this._handleResize();
    window.addEventListener('resize', () => this._handleResize());
    this._animate();
  }

  _buildWater(lightMode) {
    if (this.water) {
      this.scene.remove(this.water);
      this.water.geometry.dispose();
    }
    const geo = new THREE.PlaneGeometry(180, 180, lightMode ? 1 : 32, lightMode ? 1 : 32);
    this.water = new Water(geo, {
      textureWidth: lightMode ? 256 : 512,
      textureHeight: lightMode ? 256 : 512,
      waterNormals: this.waterNormals,
      sunDirection: this.sunLight.position.clone().normalize(),
      sunColor: 0xffffff,
      waterColor: 0x076591,
      distortionScale: lightMode ? 1.8 : 3.6,
      fog: true,
    });
    this.water.rotation.x = -Math.PI / 2;
    this.scene.add(this.water);
  }

  _buildTacticalGrids() {
    const buildGrid = (zOffset, color) => {
      const size = 10 * CELL_SIZE;
      const grid = new THREE.GridHelper(size, 10, color, color);
      grid.position.set(0, 0.08, zOffset);
      const mats = Array.isArray(grid.material) ? grid.material : [grid.material];
      for (const m of mats) {
        m.transparent = true;
        m.opacity = 0.24;
      }
      return grid;
    };
    this.gridsGroup.add(buildGrid(ALLY_Z_OFFSET, 0x38bdf8));
    this.gridsGroup.add(buildGrid(ENEMY_Z_OFFSET, 0xf87171));
  }

  setGridVisible(visible) {
    this.gridsGroup.visible = Boolean(visible);
  }

  setLightMode(enabled) {
    this.lightMode = Boolean(enabled);
    this.renderer.setPixelRatio(this.lightMode ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this._buildWater(this.lightMode);
  }

  setWeather(condition = 'clear') {
    this.weatherMode = condition;
    while (this.weatherGroup.children.length > 0) {
      this.weatherGroup.remove(this.weatherGroup.children[0]);
    }
    if (condition === 'clear' || condition === 'cloudy' || this.lightMode) return;

    const count = condition === 'snow' ? 320 : 480;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      positions[i * 3] = (Math.random() - 0.5) * 44;
      positions[i * 3 + 1] = Math.random() * 18;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 44;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: condition === 'snow' ? 0xf8fafc : 0xbae6fd,
      size: condition === 'snow' ? 0.22 : 0.13,
      transparent: true,
      opacity: 0.75,
    });
    this.weatherGroup.add(new THREE.Points(geo, mat));

    if (condition === 'storm' && !this.lightningLight) {
      this.lightningLight = new THREE.PointLight(0xe0f2fe, 0, 80);
      this.lightningLight.position.set(0, 22, -10);
      this.weatherGroup.add(this.lightningLight);
    }
  }

  applySolarTime(date = new Date()) {
    const solar = getLocalSolarState(date);
    this.scene.background = new THREE.Color(solar.skyColor);
    this.scene.fog = new THREE.FogExp2(solar.fogColor, this.weatherMode === 'fog' ? 0.032 : 0.012);
    this.ambientLight.intensity = solar.ambientIntensity;
    this.sunLight.color.setHex(solar.sunColor);
    this.sunLight.intensity = solar.sunIntensity;
    this.sunLight.position.set(solar.sunPosition.x, Math.max(4, solar.sunPosition.y), solar.sunPosition.z);
    this.sunSphere.position.set(solar.sunPosition.x, solar.sunPosition.y, solar.sunPosition.z);
    this.sunSphere.material.color.setHex(solar.isNight ? 0xe2e8f0 : solar.sunColor);
    if (this.water) {
      this.water.material.uniforms.sunDirection.value.copy(this.sunLight.position).normalize();
      this.water.material.uniforms.sunColor.value.setHex(solar.sunColor);
      this.water.material.uniforms.waterColor.value.setHex(solar.waterColor);
    }
    return solar;
  }

  applyBiome(biomeId, seed) {
    this.currentBiome = biomeId;
    if (this.biomeGroup) {
      this.scene.remove(this.biomeGroup);
    }
    const effectiveBiome = biomeId === 'realtime' ? 'calm_sea' : biomeId;
    const { group, preset, lightningLight } = buildProceduralBiome(effectiveBiome, seed, this.lightMode);
    this.biomeGroup = group;
    this.lightningLight = lightningLight;
    this.waveSpeed = preset.waveAmplitude * 7.5;
    this.scene.add(group);

    this.sunSphere.visible = biomeId !== 'space';
    if (this.water) {
      this.water.visible = biomeId !== 'space';
    }

    if (biomeId === 'realtime') {
      this.applySolarTime(new Date());
    } else {
      this.scene.background = new THREE.Color(preset.skyColor);
      this.scene.fog = new THREE.FogExp2(preset.fogColor, biomeId === 'space' ? 0.006 : 0.014);
      this.ambientLight.intensity = preset.ambientIntensity;
      this.sunLight.color.setHex(preset.sunColor);
      this.sunLight.intensity = preset.sunIntensity;
      if (this.water) {
        this.water.material.uniforms.waterColor.value.setHex(preset.waterColor);
        this.water.material.uniforms.sunColor.value.setHex(preset.sunColor);
      }
    }
  }

  setCameraPreset(preset) {
    if (preset === 'ally') {
      this.camera.position.set(0, 9.5, 16.5);
      this.controls.target.set(0, 0, ALLY_Z_OFFSET);
    } else if (preset === 'enemy') {
      this.camera.position.set(0, 10.5, 4.5);
      this.controls.target.set(0, 0, ENEMY_Z_OFFSET);
    } else if (preset === 'low') {
      this.camera.position.set(14, 4.5, 12);
      this.controls.target.set(0, 0.5, 0);
    } else {
      this.camera.position.copy(this.defaultCameraPos);
      this.controls.target.copy(this.defaultLookAt);
    }
    this.controls.update();
  }

  coordToWorld(side, coord) {
    const rc = coordToRowCol(coord);
    if (!rc) return new THREE.Vector3(0, 0.2, 0);
    const x = (rc.col - 4.5) * CELL_SIZE;
    const zBase = side === 'player' ? ALLY_Z_OFFSET : ENEMY_Z_OFFSET;
    const z = zBase + (rc.row - 4.5) * CELL_SIZE;
    return new THREE.Vector3(x, 0.2, z);
  }

  resetCamera() {
    this.setCameraPreset('overview');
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

    const dt = Math.min(0.05, this.clock.getDelta());
    const t = this.clock.elapsedTime;

    if (this.water) {
      this.water.material.uniforms.time.value += dt * Math.max(0.7, this.waveSpeed);
    }

    // Atualiza ciclo solar em tempo real a cada 30s
    if (this.currentBiome === 'realtime' && t - this.lastSolarCheck > 30) {
      this.lastSolarCheck = t;
      this.applySolarTime(new Date());
    }

    // Partículas de chuva/neve
    if (this.weatherGroup.children.length > 0 && this.weatherGroup.children[0].isPoints) {
      const pts = this.weatherGroup.children[0];
      const pos = pts.geometry.attributes.position;
      const fallSpeed = this.weatherMode === 'snow' ? 2.2 : 13.0;
      for (let i = 0; i < pos.count; i += 1) {
        let y = pos.getY(i) - dt * fallSpeed;
        if (y < 0) y = 18;
        pos.setY(i, y);
      }
      pos.needsUpdate = true;
    }

    if (this.lightningLight) {
      this.lightningLight.intensity = Math.sin(t * 7.3) > 0.985 ? 10.0 : 0;
    }

    // Flutuação suave dos navios não afundados
    for (const mesh of this.shipMeshes.values()) {
      if (!mesh.userData.sunk && !mesh.userData.entering) {
        mesh.position.y = 0.16 + Math.sin(t * 1.7 + mesh.position.x) * 0.06;
        mesh.rotation.z = Math.sin(t * 1.3 + mesh.position.z) * 0.025;
      }
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.isDisposed = true;
    this.controls.dispose();
    this.renderer.dispose();
  }
}
