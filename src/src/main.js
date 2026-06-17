import * as THREE from 'three';
import { createScene } from './core/scene.js';
import { loadVRM } from './core/loader.js';
import { AvatarController } from './core/AvatarController.js';
import { Breathing } from './behaviors/breathing.js';
import { Blinking } from './behaviors/blinking.js';
import { HeadMotion } from './behaviors/headMotion.js';
import { Gaze } from './behaviors/gaze.js';
import { buildTestPanel } from './ui/testPanel.js';
import {
  detectPerformanceTier,
  applyTierToRenderer,
  applyTierToVRM
} from './core/performanceTier.js';

const canvas = document.getElementById('avatar-canvas');
const statusEl = document.getElementById('status');

// ── 1. Detecter le palier AVANT de creer le renderer ──────────────────────
const tierResult = detectPerformanceTier();
console.info(
  `[performance] Palier ${tierResult.tier} — ${tierResult.reason}`,
  tierResult.scores
);

const { renderer, scene, camera, controls } = createScene(canvas);

// Applique immediatement le pixelRatio et les reglages renderer du palier.
applyTierToRenderer(renderer, tierResult);

// ── 2. Chemin du VRM ──────────────────────────────────────────────────────
const VRM_URL = './models/avatar.vrm';

let avatar = null;       // { vrm, controller, behaviors[] }
const clock = new THREE.Clock();

// ── 3. Moniteur FPS leger ─────────────────────────────────────────────────
// Fenetre glissante de 60 frames. Alerte console si on chute sous le seuil.
const _fpsSamples = new Float32Array(60);
let _fpsSampleIdx = 0;
let _fpsAvg = 60;
const _fpsThreshold = tierResult.budget.targetFPS * 0.75; // alerte si < 75% cible
let _fpsAlertCooldown = 0;

function _trackFPS(delta) {
  if (delta <= 0) return;
  _fpsSamples[_fpsSampleIdx % 60] = 1 / delta;
  _fpsSampleIdx++;
  if (_fpsSampleIdx % 60 === 0) {
    let sum = 0;
    for (let i = 0; i < 60; i++) sum += _fpsSamples[i];
    _fpsAvg = sum / 60;
    _fpsAlertCooldown -= 60;
    if (_fpsAvg < _fpsThreshold && _fpsAlertCooldown <= 0) {
      console.warn(
        `[performance] FPS moyen ${_fpsAvg.toFixed(1)} < seuil ${_fpsThreshold} (palier ${tierResult.tier})`
      );
      _fpsAlertCooldown = 300; // silence 5s (300 frames)
    }
  }
}

function setStatus(msg) {
  if (statusEl) statusEl.textContent = msg;
}

async function boot() {
  setStatus('Chargement du modele VRM...');
  let vrm;
  try {
    vrm = await loadVRM(VRM_URL, (r) => setStatus(`Chargement ${Math.round(r * 100)}%`));
  } catch (err) {
    console.error(err);
    setStatus('VRM introuvable. Depose un VRM 1.0 CC0 dans src/public/models/avatar.vrm (voir README).');
    return;
  }

  scene.add(vrm.scene);
  vrm.scene.rotation.y = Math.PI; // faire face a la camera

  // Applique les reglages VRM du palier (spring bones, precision).
  applyTierToVRM(vrm, tierResult);

  const controller = new AvatarController(vrm);

  // Expose le palier detecte sur le controller pour l'UI et les agents.
  controller.performanceTier      = tierResult.tier;
  controller.performanceBudget    = tierResult.budget;
  controller.performanceTierFull  = tierResult;
  /** Retourne les fps moyens mesures en temps reel. */
  controller.getFPS = () => _fpsAvg;

  const behaviors = [
    new Breathing(vrm),
    new Blinking(vrm),
    new HeadMotion(vrm),
    new Gaze(vrm, camera)
  ];

  controller.setEmotion('neutral');

  avatar = { vrm, controller, behaviors };

  // Exposition globale pour jarvis (et pour le panneau de test).
  window.avatarController = controller;
  window.avatar = avatar;

  buildTestPanel(controller, behaviors.find((b) => b instanceof Blinking));

  setStatus(
    `Avatar pret — Palier ${tierResult.tier} (${tierResult.budget.targetFPS} fps cible). ` +
    `window.avatarController disponible.`
  );
}

function animate() {
  requestAnimationFrame(animate);
  const delta = clock.getDelta();

  _trackFPS(delta);

  if (avatar) {
    for (const b of avatar.behaviors) b.update(delta);

    // En palier C les spring bones sont desactives pour economiser le CPU/GPU.
    if (avatar.vrm._springBoneDisabled) {
      // Update VRM sans spring bones : on appelle les sous-systemes manuellement.
      avatar.vrm.expressionManager?.update();
      avatar.vrm.lookAt?.update(delta);
      // humanoid.update() si expose (three-vrm v3).
      avatar.vrm.humanoid?.update?.();
    } else {
      avatar.vrm.update(delta); // applique expressions, lookAt, springbones
    }
  }

  controls.update();
  renderer.render(scene, camera);
}

boot();
animate();
