Status: ready-for-agent

# Front-end du jeu quotidien, de l’historique et du classement

## Problem Statement

L’authentification est déjà en place, mais l’application ne propose pas encore les parcours permettant de jouer au défi quotidien, de consulter ses parties passées ou de voir le classement. Après connexion, le joueur doit pouvoir commencer ou reprendre sa partie, soumettre ses tentatives et comprendre son résultat sur mobile comme sur ordinateur.

## Solution

Construire un front-end en français comprenant un jeu quotidien, un historique paginé et un classement public. Le jeu invite à ordonner chronologiquement des entités, masque les années tant que la partie n’est pas terminée et se clôt à la réussite ou après cinq tentatives. L’application réutilise l’authentification existante et le style wiki déjà amorcé.

## User Stories

1. En tant que visiteur, je veux consulter le classement sans me connecter, afin de découvrir les scores des meilleurs joueurs.
2. En tant que visiteur non connecté, je veux être redirigé vers la connexion si j’ouvre le jeu ou mon historique, afin que mes parties restent liées à mon compte.
3. En tant que joueur qui vient de se connecter, je veux arriver sur le jeu du jour, afin de commencer rapidement une partie.
4. En tant que joueur connecté, je veux naviguer entre le jeu, l’historique et le classement, afin de retrouver facilement chaque espace.
5. En tant que joueur connecté, je veux pouvoir me déconnecter depuis la navigation, afin de terminer ma session.
6. En tant que joueur, je veux commencer la partie du jour lorsqu’elle existe, afin de participer au défi quotidien.
7. En tant que joueur qui a déjà commencé la partie du jour, je veux la retrouver en revenant dans l’application, afin de ne pas perdre ma progression.
8. En tant que joueur qui a terminé la partie du jour, je veux revoir son résultat au lieu d’en démarrer une autre, afin de connaître mon score final.
9. En tant que joueur, je veux voir un message clair si aucun défi n’est publié aujourd’hui, afin de comprendre pourquoi je ne peux pas jouer.
10. En tant que joueur, je veux voir les titres et descriptions des entités pendant la partie, afin de disposer du contexte nécessaire pour les ordonner.
11. En tant que joueur, je veux que les années restent cachées pendant une partie en cours, afin de préserver le défi.
12. En tant que joueur, je veux réordonner les entités par glisser-déposer, afin de construire ma chronologie.
13. En tant que joueur utilisant un clavier ou un appareil tactile, je veux aussi pouvoir déplacer les entités avec des commandes accessibles, afin de jouer sans dépendre du glisser-déposer.
14. En tant que joueur, je veux soumettre l’ordre complet des entités, afin de vérifier ma proposition chronologique.
15. En tant que joueur dont la réponse est incorrecte, je veux voir qu’elle a échoué et connaître le nombre de tentatives restantes, afin de savoir où j’en suis.
16. En tant que joueur, je veux que mon ordre soumis soit conservé après une tentative incorrecte, afin de pouvoir le corriger plutôt que tout recommencer.
17. En tant que joueur, je veux que la partie se termine après une réponse correcte ou cinq tentatives, afin que les règles du défi soient claires.
18. En tant que joueur qui termine la partie, je veux voir mon score, le nombre de tentatives et le temps écoulé, afin de comprendre mon résultat.
19. En tant que joueur qui termine la partie, je veux voir les années et la chronologie correcte, afin de découvrir la bonne réponse.
20. En tant que joueur qui recharge la page pendant une partie, je veux retrouver la partie et son nombre de tentatives, afin de continuer le même défi.
21. En tant que joueur qui revient sur une partie terminée, je veux revoir le résultat final, afin de ne pas être invité à jouer une seconde fois le même défi.
22. En tant que joueur, je veux voir les erreurs de chargement ou de soumission et pouvoir réessayer, afin de ne pas perdre mon travail à cause d’un problème réseau.
23. En tant que joueur, je veux consulter mes parties de la plus récente à la plus ancienne, afin de retrouver facilement mes résultats.
24. En tant que joueur ayant beaucoup de parties, je veux parcourir l’historique par pages, afin de consulter mes résultats sans une liste interminable.
25. En tant que joueur, je veux voir la date, le thème, l’état et le score disponible d’une partie dans l’historique, afin de repérer celle que je cherche.
26. En tant que joueur, je veux ouvrir une partie terminée pour voir sa chronologie et les années, afin de revoir la solution.
27. En tant que joueur, je veux consulter mes anciennes parties en lecture seule, afin de revoir leurs résultats sans les rejouer.
28. En tant que joueur, je veux voir les rangs, noms d’utilisateur et scores du top 50 global, afin de comparer les scores.
29. En tant que joueur, je veux que les états de chargement, d’absence de données et d’erreur soient explicites, afin de comprendre ce que l’application attend de moi.
30. En tant que joueur francophone, je veux que l’interface soit en français et utilisable sur téléphone comme sur ordinateur, afin de jouer sur mon appareil préféré.
31. En tant que joueur utilisant un lecteur d’écran ou la navigation clavier, je veux des contrôles compréhensibles et utilisables, afin d’accéder aux mêmes parcours que les autres joueurs.

