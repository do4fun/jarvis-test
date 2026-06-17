import { VRMExpression, VRMExpressionMorphTargetBind } from '@pixiv/three-vrm';
import {
  FRENCH_VISEMES,
  FRENCH_VISEME_NAMES,
  ARKIT_FALLBACK
} from './frenchVisemes.js';

// Pre-alloue une fois : evite de recreer un tableau a chaque appel de _resetMouth().
const VRM_MOUTH_PRESETS_RESET = ['aa', 'ih', 'ou', 'ee', 'oh'];

/**
 * VisemeController : enregistre les visemes francais comme expressions VRM custom,
 * puis pilote leur poids. Une responsabilite : la bouche.
 *
 * Chaque viseme francais est synthetise a partir :
 *  - des presets VRM (aa/ih/ou/ee/oh) via override de leur poids,
 *  - et/ou de blendshapes ARKit reels presents sur le modele (sinon fallback).
 *
 * On nomme les expressions custom "fr_<nom>" pour ne pas entrer en collision
 * avec les presets standard.
 */
export class VisemeController {
  /** @param {import('@pixiv/three-vrm').VRM} vrm */
  constructor(vrm) {
    this.vrm = vrm;
    this.em = vrm.expressionManager;
    this.currentName = null;
    this.currentWeight = 0;

    // Index des morph targets ARKit reellement disponibles sur le modele.
    this._arkitMorphs = this._indexArkitMorphTargets();

    this._registerFrenchVisemes();
  }

  /**
   * Parcourt les meshes a morph targets et indexe ceux dont le nom ressemble
   * a un blendshape ARKit (mouthClose, mouthPucker...). Tolerant a la casse.
   * @returns {Map<string, {primitives: THREE.Mesh[], index: number}>}
   */
  _indexArkitMorphTargets() {
    const found = new Map();
    this.vrm.scene.traverse((obj) => {
      if (!obj.isMesh || !obj.morphTargetDictionary) return;
      for (const rawName in obj.morphTargetDictionary) {
        const key = rawName.toLowerCase();
        const idx = obj.morphTargetDictionary[rawName];
        if (!found.has(key)) {
          found.set(key, { primitives: [obj], index: idx });
        } else {
          found.get(key).primitives.push(obj);
        }
      }
    });
    return found;
  }

  /** Cree un bind morph-target si le blendshape ARKit existe sur le modele. */
  _bindArkit(expression, arkitName, weight) {
    const entry = this._arkitMorphs.get(arkitName.toLowerCase());
    if (!entry) return false;
    expression.addBind(new VRMExpressionMorphTargetBind({
      primitives: entry.primitives,
      index: entry.index,
      weight: Math.min(1, weight)
    }));
    return true;
  }

  /**
   * Enregistre toutes les expressions francaises custom.
   * Strategie d'application au moment du rendu :
   *  - les contributions sur presets (aa/ih/...) sont appliquees par setValue
   *    sur ces presets (gere dans `set()`), car un preset ne peut pas etre
   *    "bind" dans une autre expression proprement.
   *  - les contributions ARKit sont liees directement comme morph binds dans
   *    l'expression custom, ou approximees par presets si absentes (fallback).
   */
  _registerFrenchVisemes() {
    for (const name of FRENCH_VISEME_NAMES) {
      const def = FRENCH_VISEMES[name];
      const exprName = `fr_${name}`;

      // Si deja present (rechargement a chaud), on saute.
      if (this.em.getExpression(exprName)) continue;

      const expr = new VRMExpression(exprName);
      expr.isBinary = false;

      // Binds ARKit (consonnes / arrondis fins). Fallback -> presets si absent.
      const arkit = def.arkit || {};
      for (const arkitName in arkit) {
        const ok = this._bindArkit(expr, arkitName, arkit[arkitName]);
        if (!ok) {
          // fallback : on reporte la contribution sur les presets de base
          const fb = ARKIT_FALLBACK[arkitName] || {};
          def._presetFallback = mergePresets(def._presetFallback || {}, fb, arkit[arkitName]);
        }
      }

      this.em.registerExpression(expr);
    }
  }

  /**
   * Definit le viseme actif. Remet a zero le precedent.
   * @param {string} name nom du viseme francais (ex: 'a','y','PB','on','sil')
   * @param {number} weight 0..1
   */
  set(name, weight) {
    weight = clamp01(weight);

    // Optimisation : si meme viseme et meme poids, rien a faire.
    if (name === this.currentName && Math.abs(weight - this.currentWeight) < 0.005) return;

    // 1) reset des presets de bouche et de l'expression custom precedente.
    // On ne reset que si quelque chose etait actif (evite 5 setValue(0) inutiles au repos).
    if (this.currentName && this.currentName !== 'sil' && this.currentWeight > 0.001) {
      this._resetMouth();
    }

    this.currentName = name;
    this.currentWeight = weight;

    const def = FRENCH_VISEMES[name];
    if (!def || name === 'sil' || weight <= 0.001) {
      // Bouche au repos : s'assure que les presets sont bien a zero si on n'a pas encore resete.
      this._resetMouth();
      return;
    }

    // 2) appliquer les presets de base ponderes par le poids global.
    // On evite de creer un objet { ...spread } a chaque appel : on lit def.base directement.
    const base = def.base || _EMPTY;
    const fallback = def._presetFallback || _EMPTY;
    for (const preset of VRM_MOUTH_PRESETS_RESET) {
      const v = clamp01(((base[preset] || 0) + (fallback[preset] || 0)) * weight);
      if (v > 0) this.em.setValue(preset, v);
    }

    // 3) appliquer l'expression custom (ses binds ARKit reels)
    this.em.setValue(`fr_${name}`, weight);
  }

  /** Remet la bouche au repos (presets + custom courant). */
  _resetMouth() {
    for (const preset of VRM_MOUTH_PRESETS_RESET) {
      this.em.setValue(preset, 0);
    }
    if (this.currentName) {
      this.em.setValue(`fr_${this.currentName}`, 0);
    }
  }

  /** Liste des noms exposes a jarvis. */
  static names() {
    return [...FRENCH_VISEME_NAMES];
  }
}

// Objet vide partage pour eviter des allocations dans la boucle de rendu.
const _EMPTY = Object.freeze({});

function clamp01(x) {
  return x < 0 ? 0 : x > 1 ? 1 : x;
}

function mergePresets(into, add, scale) {
  for (const k in add) {
    into[k] = (into[k] || 0) + add[k] * (scale ?? 1);
  }
  return into;
}
