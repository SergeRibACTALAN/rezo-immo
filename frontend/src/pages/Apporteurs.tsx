import { useCallback, useEffect, useState, type FormEvent } from "react";
import { api, dateCourte, ErreurApi, LIBELLES_APPORTEUR } from "../api";

type Apporteur = {
  id: string; type: string; statut: string; codeLien: string; actif: boolean; creeLe: string;
  utilisateur: { prenom: string; nom: string; email: string };
  employeur: { nom: string; type: string; charteSigneeLe: string | null } | null;
  _count: { recommandations: number };
};
type Employeur = { id: string; nom: string; type: string; charteSigneeLe: string | null };

const LIBELLES_EMPLOYEUR: Record<string, string> = { SYNDIC: "Syndic", BAILLEUR_PRIVE: "Bailleur privé", BAILLEUR_SOCIAL: "Bailleur social" };

export function Apporteurs() {
  const [liste, setListe] = useState<Apporteur[] | null>(null);
  const [employeurs, setEmployeurs] = useState<Employeur[]>([]);
  const [message, setMessage] = useState<{ ok: boolean; texte: string } | null>(null);
  const [type, setType] = useState("GARDIEN");

  const charger = useCallback(() => {
    api<Apporteur[]>("/apporteurs").then(setListe);
    api<Employeur[]>("/apporteurs/employeurs").then(setEmployeurs);
  }, []);
  useEffect(() => { charger(); }, [charger]);

  const lien = (code: string) => `${window.location.origin}/r/${code}`;

  async function creer(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const t = (n: string) => String(f.get(n) ?? "").trim() || undefined;
    try {
      const r = await api<{ codeLien: string }>("/apporteurs", { methode: "POST", corps: { prenom: t("prenom"), nom: t("nom"), email: t("email"), telephone: t("telephone"), type: t("type"), employeurId: t("employeurId") } });
      setMessage({ ok: true, texte: `Apporteur créé. Son lien : ${lien(r.codeLien)}` });
      form.reset();
      setType("GARDIEN");
      charger();
    } catch (err) {
      const e2 = err as ErreurApi;
      setMessage({ ok: false, texte: e2.details?.length ? e2.details.map((d) => `${d.champ} : ${d.message}`).join(" ; ") : e2.message });
    }
  }

  async function creerEmployeur(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    try {
      await api("/apporteurs/employeurs", { methode: "POST", corps: { nom: String(f.get("nom") ?? "").trim(), type: f.get("type"), charteSigneeLe: f.get("charte") || undefined } });
      form.reset();
      charger();
    } catch (err) {
      setMessage({ ok: false, texte: (err as ErreurApi).message });
    }
  }

  async function basculer(a: Apporteur) {
    await api(`/apporteurs/${a.id}`, { methode: "PATCH", corps: { actif: !a.actif } }).catch((e: ErreurApi) => setMessage({ ok: false, texte: e.message }));
    charger();
  }

  return (
    <>
      <h1>Apporteurs</h1>
      {message && <div className={message.ok ? "succes" : "erreur"}>{message.texte}</div>}
      {liste === null ? <p>Chargement…</p> : liste.length === 0 ? <p className="aide">Aucun apporteur pour l'instant.</p> : (
        <table>
          <thead><tr><th>Apporteur</th><th>Type</th><th>Employeur</th><th>Lien à transmettre</th><th>Dossiers</th><th></th></tr></thead>
          <tbody>
            {liste.map((a) => (
              <tr key={a.id} style={{ opacity: a.actif ? 1 : 0.5 }}>
                <td>{a.utilisateur.prenom} {a.utilisateur.nom}<br /><span className="aide">{a.utilisateur.email} · depuis le {dateCourte(a.creeLe)}</span></td>
                <td>{LIBELLES_APPORTEUR[a.type]}</td>
                <td>
                  {a.employeur ? <>{a.employeur.nom} <span className={`pastille ${a.employeur.charteSigneeLe ? "ok" : "alerte"}`}>{a.employeur.charteSigneeLe ? "Charte signée" : "Sans charte"}</span></> :
                    a.type === "GARDIEN" ? <span className="pastille alerte">Employeur à renseigner</span> : ""}
                </td>
                <td>
                  <code className="lien">{lien(a.codeLien)}</code>{" "}
                  <button className="secondaire" style={{ padding: ".2rem .5rem", fontSize: ".8rem" }} onClick={() => navigator.clipboard?.writeText(lien(a.codeLien))}>Copier</button>
                </td>
                <td>{a._count.recommandations}</td>
                <td><button className="secondaire" style={{ padding: ".2rem .5rem", fontSize: ".8rem" }} onClick={() => basculer(a)}>{a.actif ? "Désactiver" : "Réactiver"}</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <div className="grille" style={{ marginTop: "1.5rem" }}>
        <form className="carte" onSubmit={creer}>
          <h2 style={{ marginTop: 0 }}>Ajouter un apporteur</h2>
          <div className="ligne">
            <div className="champ"><label htmlFor="prenom">Prénom</label><input id="prenom" name="prenom" required /></div>
            <div className="champ"><label htmlFor="nom">Nom</label><input id="nom" name="nom" required /></div>
          </div>
          <div className="ligne">
            <div className="champ"><label htmlFor="email">E-mail</label><input id="email" name="email" type="email" required /></div>
            <div className="champ"><label htmlFor="telephone">Téléphone</label><input id="telephone" name="telephone" /></div>
          </div>
          <div className="ligne">
            <div className="champ">
              <label htmlFor="type">Type</label>
              <select id="type" name="type" value={type} onChange={(e) => setType(e.target.value)}><option value="GARDIEN">Gardien</option><option value="VOISIN">Voisin</option><option value="PRESCRIPTEUR">Prescripteur</option></select>
            </div>
            {type === "GARDIEN" && (
              <div className="champ">
                <label htmlFor="employeurId">Employeur du gardien</label>
                <select id="employeurId" name="employeurId" defaultValue="">
                  <option value="">À renseigner</option>
                  {employeurs.filter((e) => e.type !== "BAILLEUR_SOCIAL").map((e) => <option key={e.id} value={e.id}>{e.nom}</option>)}
                </select>
              </div>
            )}
          </div>
          <button type="submit">Créer et obtenir son lien</button>
        </form>

        <form className="carte" onSubmit={creerEmployeur}>
          <h2 style={{ marginTop: 0 }}>Ajouter un employeur</h2>
          <div className="champ"><label htmlFor="nomEmployeur">Nom (syndic ou bailleur)</label><input id="nomEmployeur" name="nom" required /></div>
          <div className="champ">
            <label htmlFor="typeEmployeur">Type</label>
            <select id="typeEmployeur" name="type" defaultValue="SYNDIC">{Object.entries(LIBELLES_EMPLOYEUR).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
          </div>
          <div className="champ"><label htmlFor="charte">Charte signée le (facultatif)</label><input id="charte" name="charte" type="date" /></div>
          <p className="aide">Sans charte signée, les primes des gardiens de cet employeur restent bloquées. Les bailleurs sociaux sont exclus au lancement.</p>
          <button className="secondaire" type="submit">Ajouter</button>
        </form>
      </div>
    </>
  );
}
