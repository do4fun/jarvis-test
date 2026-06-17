import { VRMHumanBoneName } from '@pixiv/three-vrm';

/**
 * Micro-mouvements de tete : bruit doux fabrique par superposition de sinusoides
 * dephasees (approximation de Perlin, sans dependance). Donne une tete "vivante"
 * sans jamais bouger trop. S'ajoute par-dessus la rotation de repos de l'os Head.
 */
export class HeadMotion {
  constructor(vrm, { amplitude = 0.035 } = {}) {
    this.head = vrm.humanoid?.getNormalizedBoneNode(VRMHumanBoneName.Head);
    this.amp = amplitude;
    this.t = Math.random() * 100;

    if (this.head) {
      this._rest = {
        x: this.head.rotation.x,
        y: this.head.rotation.y,
        z: this.head.rotation.z
      };
    }
  }

  // somme de 3 sinus a frequences irrationnelles -> motif non repetitif percu
  _noise(t, seed) {
    return (
      Math.sin(t * 0.31 + seed) * 0.6 +
      Math.sin(t * 0.73 + seed * 2.1) * 0.3 +
      Math.sin(t * 1.19 + seed * 4.7) * 0.1
    );
  }

  update(delta) {
    if (!this.head) return;
    this.t += delta;
    this.head.rotation.x = this._rest.x + this._noise(this.t, 1.0) * this.amp;
    this.head.rotation.y = this._rest.y + this._noise(this.t, 5.0) * this.amp * 1.4;
    this.head.rotation.z = this._rest.z + this._noise(this.t, 9.0) * this.amp * 0.5;
  }
}
