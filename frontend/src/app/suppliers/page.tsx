
"use client";

import { useEffect, useState } from "react";

const API = "http://localhost:8000/api/inventory";

interface Supplier {
  id: number;
  name: string;
  email: string;
  phone: string;
  address: string;
}

export default function SuppliersPage() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
  });

  const getHeaders = () => ({
    "Content-Type": "application/json",
    Authorization: `Bearer ${localStorage.getItem("access")}`,
  });

  const loadSuppliers = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API}/suppliers/`, {
        headers: getHeaders(),
      });

      if (!response.ok) {
        throw new Error("Impossible de charger les fournisseurs.");
      }

      const data = await response.json();
      setSuppliers(Array.isArray(data) ? data : data.results || []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Une erreur est survenue."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setIsAdmin(localStorage.getItem("role") === "ADMIN");
    loadSuppliers();
  }, []);

  const resetForm = () => {
    setForm({ name: "", email: "", phone: "", address: "" });
    setEditingId(null);
    setShowForm(false);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    try {
      const url = editingId
        ? `${API}/suppliers/${editingId}/`
        : `${API}/suppliers/`;

      const response = await fetch(url, {
        method: editingId ? "PUT" : "POST",
        headers: getHeaders(),
        body: JSON.stringify(form),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(
          data.detail || "Impossible d'enregistrer le fournisseur."
        );
      }

      resetForm();
      await loadSuppliers();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Une erreur est survenue.");
    }
  };

  const handleEdit = (supplier: Supplier) => {
    setForm({
      name: supplier.name,
      email: supplier.email,
      phone: supplier.phone,
      address: supplier.address,
    });
    setEditingId(supplier.id);
    setShowForm(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Voulez-vous vraiment supprimer ce fournisseur ?")) return;

    try {
      const response = await fetch(`${API}/suppliers/${id}/`, {
        method: "DELETE",
        headers: getHeaders(),
      });

      if (!response.ok) {
        throw new Error("Impossible de supprimer ce fournisseur.");
      }

      await loadSuppliers();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Une erreur est survenue.");
    }
  };

  return (
    <main className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Gestion des fournisseurs</h1>
          <p className="text-gray-500 mt-2">
            Consultez et gérez vos fournisseurs.
          </p>
        </div>

        {isAdmin && (
          <button
            onClick={() => {
              resetForm();
              setShowForm(true);
            }}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
          >
            + Ajouter un fournisseur
          </button>
        )}
      </div>

      {showForm && isAdmin && (
        <section className="bg-white border rounded-xl p-6 space-y-4">
          <h2 className="text-xl font-semibold">
            {editingId ? "Modifier le fournisseur" : "Nouveau fournisseur"}
          </h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            <input
              required
              placeholder="Nom du fournisseur"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full border rounded-lg p-3"
            />

            <input
              type="email"
              placeholder="Adresse e-mail"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full border rounded-lg p-3"
            />

            <input
              placeholder="Téléphone"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full border rounded-lg p-3"
            />

            <textarea
              placeholder="Adresse"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full border rounded-lg p-3"
              rows={3}
            />

            <div className="flex gap-3">
              <button
                type="submit"
                className="bg-blue-600 text-white px-5 py-2 rounded-lg"
              >
                {editingId ? "Enregistrer les modifications" : "Ajouter"}
              </button>

              <button
                type="button"
                onClick={resetForm}
                className="bg-gray-200 px-5 py-2 rounded-lg"
              >
                Annuler
              </button>
            </div>
          </form>
        </section>
      )}

      {error && (
        <p className="bg-red-100 text-red-700 p-3 rounded-lg">{error}</p>
      )}

      {loading ? (
        <p>Chargement des fournisseurs...</p>
      ) : suppliers.length === 0 ? (
        <p className="bg-white border rounded-lg p-6 text-gray-500">
          Aucun fournisseur enregistré.
        </p>
      ) : (
        <div className="overflow-x-auto bg-white border rounded-xl">
          <table className="w-full text-left">
            <thead className="bg-gray-100">
              <tr>
                <th className="p-4">Nom</th>
                <th className="p-4">E-mail</th>
                <th className="p-4">Téléphone</th>
                <th className="p-4">Adresse</th>
                {isAdmin && <th className="p-4">Actions</th>}
              </tr>
            </thead>

            <tbody>
              {suppliers.map((supplier) => (
                <tr key={supplier.id} className="border-t">
                  <td className="p-4 font-medium">{supplier.name}</td>
                  <td className="p-4">{supplier.email || "-"}</td>
                  <td className="p-4">{supplier.phone || "-"}</td>
                  <td className="p-4">{supplier.address || "-"}</td>

                  {isAdmin && (
                    <td className="p-4">
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleEdit(supplier)}
                          className="bg-yellow-500 text-white px-3 py-1 rounded"
                        >
                          Modifier
                        </button>

                        <button
                          onClick={() => handleDelete(supplier.id)}
                          className="bg-red-600 text-white px-3 py-1 rounded"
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

      <p className="text-gray-500 text-sm">
        Nombre de fournisseurs : {suppliers.length}
      </p>
    </main>
  );
}
