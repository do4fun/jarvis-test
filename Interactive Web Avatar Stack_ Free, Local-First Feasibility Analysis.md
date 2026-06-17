# Veille technologique & rapport de décision — Avatar virtuel interactif web (gratuit, 100% local, laptop ordinaire)

## TL;DR

- **Faisabilité globale : FEU ORANGE.** Une stack 100% gratuite, open-source et entièrement locale est réaliste, mais PAS dans le navigateur seul sur un laptop sans GPU : le LLM, le STT et le TTS de qualité doivent tourner sur un petit backend local (Python/Ollama), tandis que le rendu 3D et le lip-sync tournent dans le navigateur (Three.js).
- **Évitez Ready Player Me** (Netflix le rachète et, selon TechCrunch, 19 déc. 2025, *« Ready Player Me will be winding down its services on January 31, 2026, including its online avatar creation tool, PlayerZero »*) et tout format propriétaire. Construisez sur des standards ouverts : **VRM** (avatar), **GLB/glTF** (format), **Three.js** (rendu MIT), **Piper/Kokoro** (TTS), **faster-whisper + Silero VAD** (écoute), **Ollama + un petit modèle 3-8B** (cerveau).
- **Les trois décisions à valider avant de coder** : (1) architecture navigateur-seul vs navigateur+backend local ; (2) source de l’avatar (VRoid/VRM vs MPFB/MakeHuman) ; (3) méthode de lip-sync français (audio-amplitude temps réel vs timestamps de mots).

## Key Findings

1. **« Génération depuis texte » n’existe pas clé-en-main en gratuit+local.** Aucun outil libre ne fait « texte → avatar 3D habillé » de bout en bout. L’approche réaliste (et celle que vous décrivez) = **base humanoïde paramétrique fixe + habillage piloté par paramètres**, le LLM se contentant de traduire la description texte en paramètres (couleur de cheveux, vêtements, morphologie). Les deux briques de base ouvertes sont **VRoid Studio (VRM)** et **MPFB/MakeHuman (GLB, assets CC0)**.
1. **Ready Player Me est éliminé.** Netflix a racheté RPM (annonce 19 décembre 2025, RPM avait levé 72 M$ auprès d’a16z, Endeavor, Konvoy ; son équipe d’~20 personnes rejoint Netflix) et les services ferment le 31 janvier 2026 — exactement le risque « dépendance propriétaire qui ferme » à éviter. C’est aussi un appel à la prudence sur Avaturn (cloud, propriétaire).
1. **Le français est le point dur.** La plupart des TTS et modules de lip-sync sont optimisés pour l’anglais. Kokoro n’a qu’une seule voix française (ff_siwis, notée grade « C+ », entraînée sur moins de ~100 minutes d’audio FR) et son model card officiel qualifie le support non-anglais de « mince » ; Piper a plusieurs bonnes voix françaises. HeadTTS (la solution Kokoro+visèmes dans le navigateur) ne supporte que l’anglais aujourd’hui.
1. **Le lip-sync temps réel le plus robuste pour le français est audio-amplitude** (wawa-lipsync, langue-indépendant) plutôt que basé phonèmes. Pour de la précision, faster-whisper/WhisperX peuvent récupérer des timestamps de mots en français à partir de l’audio TTS généré (WhisperX utilise un modèle d’alignement français dédié `VOXPOPULI_ASR_BASE_10K_FR`, ~±50 ms).
1. **Sur laptop sans GPU dédié, tout tient en RAM** avec un modèle LLM 3-4B quantifié (~3-4 Go) + Whisper small/base + Piper. Mais 8 Go de RAM est serré : 16 Go est le confort réel.

## Details — brique par brique

### Brique 1 — Avatar 3D paramétrique depuis texte

