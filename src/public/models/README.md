# Modele VRM de test (a deposer ici)

L'app charge `./models/avatar.vrm` (donc `public/models/avatar.vrm`).
Aucun VRM n'est versionne dans le repo (binaire lourd + licence). Depose le tien ici.

## Contrainte
- **VRM 1.0 uniquement** (pas VRM 0.x). three-vrm v3 charge le 1.0 nativement.
- Licence **CC0 ou MIT** (VRoid Studio INTERDIT : clause juridique sur les apps generatrices).

## Ou trouver un VRM 1.0 CC0
1. **ToxSam / open-source-avatars** : https://github.com/ToxSam/open-source-avatars
   collection d'avatars CC0. Verifier que l'export est bien en VRM **1.0**.
2. **VRM Consortium - samples** : modeles de demo officiels (verifier la licence par fichier).
3. Tout VRM 1.0 dont tu detiens les droits, exporte en CC0/MIT.

> Si tu n'as qu'un VRM 0.x : convertis-le en 1.0 (UniVRM dans Unity, menu
> `VRM1 > Migrate`), ou utilise un export 1.0 d'origine. On ne supporte pas le 0.x.

## Verifier les blendshapes dans Blender (presence des formes de bouche)
On a besoin au minimum des 5 presets de bouche VRM (`aa`,`ih`,`ou`,`ee`,`oh`)
et idealement de blendshapes ARKit (`mouthClose`,`mouthPucker`,`mouthFunnel`...)
pour les consonnes francaises. Notre code synthetise les visemes manquants a
partir de ce qui existe, mais plus le modele a de formes, meilleur est le rendu.

Procedure rapide :
1. Installe l'add-on **VRM** pour Blender (`VRM_Addon_for_Blender`, gratuit).
2. `File > Import > VRM` et choisis ton fichier.
3. Selectionne le mesh du visage/tete, va dans l'onglet **Object Data Properties**
   (icone triangle vert) > section **Shape Keys**.
4. Verifie la liste des shape keys. Tu dois voir au moins des cles correspondant
   a la bouche. Les noms VRM presets apparaissent souvent comme expressions VRM
   (panneau VRM de l'add-on) ; les blendshapes ARKit apparaissent comme shape keys
   nommees `mouthClose`, `jawOpen`, `mouthPucker`, etc.
5. Bouge le curseur **Value** d'une shape key pour confirmer visuellement le mouvement.

Si seules les 5 formes de base existent : l'avatar parlera quand meme (les
bilabiales /p/b/m/ et labiodentales /f/v/ seront approximees), mais pour un
lip-sync francais optimal, prefere un modele avec les blendshapes ARKit bouche.

## Test rapide une fois le fichier depose
Depuis `src/` : `npm run dev` puis ouvre l'URL affichee. L'avatar apparait,
respire, cligne et te regarde. Utilise le panneau en bas pour tester les visemes.
