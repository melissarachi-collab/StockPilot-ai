
"use client";

import { useEffect, useState } from "react";

type User = {
  id: number;
  username: string;
  email: string;
  role: "ADMIN" | "READER";
  is_active: boolean;
};

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [currentUsername, setCurrentUsername] = useState("");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"ADMIN" | "READER">("READER");

  async function loadUsers() {
    try {
      setLoading(true);
      const token = localStorage.getItem("access");

      const response = await fetch(
        "http://localhost:8000/api/users/list/",
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error("Impossible de charger les utilisateurs.");
      }

      const data = await response.json();
      setUsers(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Une erreur est survenue."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const savedRole = localStorage.getItem("role");
    const savedUsername = localStorage.getItem("username");

    if (savedRole !== "ADMIN") {
      window.location.replace("/");
      return;
    }

    setCurrentUsername(savedUsername || "");
    setIsAuthorized(true);
    loadUsers();
  }, []);

  async function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSuccess("");

    try {
      const token = localStorage.getItem("access");

      const response = await fetch(
        "http://localhost:8000/api/users/",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            username,
            email,
            password,
            role,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || JSON.stringify(data));
      }

      setSuccess("Utilisateur créé avec succès !");
      setUsername("");
      setEmail("");
      setPassword("");
      setRole("READER");

      await loadUsers();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Erreur lors de la création."
      );
    }
  }

  async function updateUser(
    userId: number,
    data: { role?: "ADMIN" | "READER"; is_active?: boolean }
  ) {
    setError("");
    setSuccess("");

    try {
      const token = localStorage.getItem("access");

      const response = await fetch(
        `http://localhost:8000/api/users/${userId}/`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(data),
        }
      );

      if (!response.ok) {
        throw new Error("Impossible de modifier cet utilisateur.");
      }

      await loadUsers();
      setSuccess("Utilisateur modifié avec succès.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Une erreur est survenue."
      );
    }
  }

  // Supprimer un utilisateur
  async function deleteUser(userId: number, username: string) {
    const confirmed = window.confirm(
      `Voulez-vous vraiment supprimer l'utilisateur "${username}" ?`
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      const token = localStorage.getItem("access");

      const response = await fetch(
        `http://localhost:8000/api/users/${userId}/`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Impossible de supprimer cet utilisateur."
        );
      }

      setSuccess("Utilisateur supprimé avec succès.");
      await loadUsers();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Erreur lors de la suppression."
      );
    }
  }

  if (!isAuthorized) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <p className="text-slate-500">
          Vérification des autorisations...
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 p-6 md:p-8">
      <div className="max-w-6xl mx-auto">

        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-800">
            Gestion des utilisateurs
          </h1>
          <p className="text-slate-500 mt-2">
            Créer et gérer les comptes des utilisateurs de StockPilot.
          </p>
        </div>

        {error && (
          <div className="bg-red-50 text-red-700 p-4 rounded-lg mb-5">
            {error}
          </div>
        )}

        {success && (
          <div className="bg-green-50 text-green-700 p-4 rounded-lg mb-5">
            {success}
          </div>
        )}

        {/* Formulaire de création */}

        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm mb-8">
          <h2 className="text-xl font-bold text-slate-800 mb-5">
            Ajouter un utilisateur
          </h2>

          <form
            onSubmit={handleCreate}
            className="grid grid-cols-1 md:grid-cols-2 gap-5"
          >
            <div>
              <label className="block text-sm font-medium mb-2">
                Nom d'utilisateur
              </label>
              <input
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full border rounded-lg p-3"
                placeholder="Nom d'utilisateur"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Adresse e-mail
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full border rounded-lg p-3"
                placeholder="exemple@email.com"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Mot de passe
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full border rounded-lg p-3"
                placeholder="Mot de passe"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Rôle
              </label>
              <select
                value={role}
                onChange={(e) =>
                  setRole(e.target.value as "ADMIN" | "READER")
                }
                className="w-full border rounded-lg p-3 bg-white"
              >
                <option value="READER">Reader</option>
                <option value="ADMIN">Admin</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <button
                type="submit"
                className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-medium"
              >
                Créer l'utilisateur
              </button>
            </div>
          </form>
        </div>

        {/* Liste des utilisateurs */}

        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-6 border-b">
            <h2 className="text-xl font-bold text-slate-800">
              Liste des utilisateurs
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              {users.length} utilisateur(s) enregistré(s)
            </p>
          </div>

          {loading ? (
            <p className="p-6 text-slate-500">Chargement...</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-slate-50 text-slate-500 text-sm">
                  <tr>
                    <th className="p-4">ID</th>
                    <th className="p-4">Utilisateur</th>
                    <th className="p-4">E-mail</th>
                    <th className="p-4">Rôle</th>
                    <th className="p-4">État</th>
                    <th className="p-4">Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {users.map((user) => {
                    const isCurrentUser =
                      user.username === currentUsername;

                    return (
                      <tr key={user.id} className="border-t">
                        <td className="p-4">{user.id}</td>

                        <td className="p-4 font-medium">
                          {user.username}
                          {isCurrentUser && (
                            <span className="text-xs text-blue-600 ml-2">
                              (Vous)
                            </span>
                          )}
                        </td>

                        <td className="p-4">
                          {user.email || "—"}
                        </td>

                        <td className="p-4">
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-medium ${
                              user.role === "ADMIN"
                                ? "bg-purple-100 text-purple-700"
                                : "bg-blue-100 text-blue-700"
                            }`}
                          >
                            {user.role}
                          </span>
                        </td>

                        <td className="p-4">
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-semibold ${
                              user.is_active
                                ? "bg-green-100 text-green-700"
                                : "bg-red-100 text-red-700"
                            }`}
                          >
                            {user.is_active ? "Actif" : "Désactivé"}
                          </span>
                        </td>

                        <td className="p-4">
                          <div className="flex flex-col gap-2">
                            <select
                              value={user.role}
                              disabled={isCurrentUser}
                              onChange={(e) =>
                                updateUser(user.id, {
                                  role: e.target.value as "ADMIN" | "READER",
                                })
                              }
                              className="border rounded-lg p-2 text-sm bg-white disabled:bg-slate-100 disabled:text-slate-400"
                            >
                              <option value="ADMIN">Admin</option>
                              <option value="READER">Reader</option>
                            </select>

                            <button
                              type="button"
                              disabled={isCurrentUser}
                              onClick={() =>
                                updateUser(user.id, {
                                  is_active: !user.is_active,
                                })
                              }
                              className={`px-3 py-2 rounded-lg text-sm font-medium text-white disabled:opacity-40 disabled:cursor-not-allowed ${
                                user.is_active
                                  ? "bg-red-600 hover:bg-red-700"
                                  : "bg-green-600 hover:bg-green-700"
                              }`}
                            >
                              {user.is_active ? "Désactiver" : "Activer"}
                            </button>

                            <button
                              type="button"
                              disabled={isCurrentUser}
                              onClick={() =>
                                deleteUser(user.id, user.username)
                              }
                              className="px-3 py-2 rounded-lg text-sm font-medium text-white bg-red-800 hover:bg-red-900 disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                              Supprimer
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}

                  {users.length === 0 && (
                    <tr>
                      <td
                        colSpan={6}
                        className="p-6 text-center text-slate-500"
                      >
                        Aucun utilisateur trouvé.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
