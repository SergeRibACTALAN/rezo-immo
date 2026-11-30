import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { api, ErreurApi } from "../api";

export function Inscription() {
  const [type, setType] = useState("GARDIEN");
  const [message, setMessage] = useState<{ ok: boolean; texte: string } | null>(null);

  async function envoyer(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const t = (n: string) => String(f.get(n) ?? "").trim() || undefined;
    try {
      const r = await api<{ message: string }>("/public/inscription", {
        methode: "POST",
        corps: { prenom: t("prenom"), nom: t("nom"), email: t("email"), telephone: t("telephone"), type: t("type"), employeurDeclare: t("employeurDeclare") },
      });
      setMessage({ ok: true, texte: r.message });
    } catch (err) {
      const e2 = err as ErreurApi;
      setMessage({ ok: false, texte: e2.details?.length ? e2.details.map((d) => d.message).join(" ") : e2.message });
    }
  }

  return (
    <main className="page-publique">
      <div className="marque">Rezo-immo</div>
      <h1>Devenir apporteur</h1>
      <p>Vous êtes gardien d'immeuble, voisin attentif ou commerçant du quartier ? Recommandez notre agence aux propriétaires qui veulent vendre : vous recevez une prime quand la vente est signée chez le notaire.</p>
      {message?.ok ? <div className="succes">{message.texte}</div> : (
        <form className="carte" onSubmit={envoyer}>
          <div className="ligne">
            <div className="champ"><label htmlFor="prenom">Prénom</label><input id="prenom" name="prenom" required autoComplete="given-name" /></div>
            <div className="champ"><label htmlFor="nom">Nom</label><input id="nom" name="nom" required autoComplete="family-name" /></div>
          </div>
          <div className="ligne">
            <div className="champ"><label htmlFor="email">E-mail</label><input id="email" name="email" type="email" required autoComplete="email" /></div>
            <div className="champ"><label htmlFor="telephone">Téléphone</label><input id="telephone" name="telephone" type="tel" autoComplete="tel" /></div>
          </div>
          <div className="champ">
            <span className="etiquette">Vous êtes</span>
            <div className="choix">
              <label><input type="radio" name="type" value="GARDIEN" checked={type === "GARDIEN"} onChange={() => setType("GARDIEN")} /> Gardien d'immeuble</label>
              <label><input type="radio" name="type" value="VOISIN" checked={type === "VOISIN"} onChange={() => setType("VOISIN")} /> Habitant ou voisin</label>
              <label><input type="radio" name="type" value="PRESCRIPTEUR" checked={type === "PRESCRIPTEUR"} onChange={() => setType("PRESCRIPTEUR")} /> Professionnel du quartier (commerçant, artisan…)</label>
            </div>
          </div>
          {type === "GARDIEN" && (
            <div className="champ">
              <label htmlFor="employeurDeclare">Syndic ou bailleur qui vous emploie</label>
              <input id="employeurDeclare" name="employeurDeclare" required />
              <span className="aide">Votre employeur sera informé de votre participation : c'est ce qui vous protège.</span>
            </div>
          )}
          {message && <div className="erreur">{message.texte}</div>}
          <button type="submit">M'inscrire</button>
          <p className="aide" style={{ marginBottom: 0 }}>Déjà inscrit ? <Link to="/connexion">Se connecter</Link></p>
        </form>
      )}
    </main>
  );
}