- **VRoid Studio (→ format VRM)** : gratuit (Windows/macOS/iPad), aucune compétence 3D requise, sliders intuitifs. Export VRM 0.0 et VRM 1.0.  **Licence très permissive** : pixiv autorise l’usage commercial des meshes/textures/presets fournis, la vente du modèle, l’édition hors VRoid (Article 11 des Guidelines). VRM embarque ses métadonnées de licence dans le fichier — standard ouvert.
- **Format VRM** : extension ouverte de **glTF 2.0** (Khronos), rig humanoïde standardisé + blendshapes + métadonnées de licence. VRM 1.0 lancé septembre 2022 ; le Khronos Group a rejoint le VRM Consortium en octobre 2024. C’est LE standard ouvert à privilégier (anti-lock-in). Un fichier VRM pèse typiquement 5-50 Mo.
- **@pixiv/three-vrm** : licence **MIT**, charge les VRM dans Three.js, supporte WebGL et WebGPU, version 3.x (3.4.1), activement maintenu (copyright 2019-2025 pixiv), compatible Three.js ≥ r137.
- **MPFB2 / MakeHuman** : générateur humanoïde paramétrique open-source pour Blender. Code **GPLv3**, mais **assets (mesh de base, morphs, skins) en CC0**  → sorties utilisables commercialement sans restriction (la MakeHuman team ne revendique aucun droit sur les sorties). Contrôle paramétrique (âge, genre, morphologie), rigging automatique, compatible Mixamo, export GLB/glTF/FBX/USD/Alembic. Version 2.0.16 (juin 2026), compatible Blender 4.2+, ~20 ans de communauté.
- **Avaturn** : génère des avatars réalistes depuis photo, mais **propriétaire, cloud, gratuit seulement en non-commercial** → écarté pour « 100% local » et anti-lock-in. (Leur nouveau modèle AVTR-1 open-weights exige un GPU type A100 par session — hors cible laptop ; son rendu/streamer est en PolyForm Noncommercial.)
- **TalkingHead.js** : ce n’est pas un générateur d’avatar mais un moteur d’animation/lip-sync (voir brique 3). Il consomme des GLB rigués (Mixamo + visèmes ARKit/Oculus).

**→ RECOMMANDATION : VRoid Studio (export VRM) chargé via @pixiv/three-vrm.** Aucune compétence 3D, standard ouvert glTF, licence permissive, fichier auto-documenté. Le LLM génère les paramètres d’habillage. *Alternative si rendu réaliste (non-anime) requis : MPFB2 (assets CC0) avec export GLB.*

### Brique 2 — Synthèse vocale (TTS) locale française

- **Piper (OHF-Voice/piper1-gpl)** : TTS neural rapide, **plusieurs voix françaises** (siwis, tom, upmc, qualités low/medium/high). Tourne sur CPU modeste  (conçu pour Raspberry Pi). Modèles ONNX ~20-60 Mo/voix. **ATTENTION licence : le nouveau dépôt est GPL-3.0** (depuis v1.3.0, juillet 2025, car espeak-ng est embarqué directement). L’ancien dépôt rhasspy/piper était MIT mais est archivé (oct. 2025). Une fork MIT existe (ayutaz/piper-plus, G2P couvrant le FR, mais modèles incompatibles avec les voix standard). Sorties d’alignement phonème uniquement « expérimentales » (docs/ALIGNMENTS.md).
- **Kokoro TTS (82M params)** : **Apache 2.0** (vraiment libre, usage commercial OK, entraîné pour ~400 $ sur GPU A100), excellente qualité, tourne CPU (3-11× temps réel)  et navigateur (WebGPU/WASM, ~80-82 Mo INT8 en cache IndexedDB). 50 voix sur 8 langues (en/en-gb/es/fr/hi/it/ja/zh). **MAIS une seule voix française (ff_siwis, grade C+)** et support non-anglais « mince » selon le model card officiel hexgrad/Kokoro-82M.
- **XTTS v2 / Coqui** : **éliminé pour usage commercial** — licence CPML non-commercial e,   et Coqui a fermé en janvier 2024 (plus de licence commerciale vendable). Reste utilisable en non-commercial via la fork idiap/coqui-ai-TTS.  Supporte le français + clonage de voix (réf. 6s), mais plus lourd (467M params, GPU recommandé).
- **HeadTTS** (Kokoro+visèmes navigateur, MIT) : parfait pour lip-sync mais **anglais uniquement** aujourd’hui (README : *« English is currently the only supported language »*).

