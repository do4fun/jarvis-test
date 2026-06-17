/**
 * Clignement procedural via le preset VRM 'blink'.
 * Timer aleatoire 3-6s, fermeture/ouverture rapide (~120ms aller, 90ms retour).
 * Ne se declenche pas si jarvis tient une expression forte sur les yeux (option).
 */
export class Blinking {
  constructor(vrm, { minInterval = 3, maxInterval = 6 } = {}) {
    this.em = vrm.expressionManager;
    this.minInterval = minInterval;
    this.maxInterval = maxInterval;

    this.timer = this._nextInterval();
    this.phase = 'idle';     // 'idle' | 'closing' | 'opening'
    this.phaseT = 0;
    this.closeDur = 0.09;
    this.openDur = 0.11;
  }

  _nextInterval() {
    return this.minInterval + Math.random() * (this.maxInterval - this.minInterval);
  }

  /** Force un clignement immediat (utile si jarvis veut accentuer une reaction). */
  trigger() {
    if (this.phase === 'idle') {
      this.phase = 'closing';
      this.phaseT = 0;
    }
  }

  update(delta) {
    if (this.phase === 'idle') {
      this.timer -= delta;
      if (this.timer <= 0) {
        this.phase = 'closing';
        this.phaseT = 0;
      }
      return;
    }

    this.phaseT += delta;

    if (this.phase === 'closing') {
      const w = Math.min(1, this.phaseT / this.closeDur);
      this.em.setValue('blink', w);
      if (w >= 1) { this.phase = 'opening'; this.phaseT = 0; }
    } else if (this.phase === 'opening') {
      const w = Math.max(0, 1 - this.phaseT / this.openDur);
      this.em.setValue('blink', w);
      if (w <= 0) {
        this.em.setValue('blink', 0);
        this.phase = 'idle';
        this.timer = this._nextInterval();
      }
    }
  }
}
