import { FRENCH_VISEMES, FRENCH_VISEME_NAMES } from '../visemes/frenchVisemes.js';

/**
 * Panneau de test : declenche emotions / visemes / fiches sans jarvis.
 * Sert uniquement a la validation visuelle. Non utilise en production.
 */
export function buildTestPanel(controller, blinking) {
  // ---- Palier de performance ----
  if (controller.performanceTierFull) {
    const { tier, reason, budget } = controller.performanceTierFull;
    const tierEl = document.createElement('div');
    tierEl.style.cssText =
      'margin-bottom:8px;padding:4px 8px;border-radius:4px;font-size:11px;' +
      `background:${tier === 'A' ? '#2a4a2a' : tier === 'B' ? '#4a3a10' : '#4a1a1a'};` +
      'color:#ddd;';
    tierEl.textContent = `Palier ${tier} — ${reason} — cible ${budget.targetFPS} fps`;
    // Insere avant le premier enfant du body (ou en debut du panneau).
    const wrap = document.getElementById('emotion-buttons') || document.body;
    wrap.parentElement?.insertBefore(tierEl, wrap);

    // Mise a jour FPS en live toutes les 2s.
    setInterval(() => {
      const fps = controller.getFPS?.() ?? 0;
      tierEl.textContent =
        `Palier ${tier} — ${fps.toFixed(0)} fps — ${reason}`;
    }, 2000);
  }
  // ---- Emotions ----
  const emoWrap = document.getElementById('emotion-buttons');
  for (const emo of controller.listEmotions()) {
    const b = document.createElement('button');
    b.textContent = emo;
    b.onclick = () => controller.setEmotion(emo);
    emoWrap.appendChild(b);
  }
  const blinkBtn = document.createElement('button');
  blinkBtn.textContent = 'cligner';
  blinkBtn.onclick = () => blinking?.trigger();
  emoWrap.appendChild(blinkBtn);

  // ---- Visemes (pulse 0.3s) ----
  const visWrap = document.getElementById('viseme-buttons');
  for (const name of FRENCH_VISEME_NAMES) {
    const b = document.createElement('button');
    b.textContent = name;
    b.title = FRENCH_VISEMES[name].label;
    b.onclick = () => {
      controller.setViseme(name, 1);
      setTimeout(() => controller.resetViseme(), 300);
    };
    visWrap.appendChild(b);
  }

  // ---- Fiches de test ----
  const sheets = {
    brune: {
      visage: { teint: 'clair' },
      yeux: { couleur: 'vert' },
      cheveux: { couleur: 'brun', style: 'bouclés' }
    },
    blonde: {
      visage: { teint: 'pale' },
      yeux: { couleur: 'bleu' },
      cheveux: { couleur: 'blond', style: 'long' }
    },
    reset: {}
  };
  document.querySelectorAll('[data-sheet]').forEach((btn) => {
    btn.onclick = () => {
      const res = controller.applySheet(sheets[btn.dataset.sheet] || {});
      console.log('applySheet ->', res);
    };
  });
}