**→ RECOMMANDATION : Piper (voix française medium) côté backend local.** Meilleures voix françaises, ultra-léger CPU. Si la licence GPL-3.0 pose problème pour votre distribution, basculez sur **Kokoro (Apache 2.0)** en acceptant une seule voix FR, ou la fork MIT piper-plus. *Pour le navigateur pur : Kokoro via WebGPU.*

### Brique 3 — Lip-sync temps réel navigateur

- **wawa-lipsync** : **MIT**, TypeScript, temps réel via Web Audio API (AnalyserNode), **langue-indépendant** (analyse l’amplitude/fréquence audio, pas le texte) → fonctionne nativement en français.  Conçu pour Three.js/React Three Fiber.  Aucun serveur.  Idéal pour avatar IA parlant.  Projet jeune (v0.0.x) mais minimal et fiable.
- **TalkingHead.js** : **MIT**, classe JS complète (rendu Three.js + lip-sync + respiration/clignement/contact visuel intégrés). **Module de lip-sync français intégré (lipsync-fr.mjs) depuis v1.7.0 (déc. 2025, contribution @StephanWald)**. Mais nécessite des timestamps de mots du TTS, et embarque par défaut une logique Google TTS  (à remplacer par votre pipeline local). Précision FR non publiée (~80% estimé, par analogie au module anglais rule-based).
- **rhubarb-lip-sync** : **MIT**, mais outil CLI desktop (port WASM existant), orienté pré-calcul hors-ligne, faible sur le non-anglais (reconnaissance via PocketSphinx anglais ; mode « phonetic » pour les autres langues). Pas adapté au temps réel conversationnel.
- **Visèmes Oculus/ARKit** : standard de blendshapes (15 visèmes : aa, E, I, O, U, PP, SS, TH, CH, FF, kk, nn, RR, DD, sil) — c’est la cible commune de toutes ces solutions, intégré nativement aux VRM et aux GLB RPM/Avaturn.

**→ RECOMMANDATION : wawa-lipsync (MIT, audio-amplitude, langue-indépendant).** C’est la voie la plus robuste pour le français et la plus simple : il suffit de lui passer le flux audio du TTS. *Alternative tout-en-un : TalkingHead.js (gère aussi respiration/clignement/regard), mais demande des timestamps de mots et un peu plus d’intégration.*

### Brique 4 — LLM local (le « cerveau »)

- **Ollama** : runtime le plus simple pour faire tourner des LLM locaux (CPU/GPU/Apple Silicon), API HTTP locale, quantization Q4_K_M par défaut. C’est la couche recommandée.
- **Meilleurs petits modèles avec bon français** (quantifiés Q4_K_M via Ollama) :
  - **Gemma (Google)** — famille 2B/3B/4B optimisée on-device ; Gemma 3 2B atteint 40-60 tokens/s sur CPU laptop, contexte 128K, multilingue, licence Gemma (usage commercial autorisé).
  - **Qwen (Alibaba)** — fort en multilingue (29 langues natives dont français), **Apache 2.0**, versions 4B/7B, contexte 128K, mode JSON.
  - **Mistral (français, Apache 2.0)** — éditeur français, narratif clair, idéal souveraineté/RGPD (provenance UE).
  - **Phi (Microsoft, MIT)** — Phi-4-mini 3.8B, ~2.5-3.5 Go RAM en Q4_K_M, le seul vraiment confortable sous 8 Go (68% MMLU).
- **Besoins RAM** : un 3-4B en Q4 ≈ 3-4 Go RAM ; un 7-8B ≈ 6-7 Go (tendu sous 8 Go, OK sous 16 Go). GPU dédié ou Apple Silicon = beaucoup plus de tokens/s et autorise les 7-8B confortablement.

