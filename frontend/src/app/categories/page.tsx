
"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";

const API = "http://localhost:8000/api/inventory";

type Category = {
  id: number;
  name: string;
  description: string;
};

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [role, setRole] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);

  const isAdmin = role === "ADMIN";

  function getHeaders() {
    return {
      "Content-Type": "application/json",
      Authorization: `Bearer ${localStorage.getItem("access")}`,
    };
  }

  async function loadCategories() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API}/categories/`, {
        headers: getHeaders(),
      });

      if (!response.ok) {
        throw new Error("Impossible de charger les catégories.");
      }

      const data = await response.json();
      setCategories(Array.isArray(data) ? data : data.results || []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Une erreur est survenue."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    setRole(localStorage.getItem("role") || "");
    loadCategories();
  }, []);

  function resetForm() {
    setName("");
    setDescription("");
    setEditingId(null);
    setShowForm(false);
  }

  function openAddForm() {
    setSuccess("");
    setError("");
    setEditingId(null);
    setName("");
    setDescription("");
    setShowForm(true);
  }

  function openEditForm(category: Category) {
    setSuccess("");
    setError("");
    setEditingId(category.id);
    setName(category.name);
    setDescription(category.description || "");
    setShowForm(true);
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");

    const url = editingId
      ? `${API}/categories/${editingId}/`
      : `${API}/categories/`;

    try {
      const response = await fetch(url, {
        method: editingId ? "PUT" : "POST",
        headers: getHeaders(),
        body: JSON.stringify({ name, description }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(
          data.detail || "Impossible d'enregistrer la catégorie."
        );
      }

      setSuccess(
        editingId
          ? "Catégorie modifiée avec succès."
          : "Catégorie ajoutée avec succès."
      );

      resetForm();
      await loadCategories();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Une erreur est survenue."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: number) {
    if (!window.confirm("Voulez-vous vraiment supprimer cette catégorie ?")) {
      return;
    }

    setError("");
    setSuccess("");

    try {
      const response = await fetch(`${API}/categories/${id}/`, {
        method: "DELETE",
        headers: getHeaders(),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(
          data.detail ||
            "Suppression impossible. Cette catégorie est peut-être utilisée par des produits."
        );
      }

      setSuccess("Catégorie supprimée avec succès.");
      await loadCategories();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Une erreur est survenue."
      );
    }
  }

  return (
    <main className="min-h-screen bg-gray-50 p-6">
      <div className="mx-auto max-w-5xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">
              Gestion des catégories
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              Organisez les catégories de vos produits.
            </p>
          </div>

          {isAdmin && (
            <button
              onClick={openAddForm}
              className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
            >
              + Ajouter une catégorie
            </button>
          )}
        </div>

        {error && (
          <div className="mb-4 rounded-lg bg-red-100 p-3 text-red-700">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-4 rounded-lg bg-green-100 p-3 text-green-700">
            {success}
          </div>
        )}

        {showForm && isAdmin && (
          <form
            onSubmit={handleSubmit}
            className="mb-6 rounded-xl bg-white p-6 shadow"
          >
            <h2 className="mb-4 text-lg font-semibold text-gray-800">
              {editingId ? "Modifier la catégorie" : "Ajouter une catégorie"}
            </h2>

            <div className="mb-4">
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Nom de la catégorie
              </label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-lg border border-gray-300 p-2 text-gray-800"
                placeholder="Exemple : Informatique"
              />
            </div>

            <div className="mb-4">
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Description
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-lg border border-gray-300 p-2 text-gray-800"
                rows={3}
                placeholder="Description de la catégorie"
              />
            </div>

            <div className="flex gap-3">
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {saving
                  ? "Enregistrement..."
                  : editingId
                    ? "Enregistrer"
                    : "Ajouter"}
              </button>

              <button
                type="button"
                onClick={resetForm}
                className="rounded-lg bg-gray-200 px-4 py-2 text-gray-700 hover:bg-gray-300"
              >
                Annuler
              </button>
            </div>
          </form>
        )}

        <div className="overflow-hidden rounded-xl bg-white shadow">
          {loading ? (
            <p className="p-6 text-gray-600">Chargement...</p>
          ) : categories.length === 0 ? (
            <p className="p-6 text-gray-600">
              Aucune catégorie disponible.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-gray-100 text-gray-700">
                  <tr>
                    <th className="p-4">ID</th>
                    <th className="p-4">Nom</th>
                    <th className="p-4">Description</th>
                    {isAdmin && <th className="p-4">Actions</th>}
                  </tr>
                </thead>

                <tbody>
                  {categories.map((category) => (
                    <tr key={category.id} className="border-t">
                      <td className="p-4 text-gray-600">{category.id}</td>
                      <td className="p-4 font-medium text-gray-800">
                        {category.name}
                      </td>
                      <td className="p-4 text-gray-600">
                        {category.description || "—"}
                      </td>

                      {isAdmin && (
                        <td className="p-4">
                          <div className="flex flex-wrap gap-2">
                            <button
                              onClick={() => openEditForm(category)}
                              className="rounded bg-amber-500 px-3 py-1 text-white hover:bg-amber-600"
                            >
                              Modifier
                            </button>

                            <button
                              onClick={() => handleDelete(category.id)}
                              className="rounded bg-red-600 px-3 py-1 text-white hover:bg-red-700"
                            >
                              Supprimer
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
