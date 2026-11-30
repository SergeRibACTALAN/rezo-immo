// Envoi des e-mails. Sans SMTP_URL, rien n'est envoyé : le message est conservé en mémoire (tests) et journalisé.
import nodemailer, { type Transporter } from "nodemailer";
import { env } from "../config/env";

export interface Courriel { a: string; sujet: string; texte: string }

/** Messages « envoyés » quand aucun serveur n'est configuré. Lue par les tests. */
export const boiteLocale: Courriel[] = [];

let transport: Transporter | null = null;

export async function envoyer(c: Courriel): Promise<void> {
  if (!env.smtpUrl) {
    boiteLocale.push(c);
    if (process.env.NODE_ENV !== "test") {
      console.log(`[courriel non envoyé, SMTP_URL absent] à ${c.a} : ${c.sujet}`);
      if (process.env.NODE_ENV !== "production") console.log(c.texte);
    }
    return;
  }
  transport ??= nodemailer.createTransport(env.smtpUrl);
  await transport.sendMail({ from: env.expediteur, to: c.a, subject: c.sujet, text: c.texte });
}

/** Un e-mail qui échoue ne doit jamais faire échouer l'action de l'utilisateur. */
export async function envoyerSansEchec(c: Courriel): Promise<void> {
  try {
    await envoyer(c);
  } catch (e) {
    console.error(`Échec d'envoi à ${c.a} (${c.sujet}) :`, (e as Error).message);
  }
}
