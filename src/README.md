# Brique 3D Avatar (VRM 1.0) — pour jarvis

Le **visuel** de l'avatar : rendu 3D dans le navigateur, comportements vivants,
et une interface stable que **jarvis** (LLM + voix + lip-sync) pilote de l'exterieur.

- Format : **VRM 1.0** uniquement
- Moteur : **Three.js 0.184** + **@pixiv/three-vrm 3.5.4** (MIT)
- 100 % local : aucun CDN, aucun appel reseau a l'execution. Tout est bundle.
- Cible : WebGL2 (desktop + mobile), pas de WebGPU requis.

## Lancer

```bash
cd src
npm install
# deposer un VRM 1.0 CC0 dans public/models/avatar.vrm  (voir public/models/README.md)
npm run dev
```

Ouvre l'URL affichee. L'avatar apparait, respire, cligne des yeux, suit la camera.
Le panneau en bas permet de declencher emotions et visemes a la main (test).

Build production : `npm run build` (sort dans `dist/`).

## Interface pour jarvis

Une fois charge, l'objet est expose en global : **`window.avatarController`**
(et `window.avatar` = `{ vrm, controller, behaviors }`).

```js
// Bouche / lip-sync (temps reel)
avatarController.setViseme('a', 1.0);   // nom francais, weight 0..1
avatarController.resetViseme();         // repos bouche

// Expression VRM brute (preset ou custom)
avatarController.setExpression('happy', 0.8);

// Emotion haut niveau
avatarController.setEmotion('happy');   // neutral|happy|sad|angry|surprised

// Mapper parametrique (fiche avatar)
avatarController.applySheet({
  visage:  { teint: 'clair' },
  yeux:    { couleur: 'vert' },
  cheveux: { couleur: 'brun', style: 'bouclés' }
});

// Introspection
avatarController.listVisemes();   // tous les noms de visemes
avatarController.listEmotions();  // toutes les emotions
```

Pour le lip-sync, jarvis appelle `setViseme(nom, poids)` au rythme des phonemes
detectes, en interpolant le poids (ex. monter a 1 puis redescendre vers 0 a la
transition). Appeler un nouveau viseme remet automatiquement le precedent a zero.

## Visemes francais exposes (noms EXACTS)

Chaque viseme est synthetise a partir des formes de bouche disponibles sur le
modele (presets VRM + ARKit si presents). Le nom est **stable** quel que soit le VRM.

| nom        | API phonetique | exemple   |
|------------|----------------|-----------|
| `sil`      | silence/repos  | (bouche fermee neutre) |
| `a`        | /a/            | patte     |
| `e`        | /e/            | ete       |
| `E`        | /ɛ/            | pere      |
| `i`        | /i/            | lit       |
| `o`        | /o/            | beau      |
| `O`        | /ɔ/            | bord      |
| `u`        | /u/            | loup      |
| `y`        | /y/            | lune      |
| `oe`       | /ø/            | peu       |
| `OE`       | /œ/            | peur      |
| `schwa`    | /ə/            | le        |
| `an`       | /ɑ̃/           | an        |
| `in`       | /ɛ̃/           | in        |
| `on`       | /ɔ̃/           | on        |
| `un`       | /œ̃/           | un        |
| `PB`       | /p/ /b/        | bilabiale |
| `m`        | /m/            | bilabiale nasale |
| `FV`       | /f/ /v/        | labiodentale |

> La table de correspondance (viseme -> formes de bouche ponderees) est dans
> `src/visemes/frenchVisemes.js`. C'est la **source de verite** : pour ajuster un
> son ou ajouter un viseme, modifier ce fichier uniquement.

## Emotions exposees

`neutral`, `happy`, `sad`, `angry`, `surprised`
(mapping vers les presets VRM dans `src/core/emotions.js`).

## Architecture (une responsabilite par fichier)

```
src/
  index.html, style.css
  src/
    main.js                     point d'entree : scene + boucle + branchements
    core/
      scene.js                  renderer / camera / lumieres / controles
      loader.js                 chargement et nettoyage du VRM 1.0
      AvatarController.js       INTERFACE PUBLIQUE pour jarvis
      emotions.js               mapping emotion -> presets VRM
    visemes/
      frenchVisemes.js          TABLE de mapping visemes FR (source de verite)
      visemeController.js       enregistre/pilote les visemes (expressions custom)
    behaviors/
      breathing.js              respiration (sinusoide sur le torse)
      blinking.js               clignement (timer aleatoire 3-6s)
      headMotion.js             micro-mouvements de tete (bruit sinusoidal)
      gaze.js                   regard camera (VRMLookAt target)
    mapper/
      applyAvatarSheet.js       teint/yeux/cheveux + stubs swap mesh
    ui/
      testPanel.js              panneau de test (hors production)
  public/models/                deposer avatar.vrm ici (voir son README)
```

## Notes performance (pour specialiste-performance)
- Bundle ~198 kB gzip (three + three-vrm), normal.
- `VRMUtils.combineSkeletons/combineMorphs` appliques au chargement (moins de draw calls).
- `setPixelRatio` plafonne a 2 ; lumieres simples (2 directionnelles + ambiante).
- Point a surveiller : le nombre de polygones du VRM choisi et le poids des textures
  (a ajuster cote asset, pas cote code).
