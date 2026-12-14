import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const gltfLoader = new GLTFLoader();
const glbCache = new Map();

const MATS = {
  allyHull: new THREE.MeshStandardMaterial({ color: 0x3b4d63, roughness: 0.48, metalness: 0.35 }),
  enemyHull: new THREE.MeshStandardMaterial({ color: 0x573b42, roughness: 0.48, metalness: 0.35 }),
  waterline: new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.6, metalness: 0.2 }),
  deck: new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72, metalness: 0.15 }),
  superstructure: new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.45, metalness: 0.3 }),
  accentAlly: new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.35, metalness: 0.4 }),
  accentEnemy: new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35, metalness: 0.4 }),
  steel: new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.3, metalness: 0.65 }),
  white: new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 }),
  subHull: new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.38, metalness: 0.45 }),
  spaceHullAlly: new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.32, metalness: 0.65 }),
  spaceHullEnemy: new THREE.MeshStandardMaterial({ color: 0x4c1d24, roughness: 0.32, metalness: 0.65 }),
  ionAlly: new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
  ionEnemy: new THREE.MeshBasicMaterial({ color: 0xf87171 }),
};

function addHullWithBow(group, length, width, height, hullMat) {
  const bodyLen = length * 0.76;
  const body = new THREE.Mesh(new THREE.BoxGeometry(bodyLen, height, width), hullMat);
  body.position.x = -length * 0.08;
  group.add(body);

  const bowGeo = new THREE.ConeGeometry(width * 0.52, length * 0.28, 4);
  bowGeo.rotateY(Math.PI / 4);
  bowGeo.rotateZ(-Math.PI / 2);
  const bow = new THREE.Mesh(bowGeo, hullMat);
  bow.scale.set(1, height / (width * 0.72), 1);
  bow.position.x = bodyLen * 0.5 - length * 0.08 + length * 0.12;
  group.add(bow);

  const wl = new THREE.Mesh(new THREE.BoxGeometry(bodyLen * 0.98, 0.1, width * 1.02), MATS.waterline);
  wl.position.set(-length * 0.08, -height * 0.42, 0);
  group.add(wl);
}

function addGunTurret(group, x, y, z, scale = 1) {
  const turret = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * scale, 0.22 * scale, 0.18 * scale, 8), MATS.superstructure);
  const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.03 * scale, 0.035 * scale, 0.46 * scale, 6), MATS.steel);
  b1.rotation.z = -Math.PI / 2;
  b1.position.set(0.24 * scale, 0.03 * scale, -0.05 * scale);
  const b2 = b1.clone();
  b2.position.z = 0.05 * scale;
  turret.add(base, b1, b2);
  turret.position.set(x, y, z);
  group.add(turret);
}

function buildSpaceship(shipId, side, size) {
  const group = new THREE.Group();
  const hullMat = side === 'player' ? MATS.spaceHullAlly : MATS.spaceHullEnemy;
  const ionMat = side === 'player' ? MATS.ionAlly : MATS.ionEnemy;
  const length = size * 1.04;

  // Fuselagem principal em formato de ponta de lança espacial
  const core = new THREE.Mesh(new THREE.ConeGeometry(0.42, length, 6), hullMat);
  core.rotation.z = -Math.PI / 2;
  core.scale.set(1, 0.55, 1.35);
  group.add(core);

  // Asas laterais
  const wingSpan = shipId === 'carrier' ? 1.55 : shipId === 'battleship' ? 1.25 : 0.98;
  const wings = new THREE.Mesh(new THREE.BoxGeometry(length * 0.48, 0.08, wingSpan), hullMat);
  wings.position.x = -length * 0.12;
  group.add(wings);

  // Ponte / Hangar / Cúpula
  const bridge = new THREE.Mesh(
    new THREE.BoxGeometry(length * 0.25, 0.24, 0.34),
    MATS.steel
  );
  bridge.position.set(-length * 0.05, 0.22, 0);
  group.add(bridge);

  // Propulsores iônicos traseiros
  for (const tz of [-0.22, 0.22]) {
    const engine = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.28, 8), MATS.steel);
    engine.rotation.z = Math.PI / 2;
    engine.position.set(-length * 0.48, 0, tz);
    const glow = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), ionMat);
    glow.position.set(-length * 0.54, 0, tz);
    group.add(engine, glow);
  }

  group.userData = { shipId, side, sunk: false, entering: false, theme: 'space' };
  return group;
}

/**
 * Tenta carregar um modelo .glb exportado do Blender em public/models/.
 * @param {string} modelKey
 * @returns {Promise<THREE.Group | null>}
 */
