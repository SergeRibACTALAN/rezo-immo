// Textes des e-mails (texte brut, sans donnée inutile).
import { env } from "../config/env";

const SIGNATURE = "\n\n—\nRezo-immo";

export const modeles = {
  confirmationVendeur: (p: { prenomApporteur: string; jetonRetrait: string }) => ({
    sujet: "Votre demande a bien été reçue",
    texte:
      `Bonjour,\n\nMerci pour votre confiance. Un conseiller va vous contacter au sujet de votre projet de vente, que ${p.prenomApporteur} nous a transmis.\n\n` +
      `Si vous changez d'avis avant la signature d'un mandat, ce lien retire votre accord et efface vos coordonnées :\n${env.appUrl}/retrait/${p.jetonRetrait}\n\n` +
      `Après la signature d'un mandat, adressez-vous directement à l'agence.` + SIGNATURE,
  }),

  nouveauDossierAgence: (p: { idDossier: string; codePostal: string; apporteur: string; profil: string }) => ({
    sujet: `Nouveau dossier vendeur (${p.codePostal})`,
    texte:
      `Un nouveau dossier vendeur est arrivé.\n\nCode postal : ${p.codePostal}\nSituation : ${p.profil}\nRecommandé par : ${p.apporteur}\n\n` +
      `Ouvrir le dossier : ${env.appUrl}/dossiers/${p.idDossier}` + SIGNATURE,
  }),

  invitationApporteur: (p: { prenom: string; jeton: string }) => ({
    sujet: "Activez votre espace apporteur",
    texte:
      `Bonjour ${p.prenom},\n\nVotre espace apporteur est prêt. Choisissez votre mot de passe et prenez connaissance de la charte :\n` +
      `${env.appUrl}/activer/${p.jeton}\n\nCe lien est valable 7 jours.` + SIGNATURE,
  }),

  reinitialisation: (p: { prenom: string; jeton: string }) => ({
    sujet: "Changer votre mot de passe",
    texte:
      `Bonjour ${p.prenom},\n\nPour choisir un nouveau mot de passe, suivez ce lien (valable 1 heure) :\n${env.appUrl}/reinitialiser/${p.jeton}\n\n` +
      `Si vous n'avez rien demandé, ignorez ce message : votre mot de passe actuel reste valable.` + SIGNATURE,
  }),

  inscriptionAValider: (p: { nom: string; type: string; employeurDeclare: string | null }) => ({
    sujet: `Nouvel apporteur à valider : ${p.nom}`,
    texte:
      `${p.nom} s'est inscrit comme ${p.type.toLowerCase()}.` + (p.employeurDeclare ? `\nEmployeur déclaré : ${p.employeurDeclare}` : "") +
      `\n\nSon lien restera inactif tant que vous ne l'aurez pas validé : ${env.appUrl}/apporteurs` + SIGNATURE,
  }),

  primePayee: (p: { prenom: string; montant: number; codePostal: string }) => ({
    sujet: "Votre prime a été versée",
    texte:
      `Bonjour ${p.prenom},\n\nVotre prime de ${p.montant.toLocaleString("fr-FR")} € pour la vente du logement (${p.codePostal}) a été versée. Merci pour votre recommandation !\n\n` +
      `Pensez à la déclarer dans vos revenus.\n\nVos primes : ${env.appUrl}/espace` + SIGNATURE,
  }),

  avancementApporteur: (p: { prenom: string; codePostal: string; etape: "MANDAT_SIGNE" | "VENDU" }) => ({
    sujet: p.etape === "VENDU" ? "Bonne nouvelle : une vente a été signée" : "Bonne nouvelle : un mandat a été signé",
    texte:
      `Bonjour ${p.prenom},\n\n` +
      (p.etape === "VENDU"
        ? `La vente du logement (${p.codePostal}) que vous nous avez recommandé a été signée chez le notaire. Votre prime va être calculée.`
        : `Le propriétaire (${p.codePostal}) que vous nous avez recommandé nous a confié la vente de son logement. Merci !`) +
      `\n\nSuivre vos recommandations : ${env.appUrl}/espace` + SIGNATURE,
  }),
};
