import * as THREE from 'three';

/**
 * Regard camera : on cible le VRMLookAt sur un objet place a la position de la camera.
 * three-vrm met a jour les yeux automatiquement vers `lookAt.target` a chaque update().
 * On ajoute un petit lissage pour eviter un suivi trop "robotique".
 */
export class Gaze {
  constructor(vrm, camera) {
    this.vrm = vrm;
    this.camera = camera;

    // Objet cible que les yeux suivent. On le deplace vers la camera (lisse).
    this.target = new THREE.Object3D();
    vrm.scene.add(this.target);

    if (vrm.lookAt) {
      vrm.lookAt.target = this.target;
    }
    this._tmp = new THREE.Vector3();
  }

  update(delta) {
    // Position camera en coordonnees monde (ecrit dans _tmp pre-alloue, pas de new).
    this.camera.getWorldPosition(this._tmp);
    // Lissage exponentiel independant du framerate.
    // tau = 0.12s -> k tend vers 1 rapidement mais sans saccade.
    const k = 1 - Math.exp(-delta / 0.12);
    this.target.position.lerp(this._tmp, k);
  }
}
