# Spécification de sécurité — Cahier d'Entretien

## 1. Invariants de données
1. Un dossier candidat (`/candidates/{candidateId}`) contient des données personnelles (nom, âge, adresse, téléphone) : il ne peut être lu, listé, créé, modifié ou supprimé que par son propriétaire authentifié avec adresse e-mail vérifiée (`ownerId == request.auth.uid && request.auth.token.email_verified == true`).
2. `ownerId` et `createdAt` sont strictement immuables après création.
3. Les horodatages (`createdAt`, `updatedAt`) doivent correspondre exactement à `request.time`.
4. Le champ `totalScore` doit toujours être un entier entre 0 et 40 strictement égal à la somme des 8 critères de `evaluation` (chacun entier entre 0 et 5).
5. `fullName` doit correspondre exactement à `identity.fullName`, et `desiredRole` à `position.desiredRole`.
6. Aucun champ fantôme (shadow field) n'est autorisé dans le document racine ni dans les 9 sous-objets.
7. Chaque chaîne de caractères possède une borne `.size()` stricte alignée avec `firebase-blueprint.json`.

## 2. Les 12 charges utiles hostiles ("Dirty Dozen")
1. **Usurpation d'identité (`create`)** : `ownerId` différent de `request.auth.uid`. → `PERMISSION_DENIED`.
2. **E-mail non vérifié (`create`/`get`/`list`)** : `email_verified: false`. → `PERMISSION_DENIED`.
3. **Champ fantôme racine (`create`)** : ajout de `isAdmin: true` ou `isVerified: true`. → `PERMISSION_DENIED`.
4. **Champ fantôme imbriqué (`create`/`update`)** : ajout de `bonus: 10` dans `evaluation`. → `PERMISSION_DENIED`.
5. **Poison d'identifiant de document (`create`/`get`)** : `candidateId` contenant des espaces/caractères spéciaux ou > 128 caractères. → `PERMISSION_DENIED`.
6. **Falsification du total (`create`/`update`)** : `totalScore: 40` alors que la somme des critères vaut `16`. → `PERMISSION_DENIED`.
7. **Note hors bornes ou de mauvais type (`create`/`update`)** : `evaluation.presentation: 6` ou `"5"`. → `PERMISSION_DENIED`.
8. **Désynchronisation des champs résumés (`create`/`update`)** : `fullName` différent de `identity.fullName`. → `PERMISSION_DENIED`.
9. **Modification d'un champ immuable (`update`)** : tentative de changer `ownerId` ou `createdAt`. → `PERMISSION_DENIED`.
10. **Falsification temporelle (`create`/`update`)** : `createdAt` ou `updatedAt` fourni manuellement par le client au lieu de `request.time`. → `PERMISSION_DENIED`.
11. **Dépassement de taille (`create`/`update`)** : `identity.presentation` > 2000 caractères ou `evaluation.notes` > 3000 caractères. → `PERMISSION_DENIED`.
12. **Fuite inter-utilisateurs (`get`/`list`)** : requête `list` sans filtre `ownerId == request.auth.uid` ou `get` d'un dossier appartenant à un autre UID. → `PERMISSION_DENIED`.
