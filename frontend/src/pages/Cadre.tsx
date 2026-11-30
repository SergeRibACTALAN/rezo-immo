import { useEffect, useState } from "react";
import { Navigate, NavLink, Outlet, useNavigate } from "react-router-dom";
import { api, session } from "../api";

export function Cadre() {
  const naviguer = useNavigate();
  const [moi, setMoi] = useState<{ prenom: string; nom: string } | null>(null);
  const connecte = Boolean(session.lire());
  useEffect(() => { if (connecte) api<{ prenom: string; nom: string }>("/auth/moi").then(setMoi).catch(() => undefined); }, [connecte]);
  if (!connecte) return <Navigate to="/connexion" replace />;
  if (session.role() === "APPORTEUR") return <Navigate to="/espace" replace />;
  return (
    <div className="cadre">
      <nav className="menu">
        <div className="marque" style={{ marginBottom: ".75rem" }}>Rezo-immo</div>
        <NavLink to="/dossiers">Dossiers vendeurs</NavLink>
        <NavLink to="/apporteurs">Apporteurs</NavLink>
        {session.role() === "ADMIN" && <NavLink to="/primes">Primes</NavLink>}
        <NavLink to="/agence">Agence</NavLink>
        <div className="bas">
          {moi && <div>{moi.prenom} {moi.nom}</div>}
          <a href="#" onClick={(e) => { e.preventDefault(); session.effacer(); naviguer("/connexion"); }}>Se déconnecter</a>
        </div>
      </nav>
      <main className="contenu"><Outlet /></main>
    </div>
  );
}
