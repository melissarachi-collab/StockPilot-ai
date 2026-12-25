"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type DashboardData = {
  total_products: number;
  total_categories: number;
  total_suppliers: number;
  total_stock: number;
  out_of_stock: number;
  low_stock: number;
  pending_orders: number;
};

const menu = [
  { icon: "📊", label: "Dashboard", path: "/" },
  { icon: "📦", label: "Produits", path: "/products" },
  { icon: "🗂️", label: "Catégories", path: "/categories" },
  { icon: "📋", label: "Gestion du stock", path: "/stock" },
  { icon: "🚚", label: "Fournisseurs", path: "/suppliers" },
  { icon: "🛒", label: "Commandes", path: "/purchase-orders" },
  { icon: "👥", label: "Utilisateurs", path: "/users" },
];

export default function Home() {
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [username, setUsername] = useState("Utilisateur");
  const [userRole, setUserRole] = useState("READER");

  useEffect(() => {
    async function fetchDashboard() {
      try {
        setUsername(localStorage.getItem("username") || "Utilisateur");
        setUserRole(localStorage.getItem("role") || "READER");
        const token = localStorage.getItem("access");

        if (!token) {
          setError("Vous devez vous connecter.");
          return;
        }

        const response = await fetch(
          "http://localhost:8000/api/inventory/dashboard/",
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (!response.ok) {
          if (response.status === 401) {
            setError("Votre session a expiré. Veuillez vous reconnecter.");
          } else {
            setError("Impossible de récupérer les statistiques.");
          }
          return;
        }

        const data: DashboardData = await response.json();
        setDashboard(data);
      } catch {
        setError("Impossible de contacter le serveur Django.");
      } finally {
        setLoading(false);
      }
    }

    fetchDashboard();
  }, []);

  const stats = [
    {
      title: "Total produits",
      value: dashboard?.total_products ?? 0,
      description: "Produits enregistrés",
      icon: "📦",
      color: "bg-blue-100 text-blue-700",
    },
    {
      title: "Catégories",
      value: dashboard?.total_categories ?? 0,
      description: "Catégories enregistrées",
      icon: "🗂️",
      color: "bg-purple-100 text-purple-700",
    },
    {
      title: "Stock faible",
      value: dashboard?.low_stock ?? 0,
      description: "Produits à surveiller",
      icon: "⚠️",
      color: "bg-orange-100 text-orange-700",
    },
    {
      title: "Ruptures de stock",
      value: dashboard?.out_of_stock ?? 0,
      description: "Produits indisponibles",
      icon: "🚨",
      color: "bg-red-100 text-red-700",
    },
  ];
  function handleLogout() {
    localStorage.removeItem("access");
    localStorage.removeItem("refresh");
    localStorage.removeItem("role");
    localStorage.removeItem("username");

    window.location.href = "/login";
  }
  const visibleMenu = menu.filter((item) => {
          if (item.label === "Utilisateurs") {
            return userRole === "ADMIN";
          }
          return true;
        });
  return (
    <div className="min-h-screen bg-slate-50 flex">
      <aside className="w-64 bg-slate-900 text-white min-h-screen p-5 hidden md:block">
        <div className="mb-10">
          <h1 className="text-2xl font-bold">
            Stock<span className="text-blue-400">Pilot</span>
          </h1>
          <p className="text-slate-400 text-xs mt-1">
            Gestion intelligente de stock
          </p>
        </div>

        <p className="text-slate-500 text-xs uppercase mb-4">
          Menu principal
        </p>
       
      <nav className="space-y-2">
        {visibleMenu.map((item, index) => (
          <Link
            key={item.label}
            href={item.path}
            className={`flex items-center gap-3 p-3 rounded-lg transition-colors ${
              index === 0
                ? "bg-blue-600 text-white"
                : "text-slate-300 hover:bg-slate-800"
            }`}
          >
            <span>{item.icon}</span>
            <span className="text-sm">{item.label}</span>
          </Link>
        ))}
      </nav>
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 p-3 rounded-lg text-red-400 hover:bg-slate-800 transition-colors mb-6"
        >
          <span>🚪</span>
          <span className="text-sm">Déconnexion</span>
        </button>
        <div className="mt-16 border-t border-slate-700 pt-5">
          <p className="text-slate-400 text-xs">Version 1.0</p>
          <p className="text-slate-500 text-xs mt-1">
            StockPilot © 2026
          </p>
        </div>
      </aside>

      <main className="flex-1 min-w-0">
        <header className="bg-white border-b border-slate-200 px-6 py-5 flex justify-between items-center">
          <div>
            <h2 className="text-xl font-bold text-slate-800">
              Tableau de bord
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Bienvenue dans votre espace StockPilot.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <p className="text-sm font-semibold text-slate-800">
                {username}
              </p>
              <p className="text-xs text-slate-500">
                {userRole === "ADMIN" ? "Administrateur" : "Lecteur"}
              </p>
            </div>

            <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
              {username.charAt(0).toUpperCase()}
            </div>
          </div>
        </header>

        <section className="p-6 md:p-8">
          <div className="mb-8">
            <h3 className="text-2xl font-bold text-slate-800">
              Vue générale
            </h3>
            <p className="text-slate-500 text-sm mt-2">
              Voici un aperçu de votre gestion de stock.
            </p>
          </div>

          {loading && (
            <p className="text-blue-600 mb-6">
              Chargement des statistiques...
            </p>
          )}

          {error && (
            <p className="text-red-600 bg-red-50 p-4 rounded-lg mb-6">
              {error}
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
            {stats.map((stat) => (
              <div
                key={stat.title}
                className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm"
              >
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-sm text-slate-500">
                      {stat.title}
                    </p>
                    <p className="text-3xl font-bold text-slate-800 mt-3">
                      {loading ? "..." : stat.value}
                    </p>
                  </div>

                  <div
                    className={`w-12 h-12 rounded-xl flex items-center justify-center text-xl ${stat.color}`}
                  >
                    {stat.icon}
                  </div>
                </div>

                <p className="text-xs text-slate-400 mt-4">
                  {stat.description}
                </p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mt-8">
            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
              <h3 className="font-bold text-slate-800">
                État du stock
              </h3>
              <p className="text-sm text-slate-500 mt-2">
                Quantité totale disponible dans votre inventaire.
              </p>
              <p className="text-4xl font-bold text-blue-600 mt-6">
                {loading ? "..." : dashboard?.total_stock ?? 0}
                <span className="text-sm text-slate-500 font-normal ml-2">
                  unités
                </span>
              </p>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
              <h3 className="font-bold text-slate-800">
                Commandes en attente
              </h3>
              <p className="text-sm text-slate-500 mt-2">
                Commandes actuellement en brouillon.
              </p>
              <p className="text-4xl font-bold text-slate-800 mt-6">
                {loading ? "..." : dashboard?.pending_orders ?? 0}
                <span className="text-sm text-slate-500 font-normal ml-2">
                  commande(s)
                </span>
              </p>
            </div>
          </div>

          <p className="text-xs text-slate-400 mt-8 text-center">
            StockPilot — Gestion intelligente de stock
          </p>
        </section>
      </main>
    </div>
  );
}
