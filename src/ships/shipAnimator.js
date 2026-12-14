import gsap from 'gsap';
import * as THREE from 'three';
import { buildProjectile, buildImpactBurst, buildFireworkBurst } from './projectileBuilder.js';

/**
 * Anima entrada da frota, disparos, câmera cinemática e fogos de vitória.
 */
export class ShipAnimator {
  constructor(sceneManager) {
    this.sceneManager = sceneManager;
  }

  /**
   * Anima a entrada do navio quando posicionado no tabuleiro.
   * Submarino emerge de baixo d'água; navios de superfície manobram até a posição.
   */
  playShipEntry(mesh, shipId) {
    if (!mesh || this.sceneManager.lightMode) return;
    mesh.userData.entering = true;
    const targetX = mesh.position.x;
    const targetZ = mesh.position.z;
    const targetRotY = mesh.rotation.y;

    if (shipId === 'submarine') {
      mesh.position.y = -2.1;
      gsap.to(mesh.position, {
        y: 0.16,
        duration: 1.1,
        ease: 'power2.out',
        onComplete: () => {
          mesh.userData.entering = false;
        },
      });
    } else {
      mesh.position.set(targetX - 3.2, 0.16, targetZ + 2.4);
      mesh.rotation.y = targetRotY + 0.45;
      gsap.to(mesh.position, {
        x: targetX,
        z: targetZ,
        duration: 1.05,
        ease: 'power2.out',
      });
      gsap.to(mesh.rotation, {
        y: targetRotY,
        duration: 1.05,
        ease: 'power2.out',
        onComplete: () => {
          mesh.userData.entering = false;
        },
      });
    }
  }

  async playAttack(event, options = {}) {
    const { cinematicEnabled = true, onImpact = () => {} } = options;
    const weapon = event.attackerShip?.weapon || 'missile';
    const isCinematic = Boolean(cinematicEnabled && (event.sunk || event.gameOver) && !this.sceneManager.lightMode);

    const startPos = this._getAttackerOrigin(event.attackerSide, event.attackerShip?.id);
    const endPos = this.sceneManager.coordToWorld(event.defenderSide, event.coord);
    const projectile = buildProjectile(weapon);
    projectile.position.copy(startPos);
    projectile.lookAt(endPos);
    this.sceneManager.effectsGroup.add(projectile);

    const duration = isCinematic ? 1.85 : 0.72;
    const arcHeight = weapon === 'torpedo' ? 0.08 : weapon === 'artillery' ? 4.6 : weapon === 'airstrike' ? 5.2 : 2.3;

    if (isCinematic) {
      const camStart = startPos.clone().add(new THREE.Vector3(2.8, 2.6, event.attackerSide === 'player' ? 3.5 : -3.5));
      await gsap.to(this.sceneManager.camera.position, {
        x: camStart.x,
        y: camStart.y,
        z: camStart.z,
        duration: 0.45,
        ease: 'power2.out',
        onUpdate: () => this.sceneManager.camera.lookAt(startPos),
      });
    }

    await new Promise((resolve) => {
      const state = { t: 0 };
      gsap.to(state, {
        t: 1,
        duration,
        ease: isCinematic ? 'power1.inOut' : 'none',
        onUpdate: () => {
          const p = state.t;
          const pos = new THREE.Vector3().lerpVectors(startPos, endPos, p);
          pos.y = weapon === 'torpedo' ? 0.08 : 0.35 + Math.sin(p * Math.PI) * arcHeight;
          projectile.position.copy(pos);
          projectile.lookAt(endPos);

          if (isCinematic) {
            const camOffset = new THREE.Vector3(2.4, 2.1, 3.0);
            this.sceneManager.camera.position.lerp(pos.clone().add(camOffset), 0.18);
            this.sceneManager.camera.lookAt(pos);
          }
        },
        onComplete: resolve,
      });
    });

    this.sceneManager.effectsGroup.remove(projectile);
    onImpact();

    const burst = buildImpactBurst(endPos, event.hit);
    this.sceneManager.effectsGroup.add(burst);
    await gsap.to(burst.children.map((c) => c.position), {
      x: (i) => burst.children[i].userData.vx,
      y: (i) => burst.children[i].userData.vy,
      z: (i) => burst.children[i].userData.vz,
      duration: 0.55,
      ease: 'power2.out',
    });
    this.sceneManager.effectsGroup.remove(burst);

    if (event.sunk && event.sunkShip) {
      const key = `${event.defenderSide}:${event.sunkShip.id}`;
      const shipMesh = this.sceneManager.shipMeshes.get(key);
      if (shipMesh) {
        shipMesh.userData.sunk = true;
        await gsap.to(shipMesh.rotation, { z: 0.48, duration: 0.7, ease: 'power2.in' });
        await gsap.to(shipMesh.position, { y: -1.5, duration: 0.9, ease: 'power2.in' });
      }
    }

    if (isCinematic) {
      await gsap.to(this.sceneManager.camera.position, {
        x: this.sceneManager.defaultCameraPos.x,
        y: this.sceneManager.defaultCameraPos.y,
        z: this.sceneManager.defaultCameraPos.z,
        duration: 0.75,
        ease: 'power2.inOut',
        onUpdate: () => this.sceneManager.camera.lookAt(this.sceneManager.defaultLookAt),
      });
    }
  }

  async playVictoryFireworks() {
    if (this.sceneManager.lightMode) return;
    const colors = [0x38bdf8, 0xfacc15, 0xf97316, 0x4ade80, 0xf472b6];
    for (let i = 0; i < colors.length; i += 1) {
      const pos = new THREE.Vector3((i - 2) * 3.8, 5.5 + (i % 2) * 2.0, -3 + (i % 3) * 2);
      const burst = buildFireworkBurst(pos, colors[i]);
      this.sceneManager.effectsGroup.add(burst);
      gsap.to(burst.children.map((c) => c.position), {
        x: (idx) => burst.children[idx].userData.vx,
        y: (idx) => burst.children[idx].userData.vy,
        z: (idx) => burst.children[idx].userData.vz,
        duration: 1.1,
        ease: 'power2.out',
        onComplete: () => {
          this.sceneManager.effectsGroup.remove(burst);
        },
      });
      await new Promise((r) => setTimeout(r, 220));
    }
  }

  _getAttackerOrigin(side, shipId) {
    if (shipId) {
      const mesh = this.sceneManager.shipMeshes.get(`${side}:${shipId}`);
      if (mesh) return mesh.position.clone().add(new THREE.Vector3(0, 0.5, 0));
    }
    return new THREE.Vector3(0, 0.5, side === 'player' ? 7.0 : -7.0);
  }
}
