import { VisemeController } from '../visemes/visemeController.js';
import { applyAvatarSheet } from '../mapper/applyAvatarSheet.js';
import { EMOTION_PRESETS, EMOTION_NAMES, ALL_EMOTION_KEYS } from './emotions.js';

/**
 * AvatarController : LA fenetre publique pour jarvis.
 * Une seule instance par avatar. Tout pilotage externe passe par ici.
 *
 * API stable :
 *   setViseme(name, weight)       -> bouche (visemes francais), weight 0..1
 *   setExpression(name, weight)   -> expression VRM brute (preset ou custom)
 *   setEmotion(emotion)           -> 'neutral'|'happy'|'sad'|'angry'|'surprised'
 *   applySheet(sheet)             -> mapper parametrique (teint/yeux/cheveux)
 *   listVisemes() / listEmotions()-> introspection
 */
export class AvatarController {
  /** @param {import('@pixiv/three-vrm').VRM} vrm */
  constructor(vrm) {
    this.vrm = vrm;
    this.em = vrm.expressionManager;
    this.visemes = new VisemeController(vrm);
    this.currentEmotion = 'neutral';
  }

  // ---------------- Visemes (bouche, temps reel pour le lip-sync) -----------
  /**
   * @param {string} name nom de viseme francais (voir listVisemes())
   * @param {number} weight 0..1
   */
  setViseme(name, weight = 1) {
    this.visemes.set(name, weight);
  }

  /** Repos immediat de la bouche. */
  resetViseme() {
    this.visemes.set('sil', 0);
  }

  // ---------------- Expressions brutes --------------------------------------
  /**
   * Pilote directement une expression VRM (preset standard ou custom fr_*).
   * @param {string} name ex: 'happy','blink','aa', ou 'fr_y'
   * @param {number} weight 0..1
   */
  setExpression(name, weight = 1) {
    if (this.em.getExpression(name)) {
      this.em.setValue(name, clamp01(weight));
    }
  }

  // ---------------- Emotions (haut niveau) ----------------------------------
  /**
   * Applique une emotion = jeu d'expressions presets.
   * @param {'neutral'|'happy'|'sad'|'angry'|'surprised'} emotion
   */
  setEmotion(emotion) {
    const preset = EMOTION_PRESETS[emotion] || EMOTION_PRESETS.neutral;
    // reset des expressions d'emotion
    for (const k of ALL_EMOTION_KEYS) this.em.setValue(k, 0);
    // applique le nouveau jeu
    for (const k in preset) this.em.setValue(k, clamp01(preset[k]));
    this.currentEmotion = emotion;
  }

  // ---------------- Mapper parametrique -------------------------------------
  /** Applique une fiche avatar (teint, yeux, cheveux + stubs swap). */
  applySheet(sheet) {
    return applyAvatarSheet(this.vrm, sheet);
  }

  // ---------------- Introspection -------------------------------------------
  listVisemes() {
    return VisemeController.names();
  }
  listEmotions() {
    return [...EMOTION_NAMES];
  }
}

function clamp01(x) {
  return x < 0 ? 0 : x > 1 ? 1 : x;
}
