import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { accueil, api, ErreurApi, session } from "../api";

export function Connexion() {
  const naviguer = useNavigate();
  const [erreur, setErreur] = useState<string | null>(null);

  async function connecter(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    try {
      const r = await api<{ jeton: string; utilisateur: { role: string } }>("/auth/connexion", { methode: "POST", corps: { email: f.get("email"), motDePasse: f.get("motDePasse") } });
      session.ecrire(r.jeton, r.utilisateur.role);
      naviguer(accueil(r.utilisateur.role));
    } catch (err) {
      setErreur((err as ErreurApi).message);
    }
  }

  return (
    <main className="page-publique" style={{ maxWidth: 420 }}>
      <div className="marque">Rezo-immo</div>
      <form className="carte" onSubmit={connecter}>
        <h1>Connexion</h1>
        <div className="champ"><label htmlFor="email">E-mail</label><input id="email" name="email" type="email" required autoComplete="username" /></div>
        <div className="champ"><label htmlFor="motDePasse">Mot de passe</label><input id="motDePasse" name="motDePasse" type="password" required autoComplete="current-password" /></div>
        {erreur && <div className="erreur">{erreur}</div>}
        <button type="submit">Se connecter</button>
        <p className="aide" style={{ marginBottom: 0 }}><Link to="/mot-de-passe-oublie">Mot de passe oublié ?</Link> · <Link to="/devenir-apporteur">Devenir apporteur</Link></p>
      </form>
    </main>
  );
}
