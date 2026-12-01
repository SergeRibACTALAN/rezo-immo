import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import "./style.css";
import { Cadre } from "./pages/Cadre";
import { Connexion } from "./pages/Connexion";
import { Dossier } from "./pages/Dossier";
import { Dossiers } from "./pages/Dossiers";
import { Apporteurs } from "./pages/Apporteurs";
import { Agence } from "./pages/Agence";
import { Primes } from "./pages/Primes";
import { Formulaire } from "./pages/Formulaire";
import { Merci } from "./pages/Merci";
import { Retrait } from "./pages/Retrait";
import { Activer } from "./pages/Activer";
import { Espace } from "./pages/Espace";
import { Inscription } from "./pages/Inscription";
import { MotDePasseOublie, Reinitialiser } from "./pages/MotDePasse";
import { accueil, BASE, session } from "./api";

createRoot(document.getElementById("racine")!).render(
  <StrictMode>
    <BrowserRouter basename={BASE.replace(/\/$/, "") || "/"}>
      <Routes>
        <Route path="/r/:code" element={<Formulaire />} />
        <Route path="/merci" element={<Merci />} />
        <Route path="/retrait/:jeton" element={<Retrait />} />
        <Route path="/connexion" element={<Connexion />} />
        <Route path="/devenir-apporteur" element={<Inscription />} />
        <Route path="/activer/:jeton" element={<Activer />} />
        <Route path="/mot-de-passe-oublie" element={<MotDePasseOublie />} />
        <Route path="/reinitialiser/:jeton" element={<Reinitialiser />} />
        <Route path="/espace" element={<Espace />} />
        <Route element={<Cadre />}>
          <Route path="/dossiers" element={<Dossiers />} />
          <Route path="/dossiers/:id" element={<Dossier />} />
          <Route path="/apporteurs" element={<Apporteurs />} />
          <Route path="/primes" element={<Primes />} />
          <Route path="/agence" element={<Agence />} />
        </Route>
        <Route path="*" element={<Navigate to={session.lire() ? accueil(session.role()) : "/connexion"} replace />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
);
