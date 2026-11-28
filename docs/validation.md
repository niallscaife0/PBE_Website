# Validation V1
À tester dans un navigateur : connexion/déconnexion, mise en marche, image initiale, glisser main, sortie/rentrée du champ, retour au repos, reset, tactile, clavier via curseurs, fallback 2D, petit écran. Aucun test visuel effectué à la création.
Adaptation physique : en absence d'entrée, stabiliser chaque point à son ancre si erreur <= 1 pixel et vitesse <= 1/16 pixel/trame (Q8). Vérifier que ce seuil ne rend pas le retour perceptiblement abrupt. Le champ simulé est un plan de manipulation dans un volume illustratif, pas un modèle optique calibré.
