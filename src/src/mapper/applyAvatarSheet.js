import * as THREE from 'three';

/**
 * Mapper parametrique minimal : applique une "fiche avatar" structuree au VRM.
 * Pour l'instant : teint (peau), couleur des yeux, couleur des cheveux.
 * Les swaps de meshes (coiffure/tenue) sont des stubs documentes.
 *
 * Heuristique de ciblage des materiaux (VRM/MToon expose mesh+material names) :
 *  - peau     : materiau dont le nom contient skin/face/body/skn
 *  - cheveux  : hair/hairs/hair_*
 *  - yeux/iris: eye/iris/highlight exclu
 * On modifie la couleur de base sans toucher a la geometrie (non destructif).
 */

const SKIN_HINTS = ['skin', 'face', 'body', 'skn'];
const HAIR_HINTS = ['hair'];
const IRIS_HINTS = ['iris', 'eye'];
const IRIS_EXCLUDE = ['highlight', 'white', 'sclera', 'lash', 'brow'];

/**
 * @param {import('@pixiv/three-vrm').VRM} vrm
 * @param {object} sheet fiche structuree (voir CLAUDE.md). Champs lus :
 *   sheet.visage.teint        -> couleur peau (#hex ou nom connu)
 *   sheet.yeux.couleur        -> couleur iris
 *   sheet.cheveux.couleur     -> couleur cheveux
 *   sheet.cheveux.style       -> stub swap mesh
 *   sheet.tenue.*             -> stub swap mesh
 */
export function applyAvatarSheet(vrm, sheet = {}) {
  const applied = { skin: 0, hair: 0, iris: 0, stubs: [] };

  const teint = resolveColor(sheet?.visage?.teint);
  const couleurYeux = resolveColor(sheet?.yeux?.couleur);
  const couleurCheveux = resolveColor(sheet?.cheveux?.couleur);

  forEachMaterial(vrm, (mat, name) => {
    const n = name.toLowerCase();

    if (teint && matches(n, SKIN_HINTS)) {
      setMaterialColor(mat, teint);
      applied.skin++;
    }
    if (couleurCheveux && matches(n, HAIR_HINTS)) {
      setMaterialColor(mat, couleurCheveux);
      applied.hair++;
    }
    if (couleurYeux && matches(n, IRIS_HINTS) && !matches(n, IRIS_EXCLUDE)) {
      setMaterialColor(mat, couleurYeux);
      applied.iris++;
    }
  });

  // ---- STUBS de swap de mesh (a brancher avec le catalogue d'assets) ----
  if (sheet?.cheveux?.style) {
    applied.stubs.push(`coiffure:${sheet.cheveux.style} (swap mesh non implemente)`);
  }
  if (sheet?.tenue?.haut) {
    applied.stubs.push(`tenue.haut:${sheet.tenue.haut} (swap mesh non implemente)`);
  }
  if (sheet?.tenue?.bas) {
    applied.stubs.push(`tenue.bas:${sheet.tenue.bas} (swap mesh non implemente)`);
  }

  return applied;
}

/** Parcourt tous les materiaux du VRM avec leur nom. */
function forEachMaterial(vrm, cb) {
  vrm.scene.traverse((obj) => {
    if (!obj.isMesh) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const mat of mats) {
      if (!mat) continue;
      const name = mat.name || obj.name || '';
      cb(mat, name);
    }
  });
}

function matches(name, hints) {
  return hints.some((h) => name.includes(h));
}

/**
 * Applique une couleur en respectant le type de materiau.
 * MToon (three-vrm) expose .color via .uniforms ; les materiaux standard .color.
 */
function setMaterialColor(mat, color) {
  if (mat.color && mat.color.isColor) {
    mat.color.copy(color);
  }
  // MToon v3 : couleur de base = mat.color egalement (proxy gere par la lib),
  // mais on couvre le cas uniforms direct par securite.
  if (mat.uniforms?.litFactor?.value?.isColor) {
    mat.uniforms.litFactor.value.copy(color);
  }
  mat.needsUpdate = true;
}

/** Convertit un #hex ou un nom de couleur FR courant en THREE.Color. */
function resolveColor(input) {
  if (!input) return null;
  if (input instanceof THREE.Color) return input;

  const named = NAMED_COLORS[String(input).toLowerCase().trim()];
  const value = named || input;
  try {
    return new THREE.Color(value);
  } catch {
    return null;
  }
}

// Quelques couleurs FR utiles pour la fiche (cheveux/yeux/peau).
const NAMED_COLORS = {
  // cheveux
  'brun': '#4a3526', 'bruns': '#4a3526', 'brune': '#4a3526',
  'chatain': '#6b4a2f', 'chatains': '#6b4a2f',
  'blond': '#d8b878', 'blonde': '#d8b878', 'blonds': '#d8b878',
  'roux': '#a4502a', 'rousse': '#a4502a',
  'noir': '#1a1714', 'noirs': '#1a1714',
  'gris': '#9a9a9a', 'blanc': '#e9e6e0', 'blancs': '#e9e6e0',
  // yeux
  'vert': '#3f7d4f', 'verts': '#3f7d4f',
  'bleu': '#4a78b0', 'bleus': '#4a78b0',
  'marron': '#5a3b22', 'noisette': '#7a5a32',
  // peau / teint
  'clair': '#f0d2bd', 'claire': '#f0d2bd',
  'mat': '#c89878', 'mate': '#c89878',
  'fonce': '#7a5238', 'foncee': '#7a5238',
  'pale': '#f3ddcb'
};
