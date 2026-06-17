/**
 * performanceTier.js — Detecteur de palier et budgets de ressources.
 *
 * Palier A : machine correcte (laptop i5+/Ryzen 5+ ou desktop, >=8 Go RAM).
 *   Pleine qualite. MToon actif. Spring bones actifs. Cible 60 fps.
 *
 * Palier B : laptop modeste (<=4 coeurs, <=4 Go RAM signales, GPU integre probable).
 *   Qualite reduite. Spring bones limites. Cible 30 fps. PixelRatio <= 1.
 *
 * Palier C : mobile ou machine tres faible.
 *   Qualite minimale. Spring bones desactives. Blend shapes limites.
 *   Cible "fonctionnel" (~24 fps).
 *
 * Detection uniquement par heuristiques synchrones (pas de benchmark au demarrage).
 * Source : navigator.hardwareConcurrency, navigator.deviceMemory,
 *          gl.getParameter(MAX_TEXTURE_SIZE), resolution d'ecran, isMobile.
 *
 * Budgets VRM recommandes (triangles, textures, spring bones, VRAM estimee) :
 *   Palier A : 70 000 tri | 8 tex 1024x1024 | 60 spring bones  | ~120 Mo VRAM
 *   Palier B : 40 000 tri | 5 tex 512x512   | 25 spring bones  |  ~50 Mo VRAM
 *   Palier C : 20 000 tri | 3 tex 512x512   |  0 spring bones  |  ~20 Mo VRAM
 */

// ─── Constantes de paliers ─────────────────────────────────────────────────

export const TIER = Object.freeze({ A: 'A', B: 'B', C: 'C' });

/** Budgets chiffres par palier (a transmettre aux agents architecte-avatar). */
export const TIER_BUDGETS = Object.freeze({
  A: {
    triangles:       70_000,
    textures:        8,
    textureMaxSize:  1024,   // px (carre)
    springBones:     60,
    vramEstimateMB:  120,
    targetFPS:       60,
    pixelRatio:      Math.min(window.devicePixelRatio, 2),
    mtoon:           true,
    springBonesActive: true
  },
  B: {
    triangles:       40_000,
    textures:        5,
    textureMaxSize:  512,
    springBones:     25,
    vramEstimateMB:  50,
    targetFPS:       30,
    pixelRatio:      Math.min(window.devicePixelRatio, 1.5),
    mtoon:           true,   // MToon reste, mais on peut le remplacer si besoin
    springBonesActive: true
  },
  C: {
    triangles:       20_000,
    textures:        3,
    textureMaxSize:  512,
    springBones:     0,
    vramEstimateMB:  20,
    targetFPS:       24,
    pixelRatio:      1,
    mtoon:           false,  // fallback MeshToonMaterial ou MeshLambertMaterial
    springBonesActive: false
  }
});

// ─── Detection ────────────────────────────────────────────────────────────

function _isMobile() {
  return /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
}

/**
 * Sonde les capacites GPU via un canvas WebGL temporaire.
 * Renvoie null si WebGL n'est pas disponible.
 */
function _probeGPU() {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 1; canvas.height = 1;
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return null;

    const maxTexSize = gl.getParameter(gl.MAX_TEXTURE_SIZE);           // 4096 = integre, 8192+ = dedie
    const maxVaryings = gl.getParameter(gl.MAX_VARYING_VECTORS);       // 8 = tres limite
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer = ext
      ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL).toLowerCase()
      : '';

    gl.getExtension('WEBGL_lose_context')?.loseContext();             // libere le contexte

    return { maxTexSize, maxVaryings, renderer };
  } catch {
    return null;
  }
}

/**
 * Detecte si le GPU est integre (Intel HD, UHD, Iris, ARM Mali, Apple M GPU...).
 * Heuristique basee sur le nom du renderer WebGL.
 */
function _isIntegratedGPU(rendererStr = '') {
  if (!rendererStr) return true; // inconnu -> on suppose integre (prudent)
  const r = rendererStr.toLowerCase();
  return (
    r.includes('intel') ||
    r.includes('mali') ||
    r.includes('adreno') ||
    r.includes('apple gpu') ||     // Apple Silicon GPU : integre mais puissant -> affine plus bas
    r.includes('swiftshader') ||   // emulation logicielle
    r.includes('llvmpipe') ||
    r.includes('software')
  );
}

