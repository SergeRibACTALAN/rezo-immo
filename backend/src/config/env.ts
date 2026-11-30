import "dotenv/config";

function requis(nom: string): string {
  const v = process.env[nom];
  if (!v) throw new Error(`Variable d'environnement manquante : ${nom}`);
  return v;
}

export const env = {
  get jwtSecret() { return requis("JWT_SECRET"); },
  get selIp() { return requis("SEL_IP"); },
  port: Number(process.env.PORT ?? 3100),
};
