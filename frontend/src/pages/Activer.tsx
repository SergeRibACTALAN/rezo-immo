import { useEffect, useState, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api, ErreurApi, session } from "../api";

type Infos = { prenom: string; charte: string[]; versionCharte: string };

export function Activer() {
  const { jeton = "" } = useParams();
  const naviguer = useNavigate();
  const [infos, setInfos] = useState<Infos | null>(null);
  const [invalide, setInvalide] = useState<string | null>(null);
  const [accepte, setAccepte] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  useEffect(() => { api<Infos>(`/auth/activation/${encodeURIComponent(jeton)}`).then(setInfos).catch((e: ErreurApi) => setInvalide(e.message)); }, [jeton]);

  async function activer(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (f.get("motDePasse") !== f.get("confirmation")) { setErreur("Les deux mots de passe ne sont pas identiques."); return; }
    try {
      const r = await api<{ jeton: string }>("/auth/activer", { methode: "POST", corps: { jeton, motDePasse: f.get("motDePasse"), charteAcceptee: accepte, versionCharte: infos?.versionCharte } });
      session.ecrire(r.jeton, "APPORTEUR");
      naviguer("/espace");
    } catch (err) {
      const e2 = err as ErreurApi;
      setErreur(e2.details?.length ? e2.details.map((d) => d.message).join(" ") : e2.message);
    }
  }

  return (
    <main className="page-publique">
      <div className="marque">Rezo-immo</div>
      {invalide ? <div className="carte"><h1>Lien expiré</h1><p>{invalide}</p></div> : !infos ? <p>Chargement…</p> : (
        <form className="carte" onSubmit={activer}>
          <h1>Bienvenue {infos.prenom}</h1>
          <h2>La charte de l'apporteur</h2>
          <ul>{infos.charte.map((l) => <li key={l} style={{ marginBottom: ".4rem" }}>{l}</li>)}</ul>
          <label className="consentement"><input type="checkbox" checked={accepte} onChange={(e) => setAccepte(e.target.checked)} /><span>J'ai lu la charte et je m'engage à la respecter.</span></label>
          <div className="ligne">
            <div className="champ"><label htmlFor="motDePasse">Choisissez un mot de passe</label><input id="motDePasse" name="motDePasse" type="password" minLength={10} required autoComplete="new-password" /><span className="aide">10 caractères minimum.</span></div>
            <div className="champ"><label htmlFor="confirmation">Confirmez-le</label><input id="confirmation" name="confirmation" type="password" required autoComplete="new-password" /></div>
          </div>
          {erreur && <div className="erreur">{erreur}</div>}
          <button type="submit" disabled={!accepte}>Activer mon espace</button>
        </form>
      )}
    </main>
  );
}
