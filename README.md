<div align="center">
  <img src="docs/banner.jpg" alt="MotionLab Studio — prototype de panneau d’animations pour After Effects" width="100%">

  <p>
    <img src="https://img.shields.io/badge/Prototype-recherche-1F5EFF?style=flat-square" alt="Prototype de recherche">
    <img src="https://img.shields.io/badge/After%20Effects-22%2B-9999FF?style=flat-square" alt="After Effects 22+">
    <img src="https://img.shields.io/badge/CEP-CSXS%2011-0A84FF?style=flat-square" alt="CEP (CSXS 11)">
    <img src="https://img.shields.io/badge/JavaScript-natif-F7DF1E?style=flat-square&logo=javascript&logoColor=black" alt="JavaScript natif">
    <img src="https://img.shields.io/badge/Licence-MIT-3DA639?style=flat-square" alt="Licence MIT">
    <img src="https://img.shields.io/badge/Version-0.1.15-64748B?style=flat-square" alt="Version 0.1.15">
  </p>

  <p><strong>MotionLab Studio</strong> — extension <strong>CEP</strong> expérimentale pour Adobe After Effects 22+ :<br>
  un panneau unique pour explorer, prévisualiser et appliquer des presets d’animation sur les calques sélectionnés.</p>
</div>

> [!NOTE]
> 🧪 **Prototype de recherche (0.1.x)** — MotionLab a servi de laboratoire pour les plugins **AppleLAB** et **AppleFLOW**, qui reprennent et complètent ses idées avec une interface et des fonctions plus abouties. Ce dépôt conserve la dernière version de travail du panneau (0.1.15) et son historique. À considérer comme expérimental : à tester sur une copie de votre projet.

## 📸 Aperçu

<p align="center">
  <img src="docs/panneau.jpg" alt="Panneau MotionLab Studio 0.1.15 en mode aperçu" width="440">
  <br><sub>Panneau MotionLab Studio (mode aperçu, hors After Effects).</sub>
</p>

## Ce que fait le panneau

- **Catalogue de presets** classé par catégories : **Easing**, **Text**, **Transitions**, **Glass** (carte en verre dépoli avec liseré coloré), **Styles**, **Shakes**, **Expressions** et **Favoris**.
- **Aperçu animé** de chaque preset (canvas HTML) : durée, intensité, décalage, etc. se règlent avec des curseurs, avec un bouton de lecture/pause et le respect de « réduire les animations » du système.
- **Application dans After Effects** via ExtendScript : le panneau transmet le preset et ses réglages à l’hôte (`host-0.1.15.jsx`), qui crée des **images clés, des expressions ou des effets natifs** sur les calques sélectionnés. Sans After Effects, le panneau reste utilisable en mode aperçu/démo.
- **Réglages du panneau** : thème clair/sombre/système, palette, densité, animations, parité d’aperçu, favoris enregistrés localement.
- Interface en **HTML, CSS et JavaScript natifs** (aucun framework, aucune police externe, aucun appel réseau).

## Installation

1. Copier ou lier ce dossier dans les extensions CEP d’Adobe (le panneau s’appelle `MotionLab-CEP` dans l’arborescence d’After Effects) :

```bash
# macOS
mkdir -p "$HOME/Library/Application Support/Adobe/CEP/extensions"
ln -s "$PWD" "$HOME/Library/Application Support/Adobe/CEP/extensions/MotionLab-CEP"

# Windows (PowerShell, depuis ce dossier)
New-Item -ItemType Junction -Path "$env:APPDATA\Adobe\CEP\extensions\MotionLab-CEP" -Target $PWD
```

2. Autoriser les extensions non signées (mode développeur CEP, une seule fois) :
   - macOS : `defaults write com.adobe.CSXS.11 PlayerDebugMode 1` (répéter pour CSXS.12 et CSXS.13 si nécessaire) ;
   - Windows : `reg add HKCU\Software\Adobe\CSXS.11 /v PlayerDebugMode /t REG_SZ /d 1`.
3. Lancer After Effects, puis **Fenêtre › Extensions › MotionLab Studio**.

- Bundle : `com.motionlab.studio` (extension `com.motionlab.studio.panel`), version 0.1.15 (manifeste 0.1.0) — CSXS 11, After Effects 22.0+.
- Panneau : 600 × 640 (minimum 420 × 430).

## Utilisation

1. Ouvrir une composition et sélectionner un ou plusieurs calques (l’application porte sur la sélection).
2. Choisir une catégorie puis un preset ; régler les curseurs et regarder l’aperçu.
3. Cliquer sur l’action principale (**Apply** / **Insert**) pour l’envoyer à After Effects. Chaque action est une étape d’annulation (`⌘Z`) ; en cas de doute, tester d’abord sur un projet vide.
4. Ajouter les presets que vous utilisez souvent aux **Favoris** (mémorisés dans le panneau).

## Fichiers du dépôt

| Fichier | Rôle |
| --- | --- |
| `CSXS/manifest.xml` | Manifeste CEP (bundle `com.motionlab.studio`, menu MotionLab Studio) |
| `motionlab-panel-0.1.15.html` | Panneau (structure HTML de la version 0.1.15) |
| `studio-ui.css` | Design du panneau (thèmes clair/sombre, palette studio, densité) |
| `panel-0.1.15.js` | Logique du panneau : catalogue de presets, aperçus, réglages, favoris, pont CEP |
| `library-0.1.14.js` | Bibliothèque de presets complémentaire (styles de verre, effets) |
| `host-0.1.15.jsx` | Hôte ExtendScript : application des presets dans After Effects |
| `engine-0.1.14.src` | Moteur d’animation / d’aperçu (source) |
| `index.html`, `diagnostic.html`, `lite-ui-study.html` | Outils de diagnostic et d’étude d’interface |
| `motionlab-panel-0.1.1x.html`, `panel-0.1.1x.js`, `host-0.1.1x.jsx`, `*018*`, `*019*` | Versions précédentes (0.1.10 → 0.1.14), conservées pour l’historique |
| `docs/` | Bannière, icône et capture d’écran du README |

## Crédits

- **Conception, design et développement** : Alexandre Raposo Fernandes (JustSyuki), 2026.
- **Aucune ressource tierce** n’est embarquée : pas de framework, pas de police externe, pas d’image ni d’échantillon audio, aucun appel réseau. Le panneau et l’hôte sont écrits en HTML, CSS, JavaScript et ExtendScript natifs.
- Les presets (easing, rebonds, styles, expressions) sont des recettes originales adaptées à After Effects.
- **Bannière, icône et capture du README** : créées pour MotionLab à partir du panneau réel.

## Mentions

- Adobe, After Effects, ExtendScript et CEP sont des marques d’Adobe Inc. MotionLab Studio est un projet indépendant, non affilié à Adobe ni à aucun éditeur de plug-ins.
- Les noms de presets et de catégories sont descriptifs et ne désignent aucun produit tiers. Le projet s’inscrit dans un travail de comparaison plus large avec des plugins de motion design du marché (voir le dossier de travail MotionLab) ; aucun code ni asset de ces produits n’est distribué ici.
- Prototype expérimental fourni tel quel, sans garantie : testez sur une copie de votre projet.

## Licence

Licence **MIT** — © 2026 Alexandre Raposo Fernandes (JustSyuki). Voir [LICENSE](LICENSE).
