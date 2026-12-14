import gsap from 'gsap';
import * as THREE from 'three';
import { buildProjectile, buildImpactBurst } from './projectileBuilder.js';

/**
 * Anima disparos normais e a sequência cinemática (Modo Especial) com GSAP.
 */
export class ShipAnimator {
  /**
   * @param {import('../rendering/sceneManager.js').SceneManager} sceneManager
   */
  constructor(sceneManager) {
    this.sceneManager = sceneManager;
  }

  /**
   * Executa a animação de disparo 3D e aciona câmera cinemática se afundar navio.
   * @param {object} event - Evento retornado por BattleshipEngine.fire()
   * @param {{ cinematicEnabled?: boolean, onImpact?: () => void }} options
   * @returns {Promise<void>}
   */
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
    const arcHeight = weapon === 'torpedo' ? 0.08 : weapon === 'artillery' ? 4.6 : weapon === 'airstrike' ? 5.2 : 2.2;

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

    // Explosão ou coluna de água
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

    // Afundamento do navio 3D
    if (event.sunk && event.sunkShip) {
      const key = `${event.defenderSide}:${event.sunkShip.id}`;
      const shipMesh = this.sceneManager.shipMeshes.get(key);
      if (shipMesh) {
        shipMesh.userData.sunk = true;
        await gsap.to(shipMesh.rotation, { z: 0.45, duration: 0.7, ease: 'power2.in' });
        await gsap.to(shipMesh.position, { y: -1.4, duration: 0.9, ease: 'power2.in' });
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

  _getAttackerOrigin(side, shipId) {
    if (shipId) {
      const mesh = this.sceneManager.shipMeshes.get(`${side}:${shipId}`);
      if (mesh) return mesh.position.clone().add(new THREE.Vector3(0, 0.5, 0));
    }
    return new THREE.Vector3(0, 0.5, side === 'player' ? 7.0 : -7.0);
  }
}
