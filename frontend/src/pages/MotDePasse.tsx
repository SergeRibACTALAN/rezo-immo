import { useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { api, ErreurApi } from "../api";

export function MotDePasseOublie() {
  const [message, setMessage] = useState<string | null>(null);
  async function envoyer(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const r = await api<{ message: string }>("/auth/mot-de-passe-oublie", { methode: "POST", corps: { email: f.get("email") } }).catch((err: ErreurApi) => ({ message: err.message }));
    setMessage(r.message);
  }
  return (
    <main className="page-publique" style={{ maxWidth: 420 }}>
      <div className="marque">Rezo-immo</div>
      <form className="carte" onSubmit={envoyer}>
        <h1>Mot de passe oublié</h1>
        {message ? <div className="succes">{message}</div> : (
          <>
            <div className="champ"><label htmlFor="email">Votre e-mail</label><input id="email" name="email" type="email" required autoComplete="email" /></div>
            <button type="submit">Recevoir un lien</button>
          </>
        )}
        <p className="aide" style={{ marginBottom: 0 }}><Link to="/connexion">Retour à la connexion</Link></p>
      </form>
    </main>
  );
}

export function Reinitialiser() {
  const { jeton = "" } = useParams();
  const [etat, setEtat] = useState<{ ok: boolean; texte: string } | null>(null);
  async function changer(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (f.get("motDePasse") !== f.get("confirmation")) { setEtat({ ok: false, texte: "Les deux mots de passe ne sont pas identiques." }); return; }
    try {
      const r = await api<{ message: string }>("/auth/reinitialiser", { methode: "POST", corps: { jeton, motDePasse: f.get("motDePasse") } });
      setEtat({ ok: true, texte: r.message });
    } catch (err) {
      const e2 = err as ErreurApi;
      setEtat({ ok: false, texte: e2.details?.length ? e2.details.map((d) => d.message).join(" ") : e2.message });
    }
  }
  return (
    <main className="page-publique" style={{ maxWidth: 420 }}>
      <div className="marque">Rezo-immo</div>
      <form className="carte" onSubmit={changer}>
        <h1>Nouveau mot de passe</h1>
        {etat?.ok ? <div className="succes">{etat.texte} <Link to="/connexion">Se connecter</Link></div> : (
          <>
            <div className="champ"><label htmlFor="motDePasse">Nouveau mot de passe</label><input id="motDePasse" name="motDePasse" type="password" minLength={10} required autoComplete="new-password" /></div>
            <div className="champ"><label htmlFor="confirmation">Confirmez-le</label><input id="confirmation" name="confirmation" type="password" required autoComplete="new-password" /></div>
            {etat && <div className="erreur">{etat.texte}</div>}
            <button type="submit">Changer mon mot de passe</button>
          </>
        )}
      </form>
    </main>
  );
}
