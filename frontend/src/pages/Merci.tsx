import { useLocation } from "react-router-dom";
import { urlPublique } from "../api";

export function Merci() {
  const etat = useLocation().state as { jeton?: string; prenom?: string } | null;
  const lienRetrait = etat?.jeton ? urlPublique(`retrait/${etat.jeton}`) : null;
  return (
    <main className="page-publique">
      <div className="marque">Rezo-immo</div>
      <div className="carte">
        <h1>Merci, c'est noté</h1>
        <p>Un conseiller vous contacte rapidement.{etat?.prenom ? ` Vous pouvez remercier ${etat.prenom} !` : ""}</p>
        {lienRetrait && (
          <>
            <h2>Changer d'avis</h2>
            <p>Gardez ce lien : tant qu'aucun mandat de vente n'est signé, il vous permet de retirer votre accord. Vos coordonnées seront alors effacées. Ensuite, adressez-vous directement à l'agence.</p>
            <p><code className="lien">{lienRetrait}</code></p>
          </>
        )}
      </div>
    </main>
  );
}
