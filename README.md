# prio.

Classer des tâches par priorité. En ligne sur **https://prio.getget.space** (anciennement aoidt). L'ancienne version (Vue 2 + Vue Material) est gardée dans la branche `ancienne-version`.

Chaque tâche a une importance (1 à 5), une durée en heures et une échéance. L'indice IDT les classe :

```
IDT = importance × durée ÷ temps restant
temps restant : 1 le jour même, jours restants + 1 avant, 1 ÷ (jours de retard + 1) après
```

En haut, les trois tâches à faire maintenant ; puis les heures prévues (au total, d'ici dimanche, par jour d'ici dimanche, la semaine prochaine) ; puis la liste complète, triable et modifiable.

## Données

Rien n'est envoyé nulle part : les tâches restent dans le navigateur (`localStorage`, clé `prio`). Pas de compte, pas de serveur, pas de mesure d'audience.

Pour passer ses tâches sur un autre appareil, « Autre appareil » donne un lien (et son QR code) qui les contient, compressées, après le `#` : `https://prio.getget.space/#import=z…`. Cette partie d'une adresse n'est jamais envoyée au serveur. À l'ouverture, les tâches sont fusionnées : la version la plus récente de chaque tâche gagne, une tâche supprimée ne revient pas.

L'ancienne adresse aoidt.getget.space lit les tâches de l'ancienne appli dans le navigateur et les apporte de la même façon (`#import=j…`).

## Développer

```
npm install
npm run dev
npm run build      # vérifie les types puis construit dans dist/
npm run deploy     # Cloudflare Pages, projet getget-prio
```

Vue 3 + Vite + TypeScript. La lampe à lave est le moteur commun de getget.space, chargé depuis https://getget.space/lampe.js (couleurs et forme tirées du nom « prio »). Les icônes se refont depuis le dépôt getget.space, avec `python3 commun/icones.py prio <aoidt>/public`.
