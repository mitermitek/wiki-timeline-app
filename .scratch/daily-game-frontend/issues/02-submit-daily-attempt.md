# 02: Ordonner et soumettre une tentative

**What to build:** Le joueur peut réordonner les entités chronologiquement, soumettre une tentative complète et corriger son ordre après une réponse incorrecte.

**Blocked by:** 01: Ouvrir ou reprendre le jeu du jour; external prerequisite: the API must expose the association identifier required for submission, or define an equivalent contract using an identifier returned by the challenge. Do not assume entity IDs and association IDs are interchangeable.

**Status:** needs-info

- [x] Le joueur peut réordonner les entités par glisser-déposer et avec des commandes accessibles au clavier et au tactile.
- [x] La soumission transmet une permutation complète en utilisant l’identifiant convenu par le contrat API, sans conversion supposée côté front.
- [x] Une réponse incorrecte indique uniquement l’échec et le nombre d’essais restants ; aucune correction partielle n’est révélée.
- [x] L’ordre soumis est conservé comme point de départ de la tentative suivante.
- [x] Les contrôles et les erreurs de soumission sont accessibles et ne perdent pas l’ordre courant.
- [x] Des tests vérifient les interactions de réordonnancement, le payload HTTP, le retour incorrect et le comportement clavier.

## Comments

Le front transmet le champ `id` inchangé selon le contrat convenu. Le code actuel de l’API renvoie toutefois `EntityID` dans `EntityResponse.ID`, alors que la validation de soumission attend `DailyGameEntityID`. La soumission réelle reste bloquée jusqu’à alignement de ce contrat backend.