export async function loadOptionalGlbModel(modelKey) {
  if (glbCache.has(modelKey)) {
    const cached = glbCache.get(modelKey);
    return cached ? cached.clone() : null;
  }
  try {
    const gltf = await gltfLoader.loadAsync(`./models/${modelKey}.glb`);
    glbCache.set(modelKey, gltf.scene);
    return gltf.scene.clone();
  } catch {
    glbCache.set(modelKey, null);
    return null;
  }
}

/**
 * Constrói um navio naval ou nave espacial procedural realista.
 */
export function buildProceduralShip(shipId, side, size = 3, theme = 'naval') {
  if (theme === 'space') {
    return buildSpaceship(shipId, side, size);
  }

  const group = new THREE.Group();
  const hullMat = side === 'player' ? MATS.allyHull : MATS.enemyHull;
  const accentMat = side === 'player' ? MATS.accentAlly : MATS.accentEnemy;
  const length = size * 1.04;

  if (shipId === 'submarine') {
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.25, length * 0.72, 6, 12), MATS.subHull);
    body.rotation.z = Math.PI / 2;
    const sail = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.42, 0.22), MATS.subHull);
    sail.position.set(0.15, 0.3, 0);
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.08, 0.24), accentMat);
    band.position.set(0.15, 0.48, 0);
    const planes = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.56), MATS.steel);
    planes.position.set(0.2, 0.34, 0);
    const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.36, 6), MATS.steel);
    scope.position.set(0.22, 0.65, 0);
    const rudder = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.36, 0.04), MATS.subHull);
    rudder.position.set(-length * 0.44, 0.08, 0);
    group.add(body, sail, band, planes, scope, rudder);
  } else if (shipId === 'carrier') {
    addHullWithBow(group, length, 0.88, 0.48, hullMat);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(length * 0.92, 0.08, 1.06), MATS.deck);
    deck.position.set(-0.08, 0.28, 0);
    group.add(deck);

    for (let i = -2; i <= 2; i += 1) {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.02, 0.06), MATS.white);
      stripe.position.set(i * 0.82, 0.33, 0.12);
      group.add(stripe);
    }

    const island = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.65, 0.26), MATS.superstructure);
    island.position.set(0.45, 0.62, -0.36);
    const radar = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.25, 0.06), accentMat);
    radar.position.set(0.45, 1.05, -0.36);
    group.add(island, radar);

    for (const jx of [-1.2, -0.3]) {
      const jet = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.38, 4), MATS.steel);
      jet.rotation.z = -Math.PI / 2;
      jet.position.set(jx, 0.38, -0.2);
      group.add(jet);
    }
  } else if (shipId === 'battleship') {
    addHullWithBow(group, length, 0.74, 0.46, hullMat);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(length * 0.72, 0.06, 0.68), MATS.deck);
    deck.position.set(-length * 0.08, 0.25, 0);
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.72, 0.46), MATS.superstructure);
    bridge.position.set(-0.1, 0.58, 0);
    const funnel = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.55, 8), accentMat);
    funnel.position.set(-0.65, 0.65, 0);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.06, 0.65, 6), MATS.steel);
    mast.position.set(0.05, 1.1, 0);
    group.add(deck, bridge, funnel, mast);
    addGunTurret(group, 1.05, 0.34, 0, 1.05);
    addGunTurret(group, -1.25, 0.34, 0, 1.0);
  } else if (shipId === 'cruiser') {
    addHullWithBow(group, length, 0.58, 0.4, hullMat);
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.54, 0.38), MATS.superstructure);
    bridge.position.set(0.05, 0.45, 0);
    const vls = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.12, 0.32), accentMat);
    vls.position.set(0.7, 0.25, 0);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.6, 6), MATS.steel);
    mast.position.set(0.05, 0.9, 0);
    group.add(bridge, vls, mast);
    addGunTurret(group, -0.8, 0.28, 0, 0.8);
  } else {
    addHullWithBow(group, length, 0.48, 0.34, hullMat);
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.44, 0.32), MATS.superstructure);
    bridge.position.set(-0.05, 0.38, 0);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.08, 0.34), accentMat);
    stripe.position.set(-0.05, 0.58, 0);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.04, 0.5, 6), MATS.steel);
    mast.position.set(-0.05, 0.8, 0);
    group.add(bridge, stripe, mast);
    addGunTurret(group, 0.55, 0.24, 0, 0.65);
  }

  group.userData = { shipId, side, sunk: false, entering: false, theme: 'naval' };
  return group;
}