**→ RECOMMANDATION : Ollama + un modèle 3-4B (Qwen ou Gemma) en Q4_K_M.** Bon français, ~3-4 Go RAM, tourne sur CPU. Sous 8 Go privilégiez **Phi-4-mini ou Gemma 2B** ; avec 16 Go ou GPU/Apple Silicon, montez à **Qwen 7B / Mistral 7B** pour de meilleures réponses. Préférez Apache 2.0/MIT (Qwen, Mistral, Phi) pour la sérénité de licence.

### Brique 5 — Reconnaissance vocale (STT) + VAD

- **faster-whisper (SYSTRAN)** : réimplémentation Whisper via CTranslate2, **MIT** ; README officiel : *« up to 4 times faster than openai/whisper for the same accuracy while using less memory »*, avec quantization 8 bits possible sur CPU et GPU. Supporte `word_timestamps=True`  (renvoie `Word(start, end, word, probability)`) et le français (`language="fr"`). Modèles : tiny (75 Mo)  → small (~2 Go RAM) → large-v3 (~10 Go float32, ~1.5-4 Go quantifié INT8). **small est le sweet spot CPU**.
- **whisper.cpp** : port C/C++ (MIT, ggml), encore plus économe en RAM sur CPU, accélération Metal/CUDA/Vulkan/OpenVINO/Core ML. Idéal embarqué/Apple Silicon (Encoder sur Neural Engine = >3× plus rapide).
- **Whisper (OpenAI, MIT)** : implémentation de référence, 99 langues dont français, mais plus lourde que les deux ci-dessus.
- **transformers.js (Apache 2.0)** : fait tourner Whisper **dans le navigateur** (WebGPU/WASM) ; ~70% des navigateurs  supportent WebGPU (oct. 2024). tiny/base seulement de façon réaliste en navigateur ; WASM est 2-5× temps réel (lent), WebGPU 3-5× plus rapide. Whisper-base ONNX ~145 Mo.
- **Moonshine** : STT léger orienté temps réel/commandes,  présent dans transformers.js.
- **Silero VAD** : **MIT**, modèle de détection d’activité vocale ; README : modèle JIT *« around one megabyte »* et *« One audio chunk (30+ ms) takes less than 1ms to be processed on a single CPU thread »*, multilingue (100+ langues), zéro télémétrie/clé/lock-in. Versions PyTorch et ONNX (ricky0123/vad-web pour le navigateur). Indispensable pour savoir quand l’utilisateur parle.

**→ RECOMMANDATION : faster-whisper (modèle small, français) + Silero VAD, côté backend local.** Meilleur compromis vitesse/qualité/RAM sur CPU, timestamps de mots disponibles. *Pour le navigateur pur : transformers.js + Whisper base + Silero VAD (vad-web), en acceptant une latence plus élevée.*

### Brique 6 — Rendu 3D navigateur

- **Three.js** : **MIT** (copyright 2010-2026 three.js authors), la bibliothèque de référence (~300× plus de téléchargements hebdo que les concurrents, 2000+ contributeurs), WebGL2 + **WebGPU sans config depuis r171 (sept. 2025)**, écosystème immense (React Three Fiber, Drei). @pixiv/three-vrm, TalkingHead.js et wawa-lipsync sont tous bâtis dessus. 100% open-source, pas de couche propriétaire → anti-lock-in.
- **Babylon.js** : **Apache 2.0**, moteur  « batteries incluses » (physique, audio, XR,  inspecteur), backend WebGPU mature et précoce, soutenu par Microsoft. Plus lourd, plus opinionné.
- Les deux tournent desktop ET mobile, WebGL avec fallback. Mobile : WebGPU arrive (Safari 26, sept. 2025) mais WebGL reste le filet de sécurité.

