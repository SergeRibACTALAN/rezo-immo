import { Fragment, useCallback, useEffect, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { api, aujourdhui, dateCourte, dateHeure, ErreurApi, euros, LIBELLES_APPORTEUR, LIBELLES_DELAI, LIBELLES_ETAPES, LIBELLES_ETAT_PRIME, LIBELLES_MANDAT, LIBELLES_PROFIL, SUIVANTES } from "../api";

type Detail = {
  id: string; etape: string; profil: string; vendeurNom: string | null; vendeurEmail: string | null; vendeurTelephone: string | null;
  adresseBien: string | null; codePostalBien: string; typeBien: string | null; surfaceM2: number | null; nombrePieces: number | null;
  delaiVente: string | null; message: string | null; vulnerabilitePossible: boolean; estimationIndependante: string | null;
  motifPerte: string | null; consentementLe: string; consentementVersion: string; consentementRetireLe: string | null; creeLe: string;
  apporteur: { type: string; codeLien: string; statut: string; utilisateur: { prenom: string; nom: string } };
  contactsConfiance: { id: string; lien: string; nom: string; telephone: string | null; email: string | null }[];
  mandat: {
    numeroMandat: string; type: string; signeLe: string; prixAffiche: number; honorairesTTC: number; compromisLe: string | null;
    acteAuthentiqueLe: string | null; prixVente: number | null; honorairesEncaissesTTC: number | null; agencePorteuse: { nom: string; numeroCarteT: string };
    primes: { id: string; cote: string; montant: number; etat: string; motifBlocage: string | null; motifAnnulation: string | null }[];
  } | null;
  evenements: { id: string; type: string; creeLe: string; detail: Record<string, unknown> | null; auteur: { prenom: string; nom: string } | null }[];
};

const LIBELLES_EVENEMENTS: Record<string, string> = {
  DOSSIER_CREE_PAR_VENDEUR: "Formulaire rempli par le vendeur", ETAPE_CHANGEE: "Changement d'étape",
  DOSSIER_MODIFIE: "Dossier modifié", CONTACT_CONFIANCE_AJOUTE: "Contact de confiance ajouté", CONSENTEMENT_RETIRE: "Consentement retiré par le vendeur",
};
const LIBELLES_LIEN: Record<string, string> = { PROCHE: "Proche", NOTAIRE: "Notaire", MANDATAIRE_JUDICIAIRE: "Mandataire judiciaire" };

export function Dossier() {
  const { id = "" } = useParams();
  const [d, setD] = useState<Detail | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [motif, setMotif] = useState("");
  const [estimation, setEstimation] = useState("");

  const charger = useCallback(() => api<Detail>(`/dossiers/${id}`).then((r) => { setD(r); setEstimation(r.estimationIndependante ?? ""); }), [id]);
  useEffect(() => { charger(); }, [charger]);

  async function agir(action: () => Promise<unknown>) {
    setErreur(null);
    try { await action(); await charger(); } catch (e) { setErreur((e as ErreurApi).message); }
  }

  if (!d) return <p>Chargement…</p>;

  /** Passage à une étape qui demande des informations (mandat, compromis, acte). */
  function avancerAvecDonnees(cible: string, e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const t = (n: string) => String(f.get(n) ?? "").trim();
    const n = (k: string) => Number(t(k));
    const corps =
      cible === "MANDAT" ? { cible, mandat: { numeroMandat: t("numeroMandat"), type: t("type"), signeLe: t("signeLe"), prixAffiche: n("prixAffiche"), honorairesTTC: n("honorairesTTC") } }
      : cible === "COMPROMIS" ? { cible, compromis: { compromisLe: t("compromisLe") } }
      : { cible, acte: { acteAuthentiqueLe: t("acteAuthentiqueLe"), prixVente: n("prixVente"), honorairesEncaissesTTC: n("honorairesEncaissesTTC") } };
    agir(() => api(`/dossiers/${id}/etape`, { methode: "POST", corps }));
  }
  const fige = d.etape === "RETIRE";
  const suivantes = SUIVANTES[d.etape] ?? [];

  function ajouterContact(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const form = e.currentTarget;
    const t = (n: string) => String(f.get(n) ?? "").trim() || undefined;
    agir(() => api(`/dossiers/${id}/contacts-confiance`, { methode: "POST", corps: { lien: t("lien"), nom: t("nom"), telephone: t("telephone"), email: t("email") } }).then(() => form.reset()));
  }

  return (
    <>
      <p><Link to="/dossiers">← Dossiers</Link></p>
      <h1>
        {d.vendeurNom ?? "Vendeur (données effacées)"}{" "}
        <span className={`pastille ${d.etape === "VENDU" ? "ok" : ""}`}>{LIBELLES_ETAPES[d.etape]}</span>{" "}
        {d.vulnerabilitePossible && <span className="pastille alerte">Vigilance : vendeur possiblement vulnérable</span>}
      </h1>
      {erreur && <div className="erreur" role="alert">{erreur}</div>}

      <div className="grille">
        <div>
          <section className="carte">
            <dl>
              <dt>Téléphone</dt><dd>{d.vendeurTelephone ?? ""}</dd>
              <dt>E-mail</dt><dd>{d.vendeurEmail ?? ""}</dd>
              <dt>Bien</dt><dd>{[d.typeBien, d.surfaceM2 ? `${d.surfaceM2} m²` : null, d.nombrePieces ? `${d.nombrePieces} pièces` : null, d.codePostalBien].filter(Boolean).join(" · ")}</dd>
              <dt>Délai</dt><dd>{d.delaiVente ? LIBELLES_DELAI[d.delaiVente] : ""}</dd>
              <dt>Situation</dt><dd>{LIBELLES_PROFIL[d.profil]}</dd>
              <dt>Message</dt><dd>{d.message ?? ""}</dd>
              <dt>Apporteur</dt><dd>{d.apporteur.utilisateur.prenom} {d.apporteur.utilisateur.nom} ({LIBELLES_APPORTEUR[d.apporteur.type]}, lien {d.apporteur.codeLien})</dd>
              <dt>Consentement</dt><dd>{dateHeure(d.consentementLe)} (texte {d.consentementVersion}){d.consentementRetireLe ? ` — retiré le ${dateHeure(d.consentementRetireLe)}` : ""}</dd>
              {d.motifPerte && <><dt>Motif de perte</dt><dd>{d.motifPerte}</dd></>}
            </dl>
          </section>

          {!fige && suivantes.length > 0 && (
            <>
              <h2>Faire avancer le dossier</h2>
              {suivantes.filter((s) => s !== "PERDU").map((s) =>
                s === "MANDAT" ? (
                  <form key={s} className="carte" onSubmit={(e) => avancerAvecDonnees(s, e)}>
                    <div className="ligne">
                      <div className="champ"><label htmlFor="numeroMandat">N° du mandat (registre)</label><input id="numeroMandat" name="numeroMandat" required /></div>
                      <div className="champ"><label htmlFor="typeMandat">Type</label><select id="typeMandat" name="type" defaultValue="EXCLUSIF">{Object.entries(LIBELLES_MANDAT).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
                    </div>
                    <div className="ligne">
                      <div className="champ"><label htmlFor="signeLe">Signé le</label><input id="signeLe" name="signeLe" type="date" defaultValue={aujourdhui()} max={aujourdhui()} required /></div>
                      <div className="champ"><label htmlFor="prixAffiche">Prix affiché (€)</label><input id="prixAffiche" name="prixAffiche" type="number" min={1} required /></div>
                    </div>
                    <div className="champ"><label htmlFor="honorairesTTC">Honoraires TTC (€)</label><input id="honorairesTTC" name="honorairesTTC" type="number" min={1} required /></div>
                    <button type="submit">Enregistrer le mandat</button>
                  </form>
                ) : s === "COMPROMIS" ? (
                  <form key={s} className="actions" onSubmit={(e) => avancerAvecDonnees(s, e)}>
                    <label htmlFor="compromisLe">Compromis signé le</label>
                    <input id="compromisLe" name="compromisLe" type="date" defaultValue={aujourdhui()} max={aujourdhui()} required style={{ width: "auto" }} />
                    <button type="submit">Passer à « Compromis »</button>
                  </form>
                ) : s === "VENDU" ? (
                  <form key={s} className="carte" onSubmit={(e) => avancerAvecDonnees(s, e)}>
                    <div className="ligne">
                      <div className="champ"><label htmlFor="acteAuthentiqueLe">Acte authentique signé le</label><input id="acteAuthentiqueLe" name="acteAuthentiqueLe" type="date" defaultValue={aujourdhui()} max={aujourdhui()} required /></div>
                      <div className="champ"><label htmlFor="prixVente">Prix de vente (€)</label><input id="prixVente" name="prixVente" type="number" min={1} defaultValue={d.mandat?.prixAffiche} required /></div>
                    </div>
                    <div className="champ"><label htmlFor="honorairesEncaissesTTC">Honoraires encaissés TTC (€)</label><input id="honorairesEncaissesTTC" name="honorairesEncaissesTTC" type="number" min={1} defaultValue={d.mandat?.honorairesTTC} required /></div>
                    <button type="submit">Enregistrer la vente</button>
                  </form>
                ) : (
                  <div key={s} className="actions" style={{ marginBottom: ".5rem" }}>
                    <button onClick={() => agir(() => api(`/dossiers/${id}/etape`, { methode: "POST", corps: { cible: s } }))}>Passer à « {LIBELLES_ETAPES[s]} »</button>
                  </div>
                ),
              )}
              <div className="actions" style={{ marginTop: ".75rem" }}>
                <input placeholder="Motif (obligatoire pour classer perdu)" value={motif} onChange={(e) => setMotif(e.target.value)} style={{ maxWidth: 360 }} />
                <button className="danger" onClick={() => agir(() => api(`/dossiers/${id}/etape`, { methode: "POST", corps: { cible: "PERDU", motifPerte: motif } }))}>Classer perdu</button>
              </div>
            </>
          )}

          {d.mandat && (
            <>
              <h2>Mandat et prime</h2>
              <section className="carte">
                <dl>
                  <dt>Mandat</dt><dd>N° {d.mandat.numeroMandat} · {LIBELLES_MANDAT[d.mandat.type]} · signé le {dateCourte(d.mandat.signeLe)}</dd>
                  <dt>Agence porteuse</dt><dd>{d.mandat.agencePorteuse.nom} (carte {d.mandat.agencePorteuse.numeroCarteT})</dd>
                  <dt>Prix affiché</dt><dd>{euros(d.mandat.prixAffiche)} · honoraires {euros(d.mandat.honorairesTTC)} TTC</dd>
                  {d.mandat.compromisLe && <><dt>Compromis</dt><dd>{dateCourte(d.mandat.compromisLe)}</dd></>}
                  {d.mandat.acteAuthentiqueLe && <><dt>Acte</dt><dd>{dateCourte(d.mandat.acteAuthentiqueLe)} · {euros(d.mandat.prixVente ?? 0)} · honoraires encaissés {euros(d.mandat.honorairesEncaissesTTC ?? 0)}</dd></>}
                  {d.mandat.primes.map((p) => (
                    <Fragment key={p.id}><dt>Prime {p.cote === "VENDEUR" ? "apporteur" : "acquéreur"}</dt>
                    <dd>{euros(p.montant)} · <span className={`pastille ${p.etat === "PAYEE" ? "ok" : p.etat === "BLOQUEE" ? "alerte" : ""}`}>{LIBELLES_ETAT_PRIME[p.etat]}</span>{p.motifBlocage ? ` — ${p.motifBlocage}` : ""}{p.motifAnnulation ? ` — ${p.motifAnnulation}` : ""}</dd></Fragment>
                  ))}
                </dl>
              </section>
            </>
          )}

          {["NOUVEAU", "QUALIFIE", "RENDEZ_VOUS"].includes(d.etape) && (
            <>
              <h2>Vigilance</h2>
              <section className="carte">
                <label className="choix" style={{ marginBottom: ".75rem" }}>
                  <span><input type="checkbox" checked={d.vulnerabilitePossible}
                    onChange={(e) => agir(() => api(`/dossiers/${id}`, { methode: "PATCH", corps: { vulnerabilitePossible: e.target.checked } }))} />{" "}
                    Vendeur possiblement vulnérable</span>
                </label>
                <p className="aide">Si la case est cochée, le mandat exige un contact de confiance et une estimation indépendante.</p>
                <div className="champ">
                  <label htmlFor="estimation">Estimation indépendante</label>
                  <div className="actions">
                    <input id="estimation" value={estimation} onChange={(e) => setEstimation(e.target.value)} placeholder="Ex. : estimation du notaire, 480 000 €" style={{ flex: 1 }} />
                    <button className="secondaire" onClick={() => agir(() => api(`/dossiers/${id}`, { methode: "PATCH", corps: { estimationIndependante: estimation || null } }))}>Enregistrer</button>
                  </div>
                </div>
              </section>
            </>
          )}

          <h2>Contacts de confiance</h2>
          <section className="carte">
            {d.contactsConfiance.length === 0 ? <p className="aide">Aucun.</p> : (
              <ul>{d.contactsConfiance.map((c) => <li key={c.id}>{LIBELLES_LIEN[c.lien]} : {c.nom} {c.telephone ?? ""} {c.email ?? ""}</li>)}</ul>
            )}
            {!fige && (
              <form onSubmit={ajouterContact} className="actions">
                <select name="lien" defaultValue="PROCHE" style={{ width: "auto" }}><option value="PROCHE">Proche</option><option value="NOTAIRE">Notaire</option><option value="MANDATAIRE_JUDICIAIRE">Mandataire judiciaire</option></select>
                <input name="nom" placeholder="Nom" required style={{ width: 160 }} />
                <input name="telephone" placeholder="Téléphone" style={{ width: 140 }} />
                <input name="email" placeholder="E-mail" type="email" style={{ width: 180 }} />
                <button className="secondaire" type="submit">Ajouter</button>
              </form>
            )}
          </section>
        </div>

        <aside>
          <h2 style={{ marginTop: 0 }}>Historique</h2>
          <section className="carte">
            <ul className="journal">
              {d.evenements.map((ev) => (
                <li key={ev.id}>
                  {LIBELLES_EVENEMENTS[ev.type] ?? ev.type}
                  {ev.type === "ETAPE_CHANGEE" && ev.detail ? ` : ${LIBELLES_ETAPES[String(ev.detail.de)]} → ${LIBELLES_ETAPES[String(ev.detail.vers)]}` : ""}
                  <br /><span>{dateHeure(ev.creeLe)}{ev.auteur ? ` · ${ev.auteur.prenom} ${ev.auteur.nom}` : ""}</span>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
    </>
  );
}
