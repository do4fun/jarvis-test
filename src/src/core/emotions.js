/**
 * Mapping emotion -> expressions VRM presets.
 * jarvis envoie une emotion de haut niveau ; on la traduit en poids d'expressions.
 * Les noms 'happy','angry','sad','relaxed','surprised','neutral' sont les presets VRM 1.0.
 */
export const EMOTION_PRESETS = {
  neutral:   { happy: 0,    angry: 0,   sad: 0,   relaxed: 0.15, surprised: 0   },
  happy:     { happy: 0.9,  relaxed: 0.2 },
  sad:       { sad: 0.85,   relaxed: 0.1 },
  angry:     { angry: 0.85 },
  surprised: { surprised: 0.9 }
};

export const EMOTION_NAMES = Object.keys(EMOTION_PRESETS);

// Tous les presets d'emotion qu'on peut avoir a remettre a zero.
export const ALL_EMOTION_KEYS = ['happy', 'angry', 'sad', 'relaxed', 'surprised'];
