import { urlTest } from "./preparation";
process.env.DATABASE_URL = urlTest();
process.env.LIMITEUR_DESACTIVE = "1";
