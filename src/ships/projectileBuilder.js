import * as THREE from 'three';

/**
 * Constrói projéteis 3D verossímeis para cada classe de navio.
 */
export function buildProjectile(weapon) {
  const group = new THREE.Group();

  if (weapon === 'torpedo') {
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, 0.85, 10),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.25 })
    );
    body.rotation.x = Math.PI / 2;
    const warhead = new THREE.Mesh(
      new THREE.SphereGeometry(0.082, 10, 10),
      new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.6, roughness: 0.3 })
    );
    warhead.position.z = -0.42;
    const wake = new THREE.Mesh(
      new THREE.ConeGeometry(0.12, 0.6, 8),
      new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.55 })
    );
    wake.rotation.x = -Math.PI / 2;
    wake.position.z = 0.65;
    group.add(body, warhead, wake);
  } else if (weapon === 'artillery') {
    const shell = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.11, 0.55, 10),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.8, roughness: 0.2 })
    );
    shell.rotation.x = -Math.PI / 2;
    const glow = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.75 })
    );
    glow.position.z = 0.26;
    group.add(shell, glow);
  } else if (weapon === 'airstrike') {
    const fuselage = new THREE.Mesh(
      new THREE.ConeGeometry(0.16, 1.15, 6),
      new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.65, roughness: 0.3 })
    );
    fuselage.rotation.x = -Math.PI / 2;
    const wings = new THREE.Mesh(
      new THREE.BoxGeometry(1.35, 0.04, 0.36),
      new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.5 })
    );
    const canopy = new THREE.Mesh(
      new THREE.SphereGeometry(0.1, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.8, roughness: 0.1 })
    );
    canopy.position.set(0, 0.1, -0.18);
    const burner = new THREE.Mesh(
      new THREE.ConeGeometry(0.09, 0.45, 8),
      new THREE.MeshBasicMaterial({ color: 0xfb923c })
    );
    burner.rotation.x = Math.PI / 2;
    burner.position.z = 0.72;
    group.add(fuselage, wings, canopy, burner);
  } else {
    // Míssil realista: ogiva vermelha, fuselagem branca/cinza, 4 aletas e chama propulsora
    const fuselage = new THREE.Mesh(
      new THREE.CylinderGeometry(0.085, 0.095, 0.92, 12),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.55, roughness: 0.3 })
    );
    fuselage.rotation.x = Math.PI / 2;

    const nose = new THREE.Mesh(
      new THREE.ConeGeometry(0.086, 0.32, 12),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.4, roughness: 0.35 })
    );
    nose.rotation.x = -Math.PI / 2;
    nose.position.z = -0.61;

    const finMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.5 });
    const finH = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.02, 0.2), finMat);
    finH.position.z = 0.35;
    const finV = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.36, 0.2), finMat);
    finV.position.z = 0.35;

    const exhaust = new THREE.Mesh(
      new THREE.ConeGeometry(0.11, 0.55, 10),
      new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.9 })
    );
    exhaust.rotation.x = Math.PI / 2;
    exhaust.position.z = 0.72;

    group.add(fuselage, nose, finH, finV, exhaust);
  }

  return group;
}

export function buildImpactBurst(position, isHit) {
  const burst = new THREE.Group();
  burst.position.copy(position);
  const color = isHit ? 0xf97316 : 0xbae6fd;
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.92 });
  const count = isHit ? 14 : 9;

  for (let i = 0; i < count; i += 1) {
    const part = new THREE.Mesh(new THREE.SphereGeometry(isHit ? 0.22 : 0.15, 6, 6), mat);
    const angle = (i / count) * Math.PI * 2;
    part.userData = {
      vx: Math.cos(angle) * (0.45 + Math.random() * 1.1),
      vy: 1.3 + Math.random() * 1.8,
      vz: Math.sin(angle) * (0.45 + Math.random() * 1.1),
    };
    burst.add(part);
  }
  return burst;
}

export function buildFireworkBurst(position, colorHex) {
  const burst = new THREE.Group();
  burst.position.copy(position);
  const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.95 });
  for (let i = 0; i < 20; i += 1) {
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 6), mat);
    const phi = Math.acos(2 * Math.random() - 1);
    const theta = Math.random() * Math.PI * 2;
    const speed = 2.0 + Math.random() * 2.2;
    p.userData = {
      vx: Math.sin(phi) * Math.cos(theta) * speed,
      vy: Math.cos(phi) * speed,
      vz: Math.sin(phi) * Math.sin(theta) * speed,
    };
    burst.add(p);
  }
  return burst;
}
