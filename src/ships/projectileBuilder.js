import * as THREE from 'three';

/**
 * Constrói o projétil 3D específico da arma do navio atacante.
 * @param {'torpedo'|'missile'|'fast_missile'|'artillery'|'airstrike'} weapon
 * @returns {THREE.Group}
 */
export function buildProjectile(weapon) {
  const group = new THREE.Group();

  if (weapon === 'torpedo') {
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.09, 0.7, 8),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7 })
    );
    body.rotation.x = Math.PI / 2;
    group.add(body);
  } else if (weapon === 'artillery') {
    const shell = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 10, 10),
      new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c })
    );
    group.add(shell);
  } else if (weapon === 'airstrike') {
    const fuselage = new THREE.Mesh(
      new THREE.ConeGeometry(0.18, 0.9, 6),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.6, roughness: 0.3 })
    );
    fuselage.rotation.x = -Math.PI / 2;
    const wings = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.05, 0.28),
      new THREE.MeshStandardMaterial({ color: 0x64748b })
    );
    group.add(fuselage, wings);
  } else {
    // Míssil guiado / rápido
    const body = new THREE.Mesh(
      new THREE.ConeGeometry(0.11, 0.65, 8),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc })
    );
    body.rotation.x = -Math.PI / 2;
    const thruster = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xf97316 })
    );
    thruster.position.z = 0.35;
    group.add(body, thruster);
  }

  return group;
}

/**
 * Cria partículas simples de explosão ou coluna de água.
 * @param {THREE.Vector3} position
 * @param {boolean} isHit
 * @returns {THREE.Group}
 */
export function buildImpactBurst(position, isHit) {
  const burst = new THREE.Group();
  burst.position.copy(position);
  const color = isHit ? 0xf97316 : 0xbae6fd;
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9 });
  const count = isHit ? 10 : 7;

  for (let i = 0; i < count; i += 1) {
    const part = new THREE.Mesh(new THREE.SphereGeometry(isHit ? 0.2 : 0.14, 6, 6), mat);
    const angle = (i / count) * Math.PI * 2;
    part.userData = {
      vx: Math.cos(angle) * (0.4 + Math.random() * 0.8),
      vy: 1.2 + Math.random() * 1.4,
      vz: Math.sin(angle) * (0.4 + Math.random() * 0.8),
    };
    burst.add(part);
  }
  return burst;
}
