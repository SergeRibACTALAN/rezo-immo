// Redirige les tests d'intégration vers la base de test et la remet à zéro.
import "dotenv/config";
import { execSync } from "node:child_process";

export function urlTest(): string {
  const url = process.env.DATABASE_URL_TEST ?? process.env.DATABASE_URL?.replace(/\/rezo_immo(\?|$)/, "/rezo_immo_test$1");
  if (!url || !url.includes("_test")) throw new Error("Base de test introuvable : les tests refusent de tourner sur une autre base.");
  return url;
}

export default function preparationGlobale() {
  execSync("npx prisma migrate deploy", { env: { ...process.env, DATABASE_URL: urlTest() }, stdio: "ignore" });
}
