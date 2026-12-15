# 04: Restaurer une partie après rechargement

**What to build:** Le joueur qui recharge ou rouvre l’application retrouve sa partie du jour, son nombre de tentatives et, lorsque le contrat le garantit, le dernier ordre soumis.

**Blocked by:** 03: Terminer une partie et afficher son résultat; external prerequisite: confirm that the API returns entries in a stable order that preserves attempt boundaries.

**Status:** ready-for-agent

- [x] Le nombre de tentatives est restauré depuis la partie récupérée auprès de l’API.
- [x] Les entrées sont regroupées par tentative à partir de leur position dans l’ordre soumis, uniquement si leur ordre de retour est garanti par l’API.
- [x] Si l’ordre stable n’est pas garanti, le front reprend le compteur et utilise l’ordre déterministe de repli, sans prétendre restaurer le dernier ordre exact.
- [x] Une partie terminée rouvre son résultat final plutôt que le plateau de jeu.
- [x] Des tests couvrent la reprise d’une partie en cours, d’une partie terminée et le fallback lorsque l’ordre des entrées n’est pas garanti.
