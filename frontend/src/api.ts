const CLE = "rezo-jeton";

export const session = {
  lire: () => localStorage.getItem(CLE),
  ecrire: (j: string) => localStorage.setItem(CLE, j),
  effacer: () => localStorage.removeItem(CLE),
};

export class ErreurApi extends Error {
  constructor(public statut: number, message: string, public details?: { champ: string; message: string }[]) { super(message); }
}

export async function api<T>(chemin: string, options: { methode?: string; corps?: unknown } = {}): Promise<T> {
  const entetes: Record<string, string> = { "Content-Type": "application/json" };
  const jeton = session.lire();
  if (jeton) entetes.Authorization = `Bearer ${jeton}`;
  const r = await fetch(`/api${chemin}`, {
    method: options.methode ?? "GET",
    headers: entetes,
    body: options.corps === undefined ? undefined : JSON.stringify(options.corps),
  });
  const donnees = await r.json().catch(() => ({}));
  if (r.status === 401 && jeton) { session.effacer(); window.location.href = "/connexion"; }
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

export const dateCourte = (d: string) => new Date(d).toLocaleDateString("fr-FR");
export const dateHeure = (d: string) => new Date(d).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" });
