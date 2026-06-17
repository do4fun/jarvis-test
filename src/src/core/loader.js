import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { VRMLoaderPlugin, VRMUtils } from '@pixiv/three-vrm';

/**
 * Charge un fichier VRM 1.0 et renvoie l'objet VRM de @pixiv/three-vrm v3.
 * Une responsabilite : charger et nettoyer.
 *
 * @param {string} url chemin local du .vrm (servi par Vite, pas de CDN)
 * @param {(ratio:number)=>void} [onProgress]
 * @returns {Promise<import('@pixiv/three-vrm').VRM>}
 */
export async function loadVRM(url, onProgress) {
  const gltfLoader = new GLTFLoader();
  gltfLoader.register((parser) => new VRMLoaderPlugin(parser));

  const gltf = await gltfLoader.loadAsync(url, (ev) => {
    if (onProgress && ev.total) onProgress(ev.loaded / ev.total);
  });

  const vrm = gltf.userData.vrm;
  if (!vrm) {
    throw new Error('Fichier charge mais sans donnees VRM (VRM 1.0 attendu).');
  }

  // Optimisations recommandees par three-vrm.
  VRMUtils.removeUnnecessaryVertices(gltf.scene);
  VRMUtils.combineSkeletons(gltf.scene);
  VRMUtils.combineMorphs(vrm);

  // Le modele ne doit pas etre frustum-culled (les bras leves disparaitraient).
  vrm.scene.traverse((obj) => {
    obj.frustumCulled = false;
  });

  return vrm;
}
