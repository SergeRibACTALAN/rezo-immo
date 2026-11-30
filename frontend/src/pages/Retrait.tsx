import { useState } from "react";
import { useParams } from "react-router-dom";
import { api, ErreurApi } from "../api";

export function Retrait() {
  const { jeton = "" } = useParams();
  const [etat, setEtat] = useState<"attente" | "fait" | "erreur">("attente");
  const [message, setMessage] = useState("");

  async function retirer() {
    try {
      await api(`/public/retrait/${encodeURIComponent(jeton)}`, { methode: "POST" });
      setEtat("fait");
    } catch (e) {
      setEtat("erreur");
      setMessage((e as ErreurApi).message);
    }
  }

  return (
    <main className="page-publique">
      <div className="marque">Rezo-immo</div>
      <div className="carte">
        <h1>Retirer mon accord</h1>
        {etat === "attente" && (
          <>
            <p>L'agence ne vous contactera plus et vos coordonnées seront effacées.</p>
            <button className="danger" onClick={retirer}>Retirer mon accord</button>
          </>
        )}
        {etat === "fait" && <div className="succes">C'est fait : vos coordonnées ont été effacées.</div>}
        {etat === "erreur" && <div className="erreur">{message}</div>}
      </div>
    </main>
  );
}
