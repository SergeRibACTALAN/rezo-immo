import { useEffect, useState, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api, ErreurApi } from "../api";

type Lien = { prenom: string; type: string };
type Consentement = { texte: string; version: string };

export function Formulaire() {
  const { code = "" } = useParams();
  const naviguer = useNavigate();
  const [lien, setLien] = useState<Lien | null>(null);
  const [consentement, setConsentement] = useState<Consentement | null>(null);
  const [lienInvalide, setLienInvalide] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const [accord, setAccord] = useState(false);

  useEffect(() => {
    api<Lien>(`/public/lien/${encodeURIComponent(code)}`).then(setLien).catch(() => setLienInvalide(true));
    api<Consentement>("/public/consentement").then(setConsentement).catch(() => setErreur("Service indisponible, réessayez plus tard."));
  }, [code]);

  async function envoyer(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!consentement) return;
    const f = new FormData(e.currentTarget);
    const texte = (n: string) => (String(f.get(n) ?? "").trim() || undefined);
    const nombre = (n: string) => (texte(n) ? Number(texte(n)) : undefined);
    setErreur(null);
    setEnvoi(true);
    try {
      const r = await api<{ jetonRetrait: string }>("/public/recommandations", {
        methode: "POST",
        corps: {
          codeLien: code, vendeurNom: texte("nom"), vendeurEmail: texte("email"), vendeurTelephone: texte("telephone"),
          codePostalBien: texte("codePostal"), typeBien: texte("typeBien"), surfaceM2: nombre("surface"),
          nombrePieces: nombre("pieces"), delaiVente: texte("delai"), profil: texte("profil") ?? "STANDARD",
          message: texte("message"), consentement: accord, versionConsentement: consentement.version,
        },
      });
      naviguer("/merci", { state: { jeton: r.jetonRetrait, prenom: lien?.prenom } });
    } catch (err) {
      const e2 = err as ErreurApi;
      setErreur(e2.details?.length ? e2.details.map((d) => d.message).join(" ") : e2.message);
    } finally {
      setEnvoi(false);
    }
  }

  if (lienInvalide) {
    return (
      <main className="page-publique">
        <div className="marque">Rezo-immo</div>
        <div className="carte"><h1>Lien non valide</h1><p>Ce lien n'est plus actif. Demandez un nouveau lien à la personne qui vous l'a transmis.</p></div>
      </main>
    );
  }

  return (
    <main className="page-publique">
      <div className="marque">Rezo-immo</div>
      <h1>Vous pensez vendre un logement ?</h1>
      <p>
        {lien ? <><strong>{lien.prenom}</strong> ({lien.type}) vous a recommandé notre agence.</> : "Chargement…"}{" "}
        Laissez vos coordonnées : un conseiller vous rappelle, sans engagement.
      </p>
      <form className="carte" onSubmit={envoyer} noValidate>
        <div className="champ"><label htmlFor="nom">Votre nom</label><input id="nom" name="nom" required autoComplete="name" /></div>
        <div className="ligne">
          <div className="champ"><label htmlFor="telephone">Téléphone</label><input id="telephone" name="telephone" type="tel" autoComplete="tel" /></div>
          <div className="champ"><label htmlFor="email">E-mail</label><input id="email" name="email" type="email" autoComplete="email" /></div>
        </div>
        <p className="aide" style={{ marginTop: "-.5rem" }}>Un téléphone ou un e-mail suffit.</p>
        <div className="ligne">
          <div className="champ"><label htmlFor="codePostal">Code postal du logement</label><input id="codePostal" name="codePostal" inputMode="numeric" maxLength={5} required /></div>
          <div className="champ">
            <label htmlFor="typeBien">Type de logement</label>
            <select id="typeBien" name="typeBien" defaultValue=""><option value="">—</option><option>Appartement</option><option>Maison</option><option>Autre</option></select>
          </div>
        </div>
        <div className="ligne">
          <div className="champ"><label htmlFor="surface">Surface (m²)</label><input id="surface" name="surface" type="number" min={1} /></div>
          <div className="champ"><label htmlFor="pieces">Nombre de pièces</label><input id="pieces" name="pieces" type="number" min={1} /></div>
        </div>
        <div className="champ">
          <label htmlFor="delai">Quand souhaitez-vous vendre ?</label>
          <select id="delai" name="delai" defaultValue="">
            <option value="">Je ne sais pas encore</option><option value="MOINS_3_MOIS">Dans moins de 3 mois</option>
            <option value="3_A_6_MOIS">Dans 3 à 6 mois</option><option value="6_A_12_MOIS">Dans 6 à 12 mois</option><option value="PLUS_12_MOIS">Dans plus d'un an</option>
          </select>
        </div>
        <div className="champ">
          <span className="etiquette">Votre situation</span>
          <div className="choix">
            <label><input type="radio" name="profil" value="STANDARD" defaultChecked /> Je vends mon logement</label>
            <label><input type="radio" name="profil" value="SENIOR" /> Je suis âgé(e), ou je vends pour un parent âgé : je souhaite être accompagné(e)</label>
            <label><input type="radio" name="profil" value="ETRANGER" /> J'habite à l'étranger et je veux vendre sans me déplacer</label>
          </div>
        </div>
        <div className="champ"><label htmlFor="message">Un mot pour le conseiller (facultatif)</label><textarea id="message" name="message" maxLength={2000} /></div>
        <label className="consentement">
          <input type="checkbox" checked={accord} onChange={(e) => setAccord(e.target.checked)} />
          <span>{consentement?.texte ?? "…"}</span>
        </label>
        {erreur && <div className="erreur" role="alert">{erreur}</div>}
        <button type="submit" disabled={!accord || envoi || !consentement}>{envoi ? "Envoi…" : "Être rappelé(e)"}</button>
      </form>
    </main>
  );
}
