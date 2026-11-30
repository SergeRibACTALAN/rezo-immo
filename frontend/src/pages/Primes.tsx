import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, aujourdhui, dateCourte, ErreurApi, euros, LIBELLES_APPORTEUR, LIBELLES_ETAT_PRIME, LIBELLES_REGIME, telecharger } from "../api";

type Prime = {
  id: string; cote: string; montant: number; etat: string; motifBlocage: string | null; motifAnnulation: string | null; regimeSocial: string;
  dueLe: string | null; payeeLe: string | null; creeLe: string;
  apporteur: { id: string; type: string; statut: string; utilisateur: { prenom: string; nom: string } };
  mandat: { numeroMandat: string; acteAuthentiqueLe: string | null; recommandationId: string; recommandation: { codePostalBien: string } };
};

const ETATS = ["EN_ATTENTE", "DUE", "BLOQUEE", "PAYEE", "ANNULEE"];
const petit = { padding: ".2rem .5rem", fontSize: ".8rem" };

export function Primes() {
  const [primes, setPrimes] = useState<Prime[] | null>(null);
  const [filtre, setFiltre] = useState<string | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; texte: string } | null>(null);
  const [annee, setAnnee] = useState(new Date().getFullYear());
  const [datesPaiement, setDatesPaiement] = useState<Record<string, string>>({});

  const charger = useCallback(() => { api<Prime[]>("/primes").then(setPrimes).catch((e: ErreurApi) => setMessage({ ok: false, texte: e.message })); }, []);
  useEffect(() => { charger(); }, [charger]);

  async function agir(action: () => Promise<unknown>, succes?: string) {
    setMessage(null);
    try { await action(); if (succes) setMessage({ ok: true, texte: succes }); charger(); } catch (e) { setMessage({ ok: false, texte: (e as ErreurApi).message }); }
  }

  const visibles = (primes ?? []).filter((p) => !filtre || p.etat === filtre);
  const total = (etat: string) => (primes ?? []).filter((p) => p.etat === etat).reduce((s, p) => s + p.montant, 0);

  return (
    <>
      <h1>Primes</h1>
      <div className="actions" style={{ marginBottom: "1rem", gap: "1.5rem" }}>
        <span>Dues : <strong>{euros(total("DUE"))}</strong></span>
        <span>Bloquées : <strong>{euros(total("BLOQUEE"))}</strong></span>
        <span>En attente de vente : <strong>{euros(total("EN_ATTENTE"))}</strong></span>
        <span className="actions" style={{ marginLeft: "auto" }}>
          Export des primes payées
          <select value={annee} onChange={(e) => setAnnee(Number(e.target.value))} style={{ width: "auto" }}>
            {[0, 1, 2].map((d) => new Date().getFullYear() - d).map((a) => <option key={a}>{a}</option>)}
          </select>
          <button className="secondaire" onClick={() => agir(() => telecharger(`/primes/export?annee=${annee}`, `primes-payees-${annee}.csv`))}>Télécharger (CSV)</button>
        </span>
      </div>
      {message && <div className={message.ok ? "succes" : "erreur"}>{message.texte}</div>}
      <div className="onglets">
        <button className={!filtre ? "actif" : ""} onClick={() => setFiltre(null)}>Toutes ({primes?.length ?? 0})</button>
        {ETATS.map((e) => <button key={e} className={filtre === e ? "actif" : ""} onClick={() => setFiltre(e)}>{LIBELLES_ETAT_PRIME[e]} ({(primes ?? []).filter((p) => p.etat === e).length})</button>)}
      </div>
      {primes === null ? <p>Chargement…</p> : visibles.length === 0 ? <p className="aide">Aucune prime. Une prime est créée quand un mandat est signé sur un dossier recommandé.</p> : (
        <table>
          <thead><tr><th>Apporteur</th><th>Dossier</th><th>Montant</th><th>Régime social</th><th>État</th><th>Actions</th></tr></thead>
          <tbody>
            {visibles.map((p) => {
              const modifiable = p.etat !== "PAYEE" && p.etat !== "ANNULEE";
              return (
                <tr key={p.id}>
                  <td>{p.apporteur.utilisateur.prenom} {p.apporteur.utilisateur.nom}<br /><span className="aide">{LIBELLES_APPORTEUR[p.apporteur.type]} · {p.apporteur.statut === "AGENT_COMMERCIAL" ? "agent commercial" : "occasionnel"}</span></td>
                  <td><Link to={`/dossiers/${p.mandat.recommandationId}`}>Mandat {p.mandat.numeroMandat}</Link><br /><span className="aide">{p.mandat.recommandation.codePostalBien}{p.mandat.acteAuthentiqueLe ? ` · acte du ${dateCourte(p.mandat.acteAuthentiqueLe)}` : ""}</span></td>
                  <td>
                    {modifiable ? (
                      <input type="number" min={0} defaultValue={p.montant} style={{ width: 95 }}
                        onBlur={(e) => Number(e.target.value) !== p.montant && agir(() => api(`/primes/${p.id}`, { methode: "PATCH", corps: { montant: Number(e.target.value) } }), "Montant modifié.")} />
                    ) : euros(p.montant)}
                  </td>
                  <td>
                    {modifiable ? (
                      <select value={p.regimeSocial} onChange={(e) => agir(() => api(`/primes/${p.id}`, { methode: "PATCH", corps: { regimeSocial: e.target.value } }))} style={{ fontSize: ".85rem", padding: ".3rem" }}>
                        {Object.entries(LIBELLES_REGIME).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                      </select>
                    ) : LIBELLES_REGIME[p.regimeSocial]}
                  </td>
                  <td>
                    <span className={`pastille ${p.etat === "PAYEE" ? "ok" : p.etat === "BLOQUEE" ? "alerte" : ""}`}>{LIBELLES_ETAT_PRIME[p.etat]}</span>
                    {p.etat === "PAYEE" && p.payeeLe && <div className="aide">le {dateCourte(p.payeeLe)}</div>}
                    {p.motifBlocage && <div className="aide">{p.motifBlocage}</div>}
                    {p.motifAnnulation && <div className="aide">{p.motifAnnulation}</div>}
                  </td>
                  <td>
                    <div className="actions">
                      {p.etat === "DUE" && (
                        <>
                          <input type="date" value={datesPaiement[p.id] ?? aujourdhui()} onChange={(e) => setDatesPaiement({ ...datesPaiement, [p.id]: e.target.value })} style={{ width: "auto", fontSize: ".85rem", padding: ".25rem" }} />
                          <button style={petit} onClick={() => agir(() => api(`/primes/${p.id}/payer`, { methode: "POST", corps: { payeeLe: datesPaiement[p.id] ?? aujourdhui() } }), "Prime marquée payée, apporteur prévenu.")}>Marquer payée</button>
                        </>
                      )}
                      {p.etat === "BLOQUEE" && <button className="secondaire" style={petit} onClick={() => agir(() => api(`/primes/${p.id}/reevaluer`, { methode: "POST" }), "Prime réévaluée.")}>Réévaluer</button>}
                      {modifiable && (
                        <button className="danger" style={petit} onClick={() => {
                          const motif = window.prompt("Motif de l'annulation ?");
                          if (motif) agir(() => api(`/primes/${p.id}/annuler`, { methode: "POST", corps: { motif } }), "Prime annulée.");
                        }}>Annuler</button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
      <p className="aide" style={{ marginTop: "1rem" }}>
        Une prime ne peut être payée qu'une fois due (vente signée chez le notaire) et son régime social renseigné. Le régime social est à confirmer par rescrit Urssaf.
        Une prime bloquée se débloque quand la cause disparaît : charte de l'employeur signée, ou apporteur devenu agent commercial.
      </p>
    </>
  );
}
