
"use client";

import { useEffect, useState } from "react";

const API = "http://localhost:8000/api/inventory";

interface Supplier {
  id: number;
  name: string;
}

interface Product {
  id: number;
  name: string;
}

interface SupplierProduct {
  id: number;
  supplier: number;
  supplier_name: string;
  product: number;
  product_name: string;
  purchase_price: string;
}

export default function SupplierProductsPage() {
  const [items, setItems] = useState<SupplierProduct[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  const [form, setForm] = useState({
    supplier: "",
    product: "",
    purchase_price: "",
  });

  const getHeaders = () => ({
    "Content-Type": "application/json",
    Authorization: `Bearer ${localStorage.getItem("access")}`,
  });

  const loadData = async () => {
    try {
      setLoading(true);
      setError("");

      const [itemsResponse, suppliersResponse, productsResponse] =
        await Promise.all([
          fetch(`${API}/supplier-products/`, { headers: getHeaders() }),
          fetch(`${API}/suppliers/`, { headers: getHeaders() }),
          fetch(`${API}/products/`, { headers: getHeaders() }),
        ]);

      if (!itemsResponse.ok || !suppliersResponse.ok || !productsResponse.ok) {
        throw new Error("Impossible de charger les données.");
      }

      const itemsData = await itemsResponse.json();
      const suppliersData = await suppliersResponse.json();
      const productsData = await productsResponse.json();

      setItems(Array.isArray(itemsData) ? itemsData : itemsData.results || []);
      setSuppliers(
        Array.isArray(suppliersData) ? suppliersData : suppliersData.results || []
      );
      setProducts(
        Array.isArray(productsData) ? productsData : productsData.results || []
      );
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
    loadData();
  }, []);

  const resetForm = () => {
    setForm({ supplier: "", product: "", purchase_price: "" });
    setEditingId(null);
    setShowForm(false);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    try {
      const url = editingId
        ? `${API}/supplier-products/${editingId}/`
        : `${API}/supplier-products/`;

      const response = await fetch(url, {
        method: editingId ? "PUT" : "POST",
        headers: getHeaders(),
        body: JSON.stringify({
          supplier: Number(form.supplier),
          product: Number(form.product),
          purchase_price: form.purchase_price,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(
          data.detail ||
            data.non_field_errors?.[0] ||
            "Impossible d'enregistrer cette association."
        );
      }

      resetForm();
      await loadData();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Une erreur est survenue.");
    }
  };

  const handleEdit = (item: SupplierProduct) => {
    setForm({
      supplier: String(item.supplier),
      product: String(item.product),
      purchase_price: String(item.purchase_price),
    });
    setEditingId(item.id);
    setShowForm(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Voulez-vous vraiment supprimer cette association ?")) return;

    try {
      const response = await fetch(`${API}/supplier-products/${id}/`, {
        method: "DELETE",
        headers: getHeaders(),
      });

      if (!response.ok) {
        throw new Error("Impossible de supprimer cette association.");
      }

      await loadData();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Une erreur est survenue.");
    }
  };

  return (
    <main className="p-6 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Produits fournisseurs</h1>
          <p className="text-gray-500 mt-2">
            Gérez les produits proposés par chaque fournisseur et leurs prix.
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
            + Ajouter
          </button>
        )}
      </div>

      {showForm && isAdmin && (
        <section className="bg-white border rounded-xl p-6 space-y-4">
          <h2 className="text-xl font-semibold">
            {editingId ? "Modifier l'association" : "Nouvelle association"}
          </h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block mb-2 font-medium">Fournisseur</label>
              <select
                required
                value={form.supplier}
                onChange={(e) =>
                  setForm({ ...form, supplier: e.target.value })
                }
                className="w-full border rounded-lg p-3"
              >
                <option value="">Choisir un fournisseur</option>
                {suppliers.map((supplier) => (
                  <option key={supplier.id} value={supplier.id}>
                    {supplier.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block mb-2 font-medium">Produit</label>
              <select
                required
                value={form.product}
                onChange={(e) =>
                  setForm({ ...form, product: e.target.value })
                }
                className="w-full border rounded-lg p-3"
              >
                <option value="">Choisir un produit</option>
                {products.map((product) => (
                  <option key={product.id} value={product.id}>
                    {product.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block mb-2 font-medium">Prix d'achat</label>
              <input
                type="number"
                min="0.01"
                step="0.01"
                required
                value={form.purchase_price}
                onChange={(e) =>
                  setForm({ ...form, purchase_price: e.target.value })
                }
                placeholder="Exemple : 1500.00"
                className="w-full border rounded-lg p-3"
              />
            </div>

            <div className="flex gap-3">
              <button
                type="submit"
                className="bg-blue-600 text-white px-5 py-2 rounded-lg"
              >
                {editingId ? "Enregistrer" : "Ajouter"}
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
        <p>Chargement...</p>
      ) : items.length === 0 ? (
        <p className="bg-white border rounded-lg p-6 text-gray-500">
          Aucune association fournisseur-produit enregistrée.
        </p>
      ) : (
        <div className="overflow-x-auto bg-white border rounded-xl">
          <table className="w-full text-left">
            <thead className="bg-gray-100">
              <tr>
                <th className="p-4">Fournisseur</th>
                <th className="p-4">Produit</th>
                <th className="p-4">Prix d'achat</th>
                {isAdmin && <th className="p-4">Actions</th>}
              </tr>
            </thead>

            <tbody>
              {items.map((item) => (
                <tr key={item.id} className="border-t">
                  <td className="p-4 font-medium">{item.supplier_name}</td>
                  <td className="p-4">{item.product_name}</td>
                  <td className="p-4">{item.purchase_price}</td>

                  {isAdmin && (
                    <td className="p-4">
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleEdit(item)}
                          className="bg-yellow-500 text-white px-3 py-1 rounded"
                        >
                          Modifier
                        </button>

                        <button
                          onClick={() => handleDelete(item.id)}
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
        Nombre d'associations : {items.length}
      </p>
    </main>
  );
}
