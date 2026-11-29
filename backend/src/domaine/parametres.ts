// Paramètres métier. Les valeurs marquées « à valider » attendent l'avis de l'avocat.

/** Nombre maximal de primes par année civile pour un apporteur occasionnel (à valider). */
export const SEUIL_PRIMES_OCCASIONNEL = 2;

/** Version du texte de consentement affiché au vendeur. À incrémenter à chaque changement. */
export const VERSION_CONSENTEMENT = "2026-11-29.1";

/** Prime versée par défaut à l'apporteur du vendeur, en euros (à valider). */
export const PRIME_VENDEUR_DEFAUT = 1000;

/** Prime côté acquéreur. Désactivée par défaut : seul le vendeur est un actif rare. */
export const PRIME_ACQUEREUR_DEFAUT = 0;
