# 01: Ouvrir ou reprendre le jeu du jour

**What to build:** Après connexion, le joueur arrive sur le défi du jour et peut retrouver une partie déjà commencée ou terminée.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

- [x] Une connexion réussie mène au parcours du jeu du jour ; les routes du jeu et de l’historique sont protégées, et la déconnexion reste disponible depuis le shell connecté.
- [x] Le front crée la partie du jour lorsqu’elle n’existe pas et récupère la partie existante si l’API indique qu’elle a déjà été créée.
- [x] Le joueur voit les entités, leurs titres et descriptions, sans années pendant une partie en cours.
- [x] L’absence de défi quotidien, le chargement, les erreurs API et l’absence de réseau produisent des états explicites et récupérables.
- [x] Des tests de parcours vérifient l’arrivée après connexion, la reprise, l’absence de défi et les erreurs visibles.