## Implementation Decisions

- Construire le shell connecté, les routes et la navigation autour des pages du jeu, de l’historique et du classement.
- Réutiliser l’authentification et la déconnexion existantes ; ne pas refaire les écrans de connexion ou d’inscription.
- Protéger le jeu et l’historique ; laisser le classement accessible sans session.
- Créer des services front typés pour les opérations de jeu, l’historique paginé et le classement. Conserver la gestion des credentials déjà en place et afficher explicitement les erreurs API.
- Au chargement du jeu quotidien, récupérer la partie déjà créée si elle existe ; traiter distinctement le conflit signalant une partie existante et l’absence de défi publié.
- Permettre le réordonnancement par glisser-déposer ainsi que par commandes accessibles au clavier et au tactile.
- Afficher titres et descriptions pendant le jeu, sans années. À la fin — réussite ou cinquième tentative — afficher score, nombre de tentatives, temps écoulé et années révélées.
- Pour restaurer les tentatives, s’appuyer sur l’ordre des entrées retournées par l’API : chaque position 1 marque le début d’une tentative. Il faut confirmer que l’ordre de la liste est stable ; sinon, utiliser l’ordre déterministe de repli convenu, sans prétendre restaurer exactement le dernier ordre.
- Produire un historique paginé, récent en premier, avec un détail final en lecture seule ; ne pas permettre de rejouer une ancienne partie.
- Afficher le top 50 global dans une page publique.
- Garder l’interface en français, responsive et cohérente avec le style wiki existant.

## Testing Decisions

- Les tests doivent vérifier le comportement observable : actions du joueur, contenu visible, transitions d’état et requêtes HTTP attendues, plutôt que l’organisation interne des composants.
- Tester les pages au niveau composant/parcours avec un service API simulé : jeu en cours, réponse incorrecte, fin après cinq tentatives, reprise, défi absent, historique paginé et classement public.
- Tester les services à la frontière HTTP : URL, payload, credentials, réponses réussies et erreurs.
- Vérifier le réordonnancement au clavier, le focus visible et les états responsive dans les tests adaptés.
- S’appuyer sur le runner Angular/Vitest et sur les tests existants de composants et services d’authentification. Aucun framework E2E n’est actuellement configuré ; cette spec n’en ajoute pas.

## Out of Scope

- Réécrire l’inscription, la connexion ou le mécanisme d’authentification.
- Ajouter profil, paramètres, fonctionnalités sociales, classement entre amis ou rang personnel hors top 50.
- Permettre de rejouer une partie terminée ou de consulter le détail de chaque tentative passée.
- Ajouter une seconde langue ou une refonte graphique complète.
- Modifier l’API dans les tâches front-end.

## Further Notes

- **Dépendance backend — identifiant de soumission :** le défi renvoie l’identifiant de l’entité, tandis que la soumission est validée avec l’identifiant de l’association à la partie. Le front ne doit pas supposer que ces valeurs sont interchangeables. Il faut clarifier le contrat et exposer l’identifiant attendu avant de finaliser la soumission.
- **Dépendance backend — ordre des entrées :** confirmer que les entrées sont renvoyées dans un ordre stable permettant de reconstituer les tentatives et le dernier ordre soumis. Si ce n’est pas garanti, le repli convenu est un ordre de départ déterministe.
- L’API ne renvoie pas explicitement si une partie terminée l’a été par réussite ou par épuisement des tentatives. Le front ne peut inférer le résultat qu’à partir de la dernière tentative et des années révélées ; cela dépend de la stabilité de l’ordre des entrées.
