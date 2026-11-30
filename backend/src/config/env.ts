import "dotenv/config";

function requis(nom: string): string {
  const v = process.env[nom];
  if (!v) throw new Error(`Variable d'environnement manquante : ${nom}`);
  return v;
}

export const env = {
  get jwtSecret() { return requis("JWT_SECRET"); },
  get selIp() { return requis("SEL_IP"); },
  /** Adresse publique des écrans, utilisée dans les liens des e-mails. */
  get appUrl() { return (process.env.APP_URL ?? "http://localhost:5173").replace(/\/$/, ""); },
  /** Serveur d'envoi, par exemple smtps://utilisateur:motdepasse@smtp.exemple.fr:465. Absent : e-mails journalisés, non envoyés. */
  get smtpUrl() { return process.env.SMTP_URL; },
  get expediteur() { return process.env.MAIL_FROM ?? "Rezo-immo <no-reply@rezo-immo.local>"; },
  port: Number(process.env.PORT ?? 3100),
};
