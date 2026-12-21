# Spécification de sécurité Firestore — WELLINK Com (Phase 0)

## 1. Invariants de données et d'accès
1. **Isolation PII stricte** : Les collections `users/{userId}` et `clients/{clientId}` contiennent des données personnelles (email, téléphone, adresse). Seul le propriétaire (`request.auth.uid == userId`) ou un administrateur vérifié (`isAdmin()`) peut lire ou écrire ces documents.
2. **Vérification d'identité obligatoire** : Toute opération authentifiée (lecture de données privées ou écriture sur les collections protégées) exige `request.auth != null && request.auth.token.email_verified == true`.
3. **Prévention de l'escalade de privilèges** : Un utilisateur ne peut jamais s'attribuer le rôle `admin` lors de l'inscription ni modifier son champ `accountType`, `status` ou `validationStatus` (prestataire). Seul `isAdmin()` (vérifié via `/admins/$(request.auth.uid)` ou email administrateur bootstrap vérifié `sendigitalcom@gmail.com`) peut modifier les rôles et validations.
4. **Visibilité des prestataires et services** : Les visiteurs et clients ne peuvent lister/lire que les `services` où `published == true` et les `providers` où `validationStatus == 'valide'`. Les brouillons et profils non validés sont strictement réservés à leur propriétaire ou à l'administrateur.
5. **Cloisonnement des demandes et rendez-vous** : Un client ne lit/liste que ses propres `requests` (`clientId == request.auth.uid`) et `appointments` (`clientId == request.auth.uid`). Un prestataire ne lit/liste que les `requests` (`assignedProviderId == request.auth.uid`) et `appointments` (`providerId == request.auth.uid`) qui lui sont explicitement attribués.
6. **Verrouillage des états terminaux et intégrité temporelle** : Une demande `Terminée` ou `Annulée`, et un rendez-vous `Terminé` ou `Annulé`, sont verrouillés contre toute modification par les clients ou prestataires. Les champs `createdAt` et `updatedAt` doivent correspondre à `request.time`.

## 2. Les 12 charges d'attaque (« Dirty Dozen »)
1. **Escalade de rôle à l'inscription (`users`)** : Un attaquant crée `/users/{uid}` avec `accountType: "admin"` -> **DOIT ÉCHOUER (PERMISSION_DENIED)**.
2. **Auto-validation de prestataire (`providers`)** : Un prestataire crée ou met à jour `/providers/{uid}` avec `validationStatus: "valide"` -> **DOIT ÉCHOUER (PERMISSION_DENIED)**.
3. **Lecture PII d'un autre utilisateur (`users`)** : Un utilisateur authentifié lit `/users/{otherUid}` ou liste `/users` -> **DOIT ÉCHOUER (PERMISSION_DENIED)**.
4. **Champ fantôme (« Shadow Update ») (`clients`)** : Un client envoie un champ supplémentaire non autorisé `creditLimit: 9999` lors de la mise à jour -> **DOIT ÉCHOUER (PERMISSION_DENIED)**.
5. **Usurpation d'email non vérifié (`admins`)** : Un utilisateur avec `email: "sendigitalcom@gmail.com"` et `email_verified: false` tente de lire `/users` -> **DOIT ÉCHOUER (PERMISSION_DENIED)**.
6. **Usurpation d'auteur de demande (`requests`)** : Un client crée une demande avec `clientId: "victimUid"` ou `assignedProviderId: "p1"` ou `status: "Acceptée"` -> **DOIT ÉCHOUER (PERMISSION_DENIED)**.
7. **Référence de service orpheline (`requests`)** : Un client crée une demande vers un `serviceId` inexistant -> **DOIT ÉCHOUER (PERMISSION_DENIED)**.
8. **Modification d'une demande terminée (`requests`)** : Un prestataire tente de repasser une demande `Terminée` à `En cours` -> **DOIT ÉCHOUER (PERMISSION_DENIED)**.
9. **Requête non filtrée sur les demandes (`requests`)** : Un client ou prestataire tente de lister toute la collection `/requests` sans filtre sur son UID -> **DOIT ÉCHOUER (PERMISSION_DENIED)**.
10. **Création ou modification de service par un non-admin (`services`)** : Un client ou prestataire tente de créer ou modifier un document dans `/services` -> **DOIT ÉCHOUER (PERMISSION_DENIED)**.
11. **Empoisonnement d'identifiant / surcharge mémoire (`providers`)** : Un utilisateur tente d'écrire une chaîne de 10 000 caractères ou un tableau de 50 compétences dans `/providers/{uid}` -> **DOIT ÉCHOUER (PERMISSION_DENIED)**.
12. **Horodatage falsifié (`appointments`)** : Un client crée un rendez-vous avec une date `createdAt` antérieure à `request.time` -> **DOIT ÉCHOUER (PERMISSION_DENIED)**.
