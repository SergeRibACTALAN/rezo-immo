import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import "./style.css";
import { Cadre } from "./pages/Cadre";
import { Connexion } from "./pages/Connexion";
import { Dossier } from "./pages/Dossier";
import { Dossiers } from "./pages/Dossiers";
import { Apporteurs } from "./pages/Apporteurs";
import { Formulaire } from "./pages/Formulaire";
import { Merci } from "./pages/Merci";
import { Retrait } from "./pages/Retrait";

createRoot(document.getElementById("racine")!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/r/:code" element={<Formulaire />} />
        <Route path="/merci" element={<Merci />} />
        <Route path="/retrait/:jeton" element={<Retrait />} />
        <Route path="/connexion" element={<Connexion />} />
        <Route element={<Cadre />}>
          <Route path="/dossiers" element={<Dossiers />} />
          <Route path="/dossiers/:id" element={<Dossier />} />
          <Route path="/apporteurs" element={<Apporteurs />} />
        </Route>
        <Route path="*" element={<Navigate to="/dossiers" replace />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
);