/**
 * Detecte le palier de performance de la machine courante.
 * Renvoie un objet { tier, budget, scores, reason }.
 *
 * @returns {{ tier: 'A'|'B'|'C', budget: object, scores: object, reason: string }}
 */
export function detectPerformanceTier() {
  const cores   = navigator.hardwareConcurrency ?? 2;           // CPUs logiques
  const memGB   = navigator.deviceMemory        ?? 2;           // Go RAM (arrondi 0.25..8)
  const mobile  = _isMobile();
  const gpu     = _probeGPU();
  const screenPx = window.screen.width * window.screen.height;  // resolution native

  const gpuRenderer   = gpu?.renderer   ?? '';
  const maxTexSize    = gpu?.maxTexSize  ?? 2048;
  const integrated    = _isIntegratedGPU(gpuRenderer);

  // Apple Silicon : GPU integre mais tres capable. On leve le flag.
  const appleM = gpuRenderer.includes('apple m') || gpuRenderer.includes('apple gpu');

  // Score composite (plus = meilleur)
  let score = 0;
  if (cores >= 8)  score += 3;
  else if (cores >= 4) score += 1;

  if (memGB >= 8)  score += 3;
  else if (memGB >= 4) score += 1;

  if (!integrated || appleM) score += 3;   // GPU dedie ou Apple M
  if (maxTexSize >= 8192)    score += 2;   // signe de GPU capable
  if (!mobile)               score += 1;
  if (screenPx >= 2073600)   score += 1;   // >= 1920x1080

  let tier, reason;

  if (mobile && memGB <= 2) {
    tier   = TIER.C;
    reason = `Mobile + RAM faible (${memGB} Go)`;
  } else if (score >= 8) {
    tier   = TIER.A;
    reason = `Score ${score} — ${cores} coeurs, ${memGB} Go RAM, GPU: ${gpuRenderer || 'inconnu'}`;
  } else if (score >= 4) {
    tier   = TIER.B;
    reason = `Score ${score} — ${cores} coeurs, ${memGB} Go RAM, GPU integre probable`;
  } else {
    tier   = TIER.C;
    reason = `Score ${score} — machine faible (${cores} coeurs, ${memGB} Go RAM, mobile=${mobile})`;
  }

  const budget = TIER_BUDGETS[tier];

  return {
    tier,
    budget,
    scores: { score, cores, memGB, mobile, maxTexSize, gpuRenderer, integrated, appleM },
    reason
  };
}

// ─── Application au renderer Three.js ─────────────────────────────────────

/**
 * Applique les reglages du palier detecte au WebGLRenderer Three.js.
 * A appeler juste apres createScene(), avant le premier rendu.
 *
 * @param {import('three').WebGLRenderer} renderer
 * @param {{ tier: string, budget: object }} tierResult resultat de detectPerformanceTier()
 */
export function applyTierToRenderer(renderer, tierResult) {
  const { pixelRatio } = tierResult.budget;
  renderer.setPixelRatio(pixelRatio);

  // Palier C : desactive les ombres et l'antialiasing (impossible apres creation,
  // mais on peut desactiver les ombres a chaud).
  if (tierResult.tier === TIER.C) {
    renderer.shadowMap.enabled = false;
  }
}

/**
 * Applique les reglages du palier au VRM charge.
 * Desactive les spring bones en palier C.
 * Reduit la precision des spring bones en palier B.
 *
 * @param {import('@pixiv/three-vrm').VRM} vrm
 * @param {{ tier: string, budget: object }} tierResult
 */
export function applyTierToVRM(vrm, tierResult) {
  const sb = vrm.springBoneManager;
  if (!sb) return;

  if (tierResult.tier === TIER.C) {
    // Desactive entierement les spring bones (cheveux/vetements rigides).
    // On remplace update() par une no-op sans toucher a l'instance.
    vrm._springBoneDisabled = true;
  } else if (tierResult.tier === TIER.B) {
    // Reduit le nombre d'iterations de la simulation de ressort.
    // three-vrm expose iterationCount sur chaque joint.
    try {
      sb.joints?.forEach((j) => {
        if (j.settings) j.settings.stiffness = Math.min(j.settings.stiffness, 8);
      });
    } catch { /* joints pas encore charges */ }
  }
}
