/**
 * Table de mapping des visemes francais.
 *
 * Probleme : un VRM standard n'expose que 5 formes de bouche (aa/ih/ou/ee/oh).
 * C'est insuffisant pour le francais (voyelles arrondies /y/ /ø/, nasales, bilabiales...).
 *
 * Solution : on definit chaque viseme francais comme une COMBINAISON ponderee des
 * formes de bouche disponibles sur le modele. On enregistre ensuite ces combinaisons
 * comme des "expressions custom" VRM (voir visemeController.js) afin que jarvis puisse
 * appeler un nom phonetique stable, quel que soit le modele charge.
 *
 * `base`   : ponderation sur les presets VRM (aa, ih, ou, ee, oh).
 * `arkit`  : ponderation optionnelle sur des blendshapes ARKit (si le modele les a),
 *            pour les bilabiales/labiodentales que les 5 presets ne savent pas faire.
 * `label`  : libelle lisible pour l'UI de test.
 *
 * Tous les poids sont dans [0..1]. Le controleur normalise/clamp a l'application.
 */

// Noms des presets VRM 1.0 (formes de bouche de base disponibles partout).
export const VRM_MOUTH_PRESETS = ['aa', 'ih', 'ou', 'ee', 'oh'];

// Blendshapes ARKit utiles pour les consonnes visibles (bouche fermee/leverres).
// Optionnels : si absents du modele, on retombe sur une approximation via les presets.
export const ARKIT_MOUTH_SHAPES = [
  'mouthClose',
  'mouthFunnel',
  'mouthPucker',
  'jawOpen',
  'mouthLowerDownLeft',
  'mouthLowerDownRight',
  'mouthRollLower',
  'mouthRollUpper'
];

/**
 * Le jeu complet de visemes francais.
 * La cle est le nom STABLE que jarvis appellera : avatarController.setViseme('y', w).
 * On garde aussi le symbole API (X-SAMPA / lettre) pour la doc.
 */
export const FRENCH_VISEMES = {
  // ---- Repos ----
  sil: { label: 'silence / repos', base: {}, arkit: {} },

  // ---- Voyelles orales ----
  // /a/ patte    -> grande ouverture
  a:  { label: '/a/ (patte)',  base: { aa: 1.0 } },
  // /e/ ete      -> ouverture moyenne etiree
  e:  { label: '/e/ (ete)',    base: { ee: 0.85, ih: 0.2 } },
  // /ɛ/ pere     -> plus ouvert que /e/
  E:  { label: '/ɛ/ (pere)',   base: { ee: 0.55, aa: 0.4 } },
  // /i/ lit      -> tres etire, peu ouvert
  i:  { label: '/i/ (lit)',    base: { ih: 1.0 } },
  // /o/ beau     -> arrondi mi-ferme
  o:  { label: '/o/ (beau)',   base: { oh: 0.85, ou: 0.25 } },
  // /ɔ/ bord     -> arrondi mi-ouvert
  O:  { label: '/ɔ/ (bord)',   base: { oh: 0.7, aa: 0.25 } },
  // /u/ loup     -> arrondi ferme projete
  u:  { label: '/u/ (loup)',   base: { ou: 1.0 } },
  // /y/ lune     -> u francais : levres arrondies projetees + langue avant (i)
  y:  { label: '/y/ (lune)',   base: { ou: 0.8, ih: 0.35 }, arkit: { mouthPucker: 0.6 } },
  // /ø/ peu      -> eu ferme arrondi
  oe: { label: '/ø/ (peu)',    base: { ou: 0.45, ee: 0.4 }, arkit: { mouthPucker: 0.3 } },
  // /œ/ peur     -> eu ouvert arrondi
  OE: { label: '/œ/ (peur)',   base: { oh: 0.4, ee: 0.45 }, arkit: { mouthFunnel: 0.3 } },
  // schwa /ə/ le -> neutre legerement ouvert
  schwa: { label: '/ə/ (le)',  base: { ee: 0.25, oh: 0.15 } },

  // ---- Voyelles nasales (memes formes que l'orale proche) ----
  // /ɑ̃/ an
  an: { label: '/ɑ̃/ (an)',  base: { aa: 0.85, oh: 0.2 } },
  // /ɛ̃/ in
  in: { label: '/ɛ̃/ (in)',  base: { ee: 0.5, aa: 0.35 } },
  // /ɔ̃/ on
  on: { label: '/ɔ̃/ (on)',  base: { oh: 0.8, ou: 0.2 } },
  // /œ̃/ un
  un: { label: '/œ̃/ (un)',  base: { oh: 0.4, ee: 0.4 }, arkit: { mouthFunnel: 0.25 } },

  // ---- Consonnes a forte visibilite ----
  // Bilabiales /p/ /b/ /m/ : levres fermees
  PB: { label: '/p/ /b/ (bilabiale)', base: {}, arkit: { mouthClose: 1.0 } },
  m:  { label: '/m/ (bilabiale nasale)', base: {}, arkit: { mouthClose: 1.0, mouthRollLower: 0.2 } },
  // Labiodentales /f/ /v/ : levre inferieure sous les dents
  FV: { label: '/f/ /v/ (labiodentale)', base: { ih: 0.15 }, arkit: { mouthRollLower: 0.7, mouthLowerDownLeft: 0.3, mouthLowerDownRight: 0.3 } }
};

/**
 * Fallback : quand le modele n'a PAS le blendshape ARKit demande,
 * on approxime la consonne avec les presets de base disponibles.
 * Garantit que la bouche reagit meme sur un VRM minimal (5 presets seuls).
 */
export const ARKIT_FALLBACK = {
  mouthClose:        { /* bouche fermee */ },              // = tout a 0 (repos), suffisant
  mouthPucker:       { ou: 0.6 },
  mouthFunnel:       { oh: 0.5 },
  mouthRollLower:    { ih: 0.2 },
  mouthLowerDownLeft:  { aa: 0.15 },
  mouthLowerDownRight: { aa: 0.15 },
  mouthRollUpper:    {},
  jawOpen:           { aa: 0.5 }
};

/** Liste ordonnee des noms de visemes (pour generer l'UI de test). */
export const FRENCH_VISEME_NAMES = Object.keys(FRENCH_VISEMES);
