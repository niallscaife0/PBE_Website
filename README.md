# PBE — Projection interactive
Prototype V1 du parcours utilisateur : connecter, allumer, déplacer la main dans le champ, observer Trouble puis retour au repos.
## Essayer
Cloner le dépôt puis lancer `python -m http.server 8000` à sa racine ; ouvrir http://localhost:8000. Connexion internet nécessaire pour Three.js (CDN épinglé à 0.160.1). Une alternative 2D et des curseurs sont disponibles si WebGL échoue. Pour publier, activer GitHub Pages sur main / root.
## Sources
Moteur extrait de [Interaction](https://github.com/niallscaife0/Interaction) (blob 81eb996e41f1d425b766981637e077224e0f7532). Conception : School/PBE/Website/02 - Conception/3D Scene Specification.md, V0.2.
## État
Prototype non testé dans un navigateur à ce stade. Géométrie, caméra, contrôle et champ illustratifs. Pas de connexion au matériel réel. Mode Trouble seul exposé. Les autres modes restent dans le moteur source extrait, à intégrer ultérieurement.
## Tests
`node tests/physics.test.mjs` (Node.js). Vérifications manuelles dans docs/validation.md.
