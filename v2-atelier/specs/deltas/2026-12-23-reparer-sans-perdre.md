# Réparer l'app et panne de connexion : rien ne se perd

Complète : ECRAN-SAISIE-V1.md

- **`/__sw-off` demande avant d'effacer** (CPT-6). Ouvrir le lien montre une page (« Réparer Trainbase ? ») ; seul le bouton de cette page efface (`sortieConfirmee` : un envoi POST dont la provenance est la page elle-même). La réponse reste construite en mémoire, sans attente.
- **Elle n'efface que ce qui peut empêcher l'app de s'ouvrir** : les caches et la base `trainhub-v2`. Les photos de progression et le pouls, gardés seulement sur le téléphone, restent.
- **Une personne connectée n'est jamais lue comme un inconnu** (DON-4). Service de connexion en panne et jeton expiré : le SDK envoyait les requêtes avec la clé publique. La base répondait « 0 séance », « supprimé » sans rien supprimer, ou « refusé ». `client.js` refuse d'envoyer une telle requête tant qu'une session est rangée sur le téléphone : la file la lit comme une panne, garde tout et réessaie.

Tests : `v2-service-worker.test.js`, `v2-client-delai-lecture.test.js`, scénario 6 de `tests/banc/sw-navigation.js`.
