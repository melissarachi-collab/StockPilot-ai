
"use client";

import { useEffect, useState, FormEvent } from "react";

const API = "http://localhost:8000/api/inventory";

type Product = {
  id: number;
  name: string;
  description: string;
  composition: string;
  category: number;
  category_name?: string;
};

type Category = {
  id: number;
  name: string;
};

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [role, setRole] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [composition, setComposition] = useState("");
  const [category, setCategory] = useState("");

  const [saving, setSaving] = useState(false);

  function getHeaders() {
    const token = localStorage.getItem("access");

    return {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    };
  }

  async function loadData() {
    try {
      setLoading(true);
      setError("");

      const headers = getHeaders();

      const [productsResponse, categoriesResponse] =
        await Promise.all([
          fetch(`${API}/products/`, { headers }),
          fetch(`${API}/categories/`, { headers }),
        ]);

      if (!productsResponse.ok || !categoriesResponse.ok) {
        throw new Error("Impossible de charger les données.");
      }

      const productsData = await productsResponse.json();
      const categoriesData = await categoriesResponse.json();

      setProducts(
        Array.isArray(productsData)
          ? productsData
          : productsData.results ?? []
      );

      setCategories(
        Array.isArray(categoriesData)
          ? categoriesData
          : categoriesData.results ?? []
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Une erreur est survenue."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const savedRole = localStorage.getItem("role");

    console.log("Rôle récupéré :", savedRole);

    setRole(savedRole || "");
    loadData();
  }, []);
  function resetForm() {
    setName("");
    setDescription("");
    setComposition("");
    setCategory("");
    setEditingId(null);
    setShowForm(false);
  }

  function openAddForm() {
    setSuccess("");
    setError("");
    resetForm();
    setShowForm(true);
  }

  function openEditForm(product: Product) {
    setSuccess("");
    setError("");
    setEditingId(product.id);
    setName(product.name);
    setDescription(product.description || "");
    setComposition(product.composition || "");
    setCategory(String(product.category));
    setShowForm(true);
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const productData = {
        name,
        description,
        composition,
        category: Number(category),
      };

      const url = editingId
        ? `${API}/products/${editingId}/`
        : `${API}/products/`;

      const response = await fetch(url, {
        method: editingId ? "PUT" : "POST",
        headers: getHeaders(),
        body: JSON.stringify(productData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          JSON.stringify(data) || "Impossible d'enregistrer le produit."
        );
      }

      setSuccess(
        editingId
          ? "Produit modifié avec succès."
          : "Produit ajouté avec succès."
      );

      resetForm();
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Une erreur est survenue."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(product: Product) {
    const confirmed = window.confirm(
      `Voulez-vous vraiment supprimer "${product.name}" ?`
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      const response = await fetch(
        `${API}/products/${product.id}/`,
        {
          method: "DELETE",
          headers: getHeaders(),
        }
      );

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(
          data.detail ||
            "Impossible de supprimer ce produit."
        );
      }

      setSuccess("Produit supprimé avec succès.");
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Une erreur est survenue."
      );
    }
  }

  const isAdmin = role === "ADMIN";

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200 px-6 py-5">
        <h1 className="text-2xl font-bold text-slate-800">
          Gestion des produits
        </h1>

        <p className="text-sm text-slate-500 mt-1">
          Consultez et gérez les produits de StockPilot.
        </p>
      </header>

      <main className="p-6 md:p-8">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">

          <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
            <div>
              <h2 className="text-lg font-bold text-slate-800">
                Liste des produits
              </h2>

              <p className="text-sm text-slate-500">
                {products.length} produit(s)
              </p>
            </div>

            {isAdmin && (
              <button
                onClick={openAddForm}
                className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg font-medium"
              >
                + Ajouter un produit
              </button>
            )}
          </div>

          {error && (
            <p className="bg-red-50 text-red-600 p-4 rounded-lg mb-4 break-words">
              {error}
            </p>
          )}

          {success && (
            <p className="bg-green-50 text-green-700 p-4 rounded-lg mb-4">
              {success}
            </p>
          )}

          {showForm && isAdmin && (
            <div className="border border-slate-200 rounded-xl p-6 mb-8 bg-slate-50">

              <h3 className="text-lg font-bold text-slate-800 mb-5">
                {editingId ? "Modifier le produit" : "Ajouter un produit"}
              </h3>

              <form onSubmit={handleSubmit} className="space-y-4">

                <div>
                  <label className="block text-sm font-medium mb-2">
                    Nom du produit
                  </label>

                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    className="w-full border border-slate-300 rounded-lg px-4 py-3"
                    placeholder="Exemple : Ordinateur portable"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">
                    Catégorie
                  </label>

                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    required
                    className="w-full border border-slate-300 rounded-lg px-4 py-3 bg-white"
                  >
                    <option value="">Choisir une catégorie</option>

                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">
                    Description
                  </label>

                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-4 py-3"
                    rows={3}
                    placeholder="Description du produit..."
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">
                    Composition
                  </label>

                  <textarea
                    value={composition}
                    onChange={(e) => setComposition(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-4 py-3"
                    rows={3}
                    placeholder="Composition du produit..."
                  />
                </div>

                <div className="flex flex-wrap gap-3 pt-2">
                  <button
                    type="submit"
                    disabled={saving}
                    className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white px-5 py-2.5 rounded-lg font-medium"
                  >
                    {saving
                      ? "Enregistrement..."
                      : editingId
                        ? "Enregistrer les modifications"
                        : "Ajouter"}
                  </button>

                  <button
                    type="button"
                    onClick={resetForm}
                    className="bg-slate-200 hover:bg-slate-300 text-slate-700 px-5 py-2.5 rounded-lg"
                  >
                    Annuler
                  </button>
                </div>
              </form>
            </div>
          )}

          {loading && (
            <p className="text-blue-600 py-5">
              Chargement des produits...
            </p>
          )}

          {!loading && products.length === 0 && !error && (
            <p className="text-slate-500 text-center py-8">
              Aucun produit enregistré.
            </p>
          )}

          {!loading && products.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-slate-200 text-sm text-slate-500">
                    <th className="py-3 px-3">Nom</th>
                    <th className="py-3 px-3">Catégorie</th>
                    <th className="py-3 px-3">Description</th>
                    <th className="py-3 px-3">Composition</th>
                    {isAdmin && (
                      <th className="py-3 px-3">Actions</th>
                    )}
                  </tr>
                </thead>

                <tbody>
                  {products.map((product) => (
                    <tr
                      key={product.id}
                      className="border-b border-slate-100 hover:bg-slate-50"
                    >
                      <td className="py-4 px-3 font-medium text-slate-800">
                        {product.name}
                      </td>

                      <td className="py-4 px-3 text-slate-600">
                        {product.category_name ?? product.category}
                      </td>

                      <td className="py-4 px-3 text-slate-600">
                        {product.description || "—"}
                      </td>

                      <td className="py-4 px-3 text-slate-600">
                        {product.composition || "—"}
                      </td>

                      {isAdmin && (
                        <td className="py-4 px-3">
                          <div className="flex gap-2">
                            <button
                              onClick={() => openEditForm(product)}
                              className="text-blue-600 hover:text-blue-800 font-medium"
                            >
                              Modifier
                            </button>

                            <button
                              onClick={() => handleDelete(product)}
                              className="text-red-600 hover:text-red-800 font-medium"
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
      </main>
    </div>
  );
}
