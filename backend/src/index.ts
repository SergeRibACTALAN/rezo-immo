import "dotenv/config";
import { creerApp } from "./app";

const port = Number(process.env.PORT ?? 3100);
creerApp().listen(port, "127.0.0.1", () => {
  console.log(`Rezo-immo API sur http://127.0.0.1:${port}`);
});
