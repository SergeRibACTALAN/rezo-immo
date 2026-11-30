// Usage : MOT_DE_PASSE=… npm run creer-admin -- email prenom nom
// Le mot de passe est lu dans la variable MOT_DE_PASSE pour ne pas apparaître dans l'historique.
import bcrypt from "bcryptjs";
import { prisma } from "../config/db";

async function main() {
  const [email, prenom, nom] = process.argv.slice(2);
  const motDePasse = process.env.MOT_DE_PASSE;
  if (!email || !prenom || !nom || !motDePasse || motDePasse.length < 12) {
    console.error("Usage : MOT_DE_PASSE=… (12 caractères min.) npm run creer-admin -- email prenom nom");
    process.exit(1);
  }
  const hash = await bcrypt.hash(motDePasse, 12);
  await prisma.utilisateur.upsert({
    where: { email: email.toLowerCase() },
    update: { motDePasse: hash, role: "ADMIN", actif: true },
    create: { email: email.toLowerCase(), prenom, nom, role: "ADMIN", motDePasse: hash },
  });
  console.log(`Administrateur prêt : ${email}`);
  await prisma.$disconnect();
}
main();