**→ RECOMMANDATION : Three.js (MIT).** L’écosystème avatar (three-vrm, TalkingHead, wawa-lipsync) est entièrement bâti dessus, talent pool énorme, anti-lock-in maximal. *Babylon.js seulement si vous voulez un moteur de jeu complet clé-en-main.*

## Tableau de décision

|Brique                |Outil recommandé                             |Licence                                             |Besoin matériel                          |Pourquoi (en une phrase)                                               |
|----------------------|---------------------------------------------|----------------------------------------------------|-----------------------------------------|-----------------------------------------------------------------------|
|Avatar 3D paramétrique|**VRoid Studio → VRM** (via @pixiv/three-vrm)|VRoid permissive / three-vrm MIT / VRM = glTF ouvert|Création desktop ; rendu navigateur léger|Aucune compétence 3D, standard ouvert auto-documenté, anti-lock-in.    |
|TTS français          |**Piper** (voix FR medium)                   |GPL-3.0 (fork MIT dispo)                            |CPU seul, ~20-60 Mo/voix                 |Meilleures voix françaises libres, ultra-léger CPU.                    |
|Lip-sync temps réel   |**wawa-lipsync**                             |MIT                                                 |Navigateur (Web Audio API), CPU          |Basé audio = langue-indépendant donc marche en français, aucun serveur.|
|LLM (cerveau)         |**Ollama + Qwen/Gemma 3-4B Q4**              |Apache 2.0 / Gemma                                  |CPU, 3-4 Go RAM (16 Go conseillé)        |Bon français, tourne sur laptop sans GPU.                              |
|STT + VAD             |**faster-whisper (small) + Silero VAD**      |MIT + MIT                                           |CPU, ~2 Go RAM (+~1 Mo VAD)              |Rapide, français, timestamps de mots, VAD 1 Mo.                        |
|Rendu 3D              |**Three.js**                                 |MIT                                                 |WebGL2/WebGPU, desktop+mobile            |Écosystème avatar entièrement bâti dessus, anti-lock-in.               |

## Liste des risques

- **8 Go de RAM = tendu.** Un LLM 7-8B + Whisper + TTS + navigateur 3D simultanément dépasse 8 Go. Sous 8 Go : LLM ≤4B (Phi-4-mini/Gemma 2B) et Whisper base. 16 Go = confort réel.
- **Pas de GPU dédié = LLM lent.** Sur CPU pur, un 3-4B donne quelques tokens/s ; les réponses ne sont pas instantanées. GPU NVIDIA ou Apple Silicon M1/M2 débloque les 7-8B et le temps réel fluide.
- **Voix française limitée en qualité.** Piper FR est claire mais peu expressive/émotionnelle ; Kokoro n’a qu’une voix FR « mince » (ff_siwis, <100 min d’entraînement). Pas d’équivalent ElevenLabs en local gratuit.
- **Lip-sync français imparfait.** Les modules basés phonèmes (TalkingHead lipsync-fr) n’ont pas de score de précision publié pour le FR (~80% estimé) ; l’audio-amplitude (wawa) est robuste mais approximatif sur la forme exacte des lèvres.
- **Dépendance propriétaire (leçon RPM).** Ready Player Me ferme le 31/01/2026,  Avaturn est cloud/propriétaire. N’utilisez QUE des standards ouverts (VRM/glTF) et des libs MIT/Apache.
- **Coqui/XTTS = piège licence.** CPML non-commercial + société fermée : à éviter dès qu’il y a distribution commerciale.
- **Piper = piège licence GPL-3.0.** Le dépôt actif est GPL-3.0 (à cause d’espeak-ng embarqué) ; si votre produit doit rester propriétaire/fermé, utilisez Kokoro (Apache 2.0) ou la fork MIT piper-plus.
- **WebGPU pas universel.** ~70% des navigateurs ; fallback WASM (lent) ou WebGL nécessaire. Sur mobile sans GPU, le rendu + l’IA navigateur sont limités → backend local préférable.
- **« Navigateur 100% local » incompatible avec LLM/STT/TTS de qualité** sur laptop modeste : ces briques doivent tourner dans un backend Python local (toujours sur la machine, donc « local », mais pas « dans le navigateur »).

