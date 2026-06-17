import * as THREE from 'three';
import { VRMHumanBoneName } from '@pixiv/three-vrm';

/**
 * Respiration procedurale : leger gonflement/abaissement du torse via une sinusoide.
 * Aucune lib externe. Agit sur les os chest/spine en rotation tres faible + scale subtil.
 */
export class Breathing {
  constructor(vrm, { rate = 0.25, amplitude = 0.02 } = {}) {
    this.vrm = vrm;
    this.rate = rate;          // cycles par seconde (~15 respirations/min)
    this.amplitude = amplitude;
    this.t = Math.random() * 10;

    const h = vrm.humanoid;
    this.chest = h?.getNormalizedBoneNode(VRMHumanBoneName.Chest)
              || h?.getNormalizedBoneNode(VRMHumanBoneName.UpperChest)
              || h?.getNormalizedBoneNode(VRMHumanBoneName.Spine);
    this.spine = h?.getNormalizedBoneNode(VRMHumanBoneName.Spine);

    // Memorise les rotations de repos pour additionner notre offset.
    this._chestRest = this.chest ? this.chest.rotation.x : 0;
    this._spineRest = this.spine ? this.spine.rotation.x : 0;
  }

  update(delta) {
    this.t += delta;
    const phase = Math.sin(this.t * this.rate * Math.PI * 2);

    // Inspiration : leger redressement du torse (rotation X negative).
    if (this.chest) {
      this.chest.rotation.x = this._chestRest - phase * this.amplitude;
    }
    if (this.spine) {
      this.spine.rotation.x = this._spineRest - phase * this.amplitude * 0.5;
    }
  }
}
