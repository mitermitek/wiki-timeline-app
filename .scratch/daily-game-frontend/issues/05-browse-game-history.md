# 05: Parcourir l’historique paginé

**What to build:** Le joueur connecté peut parcourir ses parties passées, de la plus récente à la plus ancienne, et repérer celles qu’il souhaite revoir.

**Blocked by:** 01: Ouvrir ou reprendre le jeu du jour.

**Status:** ready-for-agent

- [x] L’historique affiche les parties de l’utilisateur, paginées et triées de la plus récente à la plus ancienne.
- [x] Chaque entrée présente la date, le thème, l’état de la partie et le score disponible.
- [x] Les contrôles de pagination reflètent les métadonnées reçues de l’API et ne permettent pas de naviguer vers des pages inexistantes.
- [x] Les états de chargement, d’erreur et d’historique vide sont explicites.
- [x] L’accès à l’historique requiert une session ; les tests vérifient les données rendues, la pagination et les états d’erreur.
