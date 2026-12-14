import * as THREE from 'three';

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const BIOME_PRESETS = {
  calm_sea: {
    skyColor: 0x56b4e9,
    fogColor: 0x87ceeb,
    waterColor: 0x0a6e9e,
    ambientIntensity: 0.9,
    sunColor: 0xfff4d6,
    sunIntensity: 1.4,
    waveAmplitude: 0.14,
  },
  night_storm: {
    skyColor: 0x07111e,
    fogColor: 0x0b1a2e,
    waterColor: 0x07243b,
    ambientIntensity: 0.45,
    sunColor: 0x8ab4f8,
    sunIntensity: 0.7,
    waveAmplitude: 0.34,
  },
  arctic: {
    skyColor: 0xb8d4e3,
    fogColor: 0xcbe2ed,
    waterColor: 0x0b354d,
    ambientIntensity: 0.85,
    sunColor: 0xeaf6ff,
    sunIntensity: 1.15,
    waveAmplitude: 0.16,
  },
  tropical_archipelago: {
    skyColor: 0x38bdf8,
    fogColor: 0x7dd3fc,
    waterColor: 0x0891b2,
    ambientIntensity: 1.0,
    sunColor: 0xfffbeb,
    sunIntensity: 1.5,
    waveAmplitude: 0.12,
  },
  industrial_port: {
    skyColor: 0x475569,
    fogColor: 0x64748b,
    waterColor: 0x1e3a4c,
    ambientIntensity: 0.65,
    sunColor: 0xfdba74,
    sunIntensity: 1.0,
    waveAmplitude: 0.18,
  },
  space: {
    skyColor: 0x02030a,
    fogColor: 0x030512,
    waterColor: 0x050b1f,
    ambientIntensity: 0.75,
    sunColor: 0xa5f3fc,
    sunIntensity: 1.6,
    waveAmplitude: 0.05,
  },
};

export function buildProceduralBiome(biomeId, seed = 1337, lightMode = false) {
  const preset = BIOME_PRESETS[biomeId] || BIOME_PRESETS.calm_sea;
  const rng = mulberry32(seed);
  const group = new THREE.Group();
  let lightningLight = null;

  const propCount = lightMode ? 6 : 14;

  if (biomeId === 'space') {
    // Campo estelar 3D
    const starCount = lightMode ? 350 : 900;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i += 1) {
      const r = 45 + rng() * 55;
      const theta = rng() * Math.PI * 2;
      const phi = Math.acos(2 * rng() - 1);
      starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = r * Math.cos(phi);
      starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    group.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xe0f2fe, size: 0.35 })));

    // Planeta distante com anel
    const planet = new THREE.Mesh(
      new THREE.SphereGeometry(7, 24, 24),
      new THREE.MeshStandardMaterial({ color: 0x3b0764, roughness: 0.7, metalness: 0.2 })
    );
    planet.position.set(-28, 16, -42);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(9, 12.5, 32),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.35 })
    );
    ring.rotation.x = Math.PI * 0.38;
    planet.add(ring);
    group.add(planet);

    // Cinturão de asteroides ao redor da arena
    const astMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.9 });
    for (let i = 0; i < propCount; i += 1) {
      const angle = rng() * Math.PI * 2;
      const dist = 17 + rng() * 14;
      const ast = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45 + rng() * 0.9, 0), astMat);
      ast.position.set(Math.cos(angle) * dist, (rng() - 0.5) * 3.5, Math.sin(angle) * dist);
      ast.rotation.set(rng() * 3, rng() * 3, rng() * 3);
      group.add(ast);
    }
    return { group, preset, lightningLight };
  }

  if (biomeId === 'arctic') {
    const iceMat = new THREE.MeshStandardMaterial({ color: 0xe2f1f8, roughness: 0.35 });
    for (let i = 0; i < propCount; i += 1) {
      const angle = rng() * Math.PI * 2;
      const dist = 16 + rng() * 14;
      const h = 1.2 + rng() * 3.5;
      const geo = new THREE.ConeGeometry(1.2 + rng() * 1.8, h, 5);
      const berg = new THREE.Mesh(geo, iceMat);
      berg.position.set(Math.cos(angle) * dist, h * 0.35, Math.sin(angle) * dist);
      berg.rotation.y = rng() * Math.PI;
      group.add(berg);
    }
  } else if (biomeId === 'tropical_archipelago') {
    const sandMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.9 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.7 });
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
    for (let i = 0; i < Math.min(propCount, 8); i += 1) {
      const angle = rng() * Math.PI * 2;
      const dist = 17 + rng() * 12;
      const island = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 3.2, 1.0, 8), sandMat);
      island.position.set(Math.cos(angle) * dist, 0.2, Math.sin(angle) * dist);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 1.8, 6), trunkMat);
      trunk.position.y = 1.2;
      const crown = new THREE.Mesh(new THREE.ConeGeometry(1.0, 0.8, 6), leafMat);
      crown.position.y = 2.2;
      island.add(trunk, crown);
      group.add(island);
    }
  } else if (biomeId === 'industrial_port') {
    const buoyMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.5 });
    const glowMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    for (let i = 0; i < 6; i += 1) {
      const side = i % 2 === 0 ? -13 : 13;
      const z = -9 + i * 3.5;
      const buoy = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 0.9, 8), buoyMat);
      buoy.position.set(side, 0.3, z);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), glowMat);
      lamp.position.y = 0.6;
      buoy.add(lamp);
      group.add(buoy);
    }
    const tower = new THREE.Mesh(
      new THREE.CylinderGeometry(0.6, 1.0, 6.5, 10),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.6 })
    );
    tower.position.set(-18, 3.0, -16);
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 10), glowMat);
    beacon.position.y = 3.6;
    tower.add(beacon);
    group.add(tower);
  } else if (biomeId === 'night_storm') {
    lightningLight = new THREE.PointLight(0xdbeafe, 0, 60);
    lightningLight.position.set(0, 18, -10);
    group.add(lightningLight);
  } else {
    const buoyMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.5 });
    for (let i = 0; i < 4; i += 1) {
      const buoy = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 10), buoyMat);
      buoy.position.set(i < 2 ? -12 : 12, 0.15, i % 2 === 0 ? -6 : 6);
      group.add(buoy);
    }
  }

  return { group, preset, lightningLight };
}
