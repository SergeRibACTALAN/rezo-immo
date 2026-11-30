import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, dateCourte, ErreurApi, LIBELLES_APPORTEUR, LIBELLES_AVANCEMENT, LIBELLES_ETAT_PRIME, session } from "../api";

type Moi = {
  prenom: string; nom: string; email: string; telephone: string | null; type: string; statut: string; actif: boolean;
  codeLien: string | null; employeur: { nom: string; charteSignee: boolean } | null; employeurDeclare: string | null;
};
type Reco = { id: string; creeLe: string; codePostalBien: string; typeBien: string | null; nombrePieces: number | null; avancement: string };
type Prime = { id: string; cote: string; montant: number; etat: string; motifBlocage: string | null; dueLe: string | null; payeeLe: string | null; codePostal: string };

const euros = (n: number) => n.toLocaleString("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });

export function Espace() {
  const naviguer = useNavigate();
  const [moi, setMoi] = useState<Moi | null>(null);
  const [recos, setRecos] = useState<Reco[]>([]);
  const [primes, setPrimes] = useState<Prime[]>([]);
  const [copie, setCopie] = useState(false);
  const [profil, setProfil] = useState({ telephone: "", employeurDeclare: "" });
  const [message, setMessage] = useState<{ ok: boolean; texte: string } | null>(null);

  const charger = useCallback(() => {
    api<Moi>("/espace/moi").then((m) => { setMoi(m); setProfil({ telephone: m.telephone ?? "", employeurDeclare: m.employeurDeclare ?? "" }); });
    api<Reco[]>("/espace/recommandations").then(setRecos);
    api<Prime[]>("/espace/primes").then(setPrimes);
  }, []);
  useEffect(() => {
    if (!session.lire() || session.role() !== "APPORTEUR") { naviguer("/connexion"); return; }
    charger();
  }, [charger, naviguer]);

  if (!moi) return <main className="page-publique"><p>Chargement…</p></main>;
  const lien = moi.codeLien ? `${window.location.origin}/r/${moi.codeLien}` : null;
  const texte = lien ? `Bonjour, si vous pensez vendre votre logement, voici l'agence que je recommande. Laissez-y vos coordonnées, un conseiller vous rappellera : ${lien}` : "";

  async function partager() {
    if (navigator.share) { await navigator.share({ text: texte }).catch(() => undefined); return; }
    await navigator.clipboard?.writeText(texte);
    setCopie(true);
  }

  async function enregistrer() {
    try {
      await api("/espace/profil", { methode: "PATCH", corps: { telephone: profil.telephone || null, employeurDeclare: profil.employeurDeclare || null } });
      setMessage({ ok: true, texte: "Profil enregistré." });
      charger();
    } catch (e) { setMessage({ ok: false, texte: (e as ErreurApi).message }); }
  }

  return (
    <main className="page-publique">
      <div className="actions" style={{ justifyContent: "space-between", marginBottom: "1rem" }}>
        <div className="marque" style={{ margin: 0 }}>Rezo-immo</div>
        <a href="#" onClick={(e) => { e.preventDefault(); session.effacer(); naviguer("/connexion"); }}>Se déconnecter</a>
      </div>
      <h1>Bonjour {moi.prenom}</h1>

      <section className="carte">
        <h2 style={{ marginTop: 0 }}>Mon lien</h2>
        {lien ? (
          <>
            <p>Transmettez ce lien au propriétaire qui pense vendre. C'est lui qui remplit le formulaire : ne saisissez jamais ses coordonnées à sa place.</p>
            <p><code className="lien">{lien}</code></p>
            <div className="actions">
              <button onClick={partager}>{copie ? "Message copié" : "Partager le lien"}</button>
              <a href={`sms:?&body=${encodeURIComponent(texte)}`}><button className="secondaire" type="button">Par SMS</button></a>
              <a href={`https://wa.me/?text=${encodeURIComponent(texte)}`} target="_blank" rel="noreferrer"><button className="secondaire" type="button">Par WhatsApp</button></a>
            </div>
          </>
        ) : (
          <div className="succes">Votre inscription est en cours de validation par l'agence. Votre lien apparaîtra ici dès qu'elle sera validée.</div>
        )}
      </section>

      <h2>Mes recommandations</h2>
      {recos.length === 0 ? <p className="aide">Aucune pour l'instant.</p> : (
        <table>
          <thead><tr><th>Reçue le</th><th>Logement</th><th>Avancement</th></tr></thead>
          <tbody>
            {recos.map((r) => (
              <tr key={r.id}>
                <td>{dateCourte(r.creeLe)}</td>
                <td>{[r.typeBien, r.nombrePieces ? `${r.nombrePieces} p.` : null, r.codePostalBien].filter(Boolean).join(" · ")}</td>
                <td><span className={`pastille ${r.avancement === "VENDU" || r.avancement === "MANDAT_SIGNE" ? "ok" : ""}`}>{LIBELLES_AVANCEMENT[r.avancement]}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <h2>Mes primes</h2>
      {primes.length === 0 ? <p className="aide">Une prime est créée quand un mandat est signé, et elle est versée après la signature de la vente chez le notaire.</p> : (
        <table>
          <thead><tr><th>Logement</th><th>Montant</th><th>État</th></tr></thead>
          <tbody>
            {primes.map((p) => (
              <tr key={p.id}>
                <td>{p.codePostal}</td>
                <td>{euros(p.montant)}</td>
                <td>{LIBELLES_ETAT_PRIME[p.etat]}{p.etat === "PAYEE" && p.payeeLe ? ` le ${dateCourte(p.payeeLe)}` : ""}{p.motifBlocage ? <><br /><span className="aide">{p.motifBlocage}</span></> : null}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <h2>Mon profil</h2>
      <section className="carte">
        <dl style={{ marginBottom: "1rem" }}>
          <dt>Nom</dt><dd>{moi.prenom} {moi.nom}</dd>
          <dt>E-mail</dt><dd>{moi.email}</dd>
          <dt>Rôle</dt><dd>{LIBELLES_APPORTEUR[moi.type]} · {moi.statut === "AGENT_COMMERCIAL" ? "agent commercial habilité" : "apporteur occasionnel"}</dd>
          {moi.type === "GARDIEN" && (
            <><dt>Employeur</dt><dd>{moi.employeur ? <>{moi.employeur.nom} <span className={`pastille ${moi.employeur.charteSignee ? "ok" : "alerte"}`}>{moi.employeur.charteSignee ? "charte signée" : "charte en attente"}</span></> : "en cours de vérification par l'agence"}</dd></>
          )}
        </dl>
        <div className="ligne">
          <div className="champ"><label htmlFor="tel">Téléphone</label><input id="tel" value={profil.telephone} onChange={(e) => setProfil({ ...profil, telephone: e.target.value })} /></div>
          {moi.type === "GARDIEN" && !moi.employeur && (
            <div className="champ"><label htmlFor="emp">Syndic ou bailleur qui vous emploie</label><input id="emp" value={profil.employeurDeclare} onChange={(e) => setProfil({ ...profil, employeurDeclare: e.target.value })} /></div>
          )}
        </div>
        {message && <div className={message.ok ? "succes" : "erreur"}>{message.texte}</div>}
        <button className="secondaire" onClick={enregistrer}>Enregistrer</button>
      </section>
    </main>
  );
}
