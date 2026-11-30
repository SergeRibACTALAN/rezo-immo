import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, dateCourte, LIBELLES_APPORTEUR, LIBELLES_DELAI, LIBELLES_ETAPES, LIBELLES_PROFIL } from "../api";

type Ligne = {
  id: string; etape: string; profil: string; vendeurNom: string | null; codePostalBien: string; typeBien: string | null;
  nombrePieces: number | null; delaiVente: string | null; vulnerabilitePossible: boolean; creeLe: string;
  apporteur: { type: string; utilisateur: { prenom: string; nom: string } };
};

const ORDRE = ["NOUVEAU", "QUALIFIE", "RENDEZ_VOUS", "MANDAT", "COMPROMIS", "VENDU", "PERDU", "RETIRE"];

export function Dossiers() {
  const naviguer = useNavigate();
  const [lignes, setLignes] = useState<Ligne[] | null>(null);
  const [filtre, setFiltre] = useState<string | null>(null);
  useEffect(() => { api<Ligne[]>("/dossiers").then(setLignes); }, []);

  const compte = useMemo(() => {
    const c: Record<string, number> = {};
    for (const l of lignes ?? []) c[l.etape] = (c[l.etape] ?? 0) + 1;
    return c;
  }, [lignes]);
  const visibles = (lignes ?? []).filter((l) => !filtre || l.etape === filtre);

  return (
    <>
      <h1>Dossiers vendeurs</h1>
      <div className="onglets">
        <button className={!filtre ? "actif" : ""} onClick={() => setFiltre(null)}>Tous ({lignes?.length ?? 0})</button>
        {ORDRE.map((e) => (
          <button key={e} className={filtre === e ? "actif" : ""} onClick={() => setFiltre(e)}>{LIBELLES_ETAPES[e]} ({compte[e] ?? 0})</button>
        ))}
      </div>
      {lignes === null ? <p>Chargement…</p> : visibles.length === 0 ? (
        <p className="aide">Aucun dossier. Les dossiers arrivent quand un vendeur remplit le formulaire depuis le lien d'un apporteur.</p>
      ) : (
        <table>
          <thead><tr><th>Reçu le</th><th>Vendeur</th><th>Bien</th><th>Délai</th><th>Apporteur</th><th>Étape</th></tr></thead>
          <tbody>
            {visibles.map((l) => (
              <tr key={l.id} className="cliquable" onClick={() => naviguer(`/dossiers/${l.id}`)}>
                <td>{dateCourte(l.creeLe)}</td>
                <td>
                  {l.vendeurNom ?? <span className="aide">effacé</span>}{" "}
                  {l.profil !== "STANDARD" && <span className="pastille">{LIBELLES_PROFIL[l.profil]}</span>}{" "}
                  {l.vulnerabilitePossible && <span className="pastille alerte">Vigilance</span>}
                </td>
                <td>{[l.typeBien, l.nombrePieces ? `${l.nombrePieces} p.` : null, l.codePostalBien].filter(Boolean).join(" · ")}</td>
                <td>{l.delaiVente ? LIBELLES_DELAI[l.delaiVente] : ""}</td>
                <td>{l.apporteur.utilisateur.prenom} {l.apporteur.utilisateur.nom} <span className="aide">({LIBELLES_APPORTEUR[l.apporteur.type]})</span></td>
                <td><span className={`pastille ${l.etape === "VENDU" ? "ok" : ""}`}>{LIBELLES_ETAPES[l.etape]}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