## Feu de faisabilité global

**🟠 ORANGE** pour « gratuit + local + laptop ordinaire ».

- 🟢 **VERT** sur : gratuité, standards ouverts, rendu 3D navigateur (Three.js), respiration/clignement/regard, exécution locale, anti-lock-in.
- 🟠 **ORANGE** sur : qualité/expressivité de la voix française, fluidité du LLM sur CPU pur, lip-sync français parfait, tenue en 8 Go de RAM.
- 🔴 **ROUGE** sur : faire tourner toute la chaîne IA (LLM+STT+TTS) **entièrement dans le navigateur** sur un laptop sans GPU — irréaliste aujourd’hui ; un backend local léger est nécessaire.

## Recommandations — étapes concrètes

1. **Trancher l’architecture (avant tout code).** Adoptez le modèle hybride : **navigateur** (Three.js + three-vrm + wawa-lipsync pour rendu, avatar, lip-sync, animations idle) + **backend local Python** (Ollama pour le LLM, faster-whisper+Silero VAD pour l’écoute, Piper pour la voix), communiquant en WebSocket/HTTP sur localhost. Seuil de bascule : si vous visez vraiment le navigateur-seul, limitez-vous à des modèles tiny (Whisper tiny + LLM ≤2B en transformers.js/WebGPU) et acceptez la latence.
1. **Prototyper la chaîne vocale française d’abord** (le point dur) : Silero VAD → faster-whisper small (fr) → Ollama (Qwen/Gemma 3-4B) → Piper (voix FR). Validez la latence bout-en-bout sur votre laptop cible AVANT d’investir dans l’avatar.
1. **Créer un avatar VRM de référence** dans VRoid Studio (1-2h, sans compétence 3D), le charger via three-vrm, brancher wawa-lipsync sur la sortie Piper. Vérifiez visèmes + clignement + respiration + contact visuel.
1. **Mesurer la RAM/CPU** en charge simultanée. Si >80% RAM ou latence LLM >5s : descendez à Phi-4-mini/Gemma 2B et Whisper base.
1. **Brancher la génération paramétrique** : faites produire par le LLM un JSON de paramètres d’habillage (cheveux, tenue, morphologie) à partir de la description texte, appliqué aux blendshapes/matériaux VRM.

- **Benchmarks de décision** : LLM ≥5-8 tokens/s pour une conversation acceptable ; latence STT <1s ; RAM totale <80% du disponible ; si GPU dédié/Apple Silicon présent → passez aux modèles 7-8B et Kokoro WebGPU.

## Caveats (fiabilité des informations)

- **Données récentes (2025-2026)** : la plupart des faits ci-dessus sont sourcés des dépôts GitHub/model cards officiels et de médias techniques (TechCrunch, Variety pour RPM). Le paysage des petits LLM évolue très vite (nouveaux Gemma/Qwen/Mistral tous les trimestres) — revérifiez les tailles/quantizations exactes au moment de coder via `ollama.com` et les model cards Hugging Face.
- **Chiffres à confirmer sur votre matériel** : les tokens/s du LLM et la latence STT dépendent fortement du CPU exact ; les ordres de grandeur RAM sont fiables mais à valider en charge réelle.
- **Précision lip-sync FR de TalkingHead** : non publiée officiellement (~80% est une extrapolation du module anglais). wawa-lipsync n’a pas de métrique de précision formelle (approche audio-amplitude).
- **Licence WhisperX** : permissive (BSD/Apache selon les sources secondaires) — vérifiez le fichier LICENSE du dépôt si vous l’utilisez pour les timestamps FR.
- **Conflit potentiel signalé** : certains agrégateurs présentent Kokoro comme supportant « 6 à 9 langues » selon les pages ; la source faisant autorité reste le model card hexgrad/Kokoro-82M (une seule voix FR, support FR « mince »).
