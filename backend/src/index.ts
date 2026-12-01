import "dotenv/config";
import { creerApp } from "./app";

const port = Number(process.env.PORT ?? 3100);
const hote = process.env.HOST ?? "127.0.0.1";
creerApp().listen(port, hote, () => {
  console.log(`Rezo-immo API sur http://${hote}:${port}`);
});
