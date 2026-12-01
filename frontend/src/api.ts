/** Préfixe du site (« / » en local, « /rezo/ » en production). */
export const BASE = import.meta.env.BASE_URL;
/** Adresse absolue d'une page du site, pour les liens à partager. */
export const urlPublique = (chemin: string) => `${window.location.origin}${BASE}${chemin.replace(/^\//, "")}`;

const CLE = "rezo-jeton";
const CLE_ROLE = "rezo-role";

export const session = {
  lire: () => localStorage.getItem(CLE),
  role: () => localStorage.getItem(CLE_ROLE),
  ecrire: (j: string, role: string) => { localStorage.setItem(CLE, j); localStorage.setItem(CLE_ROLE, role); },
  effacer: () => { localStorage.removeItem(CLE); localStorage.removeItem(CLE_ROLE); },
};

/** Page d'accueil selon le rôle. */
export const accueil = (role: string | null) => (role === "APPORTEUR" ? "/espace" : "/dossiers");

export class ErreurApi extends Error {
  constructor(public statut: number, message: string, public details?: { champ: string; message: string }[]) { super(message); }
}

export async function api<T>(chemin: string, options: { methode?: string; corps?: unknown } = {}): Promise<T> {
  const entetes: Record<string, string> = { "Content-Type": "application/json" };
  const jeton = session.lire();
  if (jeton) entetes["X-Session"] = jeton;
  const r = await fetch(`${BASE}api${chemin}`, {
    method: options.methode ?? "GET",
    headers: entetes,
    body: options.corps === undefined ? undefined : JSON.stringify(options.corps),
  });
  const donnees = await r.json().catch(() => ({}));
  if (r.status === 401 && jeton) { session.effacer(); window.location.href = `${BASE}connexion`; }
  if (!r.ok) throw new ErreurApi(r.status, donnees.erreur ?? "Erreur inattendue.", donnees.details);
  return donnees as T;
}

export const LIBELLES_ETAPES: Record<string, string> = {
  NOUVEAU: "Nouveau", QUALIFIE: "Qualifié", RENDEZ_VOUS: "Rendez-vous", MANDAT: "Mandat",
  COMPROMIS: "Compromis", VENDU: "Vendu", PERDU: "Perdu", RETIRE: "Retiré par le vendeur",
};

export const SUIVANTES: Record<string, string[]> = {
  NOUVEAU: ["QUALIFIE", "PERDU"], QUALIFIE: ["RENDEZ_VOUS", "PERDU"], RENDEZ_VOUS: ["MANDAT", "PERDU"],
  MANDAT: ["COMPROMIS", "PERDU"], COMPROMIS: ["VENDU", "PERDU"], VENDU: [], PERDU: [], RETIRE: [],
};

export const LIBELLES_PROFIL: Record<string, string> = { STANDARD: "Standard", SENIOR: "Senior", ETRANGER: "À l'étranger" };
export const LIBELLES_DELAI: Record<string, string> = {
  MOINS_3_MOIS: "Moins de 3 mois", "3_A_6_MOIS": "3 à 6 mois", "6_A_12_MOIS": "6 à 12 mois", PLUS_12_MOIS: "Plus de 12 mois",
};
export const LIBELLES_APPORTEUR: Record<string, string> = { GARDIEN: "Gardien", VOISIN: "Voisin", PRESCRIPTEUR: "Prescripteur" };

export const LIBELLES_AVANCEMENT: Record<string, string> = {
  RECU: "Reçu par l'agence", EN_COURS: "En cours", MANDAT_SIGNE: "Mandat signé", VENDU: "Vendu", NON_ABOUTI: "Non abouti",
};
export const LIBELLES_ETAT_PRIME: Record<string, string> = {
  EN_ATTENTE: "En attente de la vente", DUE: "Due", BLOQUEE: "Bloquée", PAYEE: "Payée", ANNULEE: "Annulée",
};

export const LIBELLES_REGIME: Record<string, string> = {
  A_DETERMINER: "À déterminer", NON_SALARIE: "Non salarié", SALARIE_TIERS_COTISATIONS: "Salarié d'un tiers (cotisations)", CONTRIBUTION_LIBERATOIRE: "Contribution libératoire",
};
export const LIBELLES_MANDAT: Record<string, string> = { SIMPLE: "Simple", EXCLUSIF: "Exclusif", SEMI_EXCLUSIF: "Semi-exclusif" };
export const euros = (n: number) => n.toLocaleString("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
export const aujourdhui = () => new Date().toISOString().slice(0, 10);

/** Téléchargement d'un fichier protégé (export CSV). */
export async function telecharger(chemin: string, nomFichier: string) {
  const r = await fetch(`${BASE}api${chemin}`, { headers: { "X-Session": session.lire() ?? "" } });
  if (!r.ok) throw new ErreurApi(r.status, (await r.json().catch(() => ({}))).erreur ?? "Téléchargement impossible.");
  const url = URL.createObjectURL(await r.blob());
  const a = document.createElement("a");
  a.href = url; a.download = nomFichier; a.click();
  URL.revokeObjectURL(url);
}

export const dateCourte = (d: string) => new Date(d).toLocaleDateString("fr-FR");
export const dateHeure = (d: string) => new Date(d).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" });
