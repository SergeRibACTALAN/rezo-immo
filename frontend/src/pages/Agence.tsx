import { useCallback, useEffect, useState, type FormEvent } from "react";
import { api, dateCourte, ErreurApi, session } from "../api";

type Agence = { id: string; nom: string; type: string; numeroCarteT: string; cciDelivrance: string; garantieFinanciere: string; carteValideJusquau: string | null; actif: boolean };

export function Agence() {
  const [agences, setAgences] = useState<Agence[] | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; texte: string } | null>(null);
  const admin = session.role() === "ADMIN";
  const charger = useCallback(() => { api<Agence[]>("/agences").then(setAgences); }, []);
  useEffect(() => { charger(); }, [charger]);
  const centrale = agences?.find((a) => a.type === "CENTRALE" && a.actif) ?? null;

  async function enregistrer(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const t = (n: string) => String(f.get(n) ?? "").trim() || undefined;
    const corps = { nom: t("nom"), numeroCarteT: t("numeroCarteT"), cciDelivrance: t("cciDelivrance"), garantieFinanciere: t("garantieFinanciere"), carteValideJusquau: t("carteValideJusquau") };
    try {
      if (centrale) await api(`/agences/${centrale.id}`, { methode: "PATCH", corps });
      else await api("/agences", { methode: "POST", corps: { ...corps, type: "CENTRALE" } });
      setMessage({ ok: true, texte: "Agence enregistrée." });
      charger();
    } catch (err) {
      const e2 = err as ErreurApi;
      setMessage({ ok: false, texte: e2.details?.length ? e2.details.map((d) => `${d.champ} : ${d.message}`).join(" ; ") : e2.message });
    }
  }

  if (!agences) return <p>Chargement…</p>;
  return (
    <>
      <h1>Agence centrale</h1>
      <p className="aide">C'est elle qui porte les mandats. Sans carte professionnelle valide, aucun mandat ne peut être enregistré.</p>
      {message && <div className={message.ok ? "succes" : "erreur"}>{message.texte}</div>}
      {!centrale && !admin && <div className="erreur">Aucune agence centrale renseignée. Demandez à un administrateur de la créer.</div>}
      {(admin || centrale) && (
        <form className="carte" onSubmit={enregistrer} style={{ maxWidth: 640 }} key={centrale?.id ?? "nouvelle"}>
          <fieldset disabled={!admin} style={{ border: 0, padding: 0, margin: 0 }}>
            <div className="champ"><label htmlFor="nom">Nom de l'agence</label><input id="nom" name="nom" defaultValue={centrale?.nom} required /></div>
            <div className="ligne">
              <div className="champ"><label htmlFor="numeroCarteT">N° de carte professionnelle (carte T)</label><input id="numeroCarteT" name="numeroCarteT" defaultValue={centrale?.numeroCarteT} required /></div>
              <div className="champ"><label htmlFor="cciDelivrance">CCI de délivrance</label><input id="cciDelivrance" name="cciDelivrance" defaultValue={centrale?.cciDelivrance} required /></div>
            </div>
            <div className="ligne">
              <div className="champ"><label htmlFor="garantieFinanciere">Garantie financière</label><input id="garantieFinanciere" name="garantieFinanciere" defaultValue={centrale?.garantieFinanciere} placeholder="Organisme et montant" required /></div>
              <div className="champ"><label htmlFor="carteValideJusquau">Carte valable jusqu'au</label><input id="carteValideJusquau" name="carteValideJusquau" type="date" defaultValue={centrale?.carteValideJusquau?.slice(0, 10)} /></div>
            </div>
            {centrale?.carteValideJusquau && <p className="aide">Carte valable jusqu'au {dateCourte(centrale.carteValideJusquau)}.</p>}
            {admin && <button type="submit">{centrale ? "Enregistrer" : "Créer l'agence centrale"}</button>}
          </fieldset>
        </form>
      )}
    </>
  );
}
