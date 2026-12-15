# 03: Terminer une partie et afficher son résultat

**What to build:** Le joueur peut terminer le défi quotidien et comprendre son résultat, que la partie se termine par une réussite ou après cinq tentatives.

**Blocked by:** 02: Ordonner et soumettre une tentative.

**Status:** needs-info

- [x] Une réponse chronologiquement correcte termine la partie et affiche le résultat.
- [x] Une cinquième réponse incorrecte termine également la partie et affiche le résultat final sans proposer une tentative supplémentaire.
- [x] À la fin, les années sont révélées dans la bonne chronologie.
- [x] Le résultat affiche le score fourni par l’API, le nombre de tentatives et le temps écoulé.
- [x] La réussite et l’épuisement des tentatives sont distingués ; si l’API ne permet pas de déduire le résultat à partir de la tentative courante et des années révélées, le blocage de contrat est signalé plutôt que masqué.
- [x] Des tests couvrent la réussite, la cinquième tentative incorrecte, le score affiché et la révélation des années.

## Comments

Après rechargement, l’API ne garantit pas l’ordre des entrées et ne fournit pas d’indicateur de réussite/épuisement. Le front affiche explicitement cette limite plutôt que de deviner ; une réponse API stable ou un champ de résultat final est nécessaire pour distinguer ces états après restauration.
