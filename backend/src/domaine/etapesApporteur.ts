// Ce que l'apporteur voit de l'avancement : simplifié, sans le détail du travail de l'agence.
import type { Etape } from "./dossier";

export type EtapeApporteur = "RECU" | "EN_COURS" | "MANDAT_SIGNE" | "VENDU" | "NON_ABOUTI";

export function etapePourApporteur(etape: Etape): EtapeApporteur {
  switch (etape) {
    case "NOUVEAU": return "RECU";
    case "QUALIFIE":
    case "RENDEZ_VOUS": return "EN_COURS";
    case "MANDAT":
    case "COMPROMIS": return "MANDAT_SIGNE";
    case "VENDU": return "VENDU";
    case "PERDU":
    case "RETIRE": return "NON_ABOUTI";
  }
}
