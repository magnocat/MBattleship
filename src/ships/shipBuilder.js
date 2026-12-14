import * as THREE from 'three';

const SHARED_MATERIALS = {
  allyHull: new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55, metalness: 0.25 }),
  enemyHull: new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.55, metalness: 0.25 }),
  deck: new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 }),
  accentAlly: new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.4 }),
  accentEnemy: new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 }),
  metal: new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.35, metalness: 0.5 }),
};

/**
 * Constrói um navio 3D procedural com geometrias compartilhadas do Three.js.
 * @param {'carrier'|'battleship'|'cruiser'|'submarine'|'destroyer'} shipId
 * @param {'player'|'enemy'} side
 * @param {number} size
 * @returns {THREE.Group}
 */
export function buildProceduralShip(shipId, side, size = 3) {
  const group = new THREE.Group();
  const hullMat = side === 'player' ? SHARED_MATERIALS.allyHull : SHARED_MATERIALS.enemyHull;
  const accentMat = side === 'player' ? SHARED_MATERIALS.accentAlly : SHARED_MATERIALS.accentEnemy;
  const length = size * 1.02;

  if (shipId === 'submarine') {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, length, 10), hullMat);
    body.rotation.z = Math.PI / 2;
    const tower = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.45, 0.28), accentMat);
    tower.position.set(0, 0.32, 0);
    const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.35, 6), SHARED_MATERIALS.metal);
    scope.position.set(0.1, 0.65, 0);
    group.add(body, tower, scope);
  } else if (shipId === 'carrier') {
    const hull = new THREE.Mesh(new THREE.BoxGeometry(length, 0.45, 0.92), hullMat);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(length * 0.96, 0.08, 0.96), SHARED_MATERIALS.deck);
    deck.position.y = 0.26;
    const island = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.65, 0.26), accentMat);
    island.position.set(0.5, 0.6, -0.32);
    group.add(hull, deck, island);
  } else if (shipId === 'battleship') {
    const hull = new THREE.Mesh(new THREE.BoxGeometry(length, 0.48, 0.72), hullMat);
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.7, 0.45), accentMat);
    bridge.position.set(0, 0.55, 0);
    const turret1 = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.22, 8), SHARED_MATERIALS.metal);
    turret1.position.set(-1.1, 0.35, 0);
    const turret2 = turret1.clone();
    turret2.position.set(1.1, 0.35, 0);
    group.add(hull, bridge, turret1, turret2);
  } else {
    // Cruzador / Contratorpedeiro
    const hull = new THREE.Mesh(new THREE.BoxGeometry(length, 0.38, 0.56), hullMat);
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.5, 0.36), accentMat);
    bridge.position.set(0, 0.42, 0);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.6, 6), SHARED_MATERIALS.metal);
    mast.position.set(0.1, 0.85, 0);
    group.add(hull, bridge, mast);
  }

  group.userData = { shipId, side, sunk: false };
  return group;
}
