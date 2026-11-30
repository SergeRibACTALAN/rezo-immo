// Règles d'avancement d'un dossier vendeur (recommandation).

export type Etape =
  | "NOUVEAU"
  | "QUALIFIE"
  | "RENDEZ_VOUS"
  | "MANDAT"
  | "COMPROMIS"
  | "VENDU"
  | "PERDU"
  | "RETIRE";

const SUIVANTES: Record<Etape, Etape[]> = {
  NOUVEAU: ["QUALIFIE", "PERDU", "RETIRE"],
  QUALIFIE: ["RENDEZ_VOUS", "PERDU", "RETIRE"],
  RENDEZ_VOUS: ["MANDAT", "PERDU", "RETIRE"],
  // Une fois le mandat signé, le vendeur ne peut plus effacer ses données en ligne : le mandat doit être exécuté ou résilié avec l'agence.
  MANDAT: ["COMPROMIS", "PERDU"],
  COMPROMIS: ["VENDU", "PERDU"],
  VENDU: [],
  PERDU: [],
  RETIRE: [],
};

export interface DossierPourTransition {
  etape: Etape;
  vulnerabilitePossible: boolean;
  nombreContactsConfiance: number;
  estimationIndependante: string | null;
  motifPerte?: string | null;
}

export type Resultat = { ok: true } | { ok: false; raison: string };

export function peutPasser(dossier: DossierPourTransition, cible: Etape): Resultat {
  if (!SUIVANTES[dossier.etape].includes(cible)) {
    return { ok: false, raison: `Passage impossible de ${dossier.etape} à ${cible}.` };
  }
  if (cible === "MANDAT" && dossier.vulnerabilitePossible) {
    if (dossier.nombreContactsConfiance === 0) {
      return { ok: false, raison: "Vendeur possiblement vulnérable : un contact de confiance (proche ou notaire) est obligatoire avant le mandat." };
    }
    if (!dossier.estimationIndependante) {
      return { ok: false, raison: "Vendeur possiblement vulnérable : une estimation indépendante est obligatoire avant le mandat." };
    }
  }
  if (cible === "PERDU" && !dossier.motifPerte?.trim()) {
    return { ok: false, raison: "Le motif de perte est obligatoire." };
  }
  return { ok: true };
}
