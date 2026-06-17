import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

/**
 * Construit la scene Three.js : renderer WebGL2, camera, lumieres, sol, controles.
 * Cadre par defaut : portrait (tete + buste), oriente "selfie".
 */
export function createScene(canvas) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance'
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setSize(window.innerWidth, window.innerHeight);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x1b1d23);

  const camera = new THREE.PerspectiveCamera(
    30,
    window.innerWidth / window.innerHeight,
    0.1,
    20
  );
  camera.position.set(0, 1.35, 1.4);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 1.32, 0);   // viser la tete
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 0.6;
  controls.maxDistance = 4;
  controls.update();

  // Lumieres : key + fill + ambient. Doux, stylise, pas photorealiste.
  const key = new THREE.DirectionalLight(0xffffff, 2.2);
  key.position.set(1, 2, 2);
  scene.add(key);

  const fill = new THREE.DirectionalLight(0xbfd2ff, 0.8);
  fill.position.set(-1.5, 1, 1);
  scene.add(fill);

  scene.add(new THREE.AmbientLight(0xffffff, 0.5));

  // Sol discret.
  const grid = new THREE.PolarGridHelper(2, 8, 4, 64, 0x303440, 0x262932);
  grid.position.y = 0;
  scene.add(grid);

  // Redimensionnement.
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  return { renderer, scene, camera, controls };
}
