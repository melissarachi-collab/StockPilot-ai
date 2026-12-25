
"use client";

import { useEffect, useState } from "react";

const API = "http://localhost:8000/api/inventory";

type StockItem = {
  id: number;
  product: number;
  product_name: string;
  quantity: number;
  minimum_quantity: number;
  updated_at: string;
};

type Product = {
  id: number;
  name: string;
};

type Movement = {
  id: number;
  product: number;
  product_name: string;
  movement_type: "IN" | "OUT";
  quantity: number;
  created_by_username: string;
  created_at: string;
};

export default function StockPage() {
  const [stocks, setStocks] = useState<StockItem[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [movements, setMovements] = useState<Movement[]>([]);
  const [role, setRole] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [movementType, setMovementType] = useState<"IN" | "OUT">("IN");
  const [productId, setProductId] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [saving, setSaving] = useState(false);

  const isAdmin = role === "ADMIN";

  function getHeaders() {
    return {
      "Content-Type": "application/json",
      Authorization: `Bearer ${localStorage.getItem("access")}`,
    };
  }

  async function loadData() {
    setLoading(true);
    setError("");

    try {
      const [stockResponse, productResponse, movementResponse] =
        await Promise.all([
          fetch(`${API}/stocks/`, { headers: getHeaders() }),
          fetch(`${API}/products/`, { headers: getHeaders() }),
          fetch(`${API}/stock-movements/`, { headers: getHeaders() }),
        ]);

      if (!stockResponse.ok || !productResponse.ok || !movementResponse.ok) {
        throw new Error("Impossible de charger les données du stock.");
      }

      const stockData = await stockResponse.json();
      const productData = await productResponse.json();
      const movementData = await movementResponse.json();

      setStocks(Array.isArray(stockData) ? stockData : stockData.results || []);
      setProducts(
        Array.isArray(productData) ? productData : productData.results || []
      );
      setMovements(
        Array.isArray(movementData)
          ? movementData
          : movementData.results || []
      );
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
    loadData();
  }, []);

  function openMovementForm(type: "IN" | "OUT") {
    setMovementType(type);
    setProductId("");
    setQuantity("1");
    setError("");
    setSuccess("");
    setShowForm(true);
  }

  async function handleMovement(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(`${API}/stock-movements/`, {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify({
          product: Number(productId),
          movement_type: movementType,
          quantity: Number(quantity),
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        const message =
          typeof data.detail === "string"
            ? data.detail
            : JSON.stringify(data);
        throw new Error(message || "Impossible d'enregistrer le mouvement.");
      }

      setSuccess(
        movementType === "IN"
          ? "Entrée de stock enregistrée avec succès."
          : "Sortie de stock enregistrée avec succès."
      );

      setShowForm(false);
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Une erreur est survenue."
      );
    } finally {
      setSaving(false);
    }
  }

  const totalQuantity = stocks.reduce(
    (total, stock) => total + stock.quantity,
    0
  );

  const outOfStock = stocks.filter(
    (stock) => stock.quantity === 0
  ).length;

  const lowStock = stocks.filter(
    (stock) =>
      stock.quantity > 0 &&
      stock.quantity <= stock.minimum_quantity
  ).length;

  function getStockStatus(stock: StockItem) {
    if (stock.quantity === 0) {
      return {
        label: "Rupture",
        className: "bg-red-100 text-red-700",
      };
    }

    if (stock.quantity <= stock.minimum_quantity) {
      return {
        label: "Stock faible",
        className: "bg-amber-100 text-amber-700",
      };
    }

    return {
      label: "Disponible",
      className: "bg-green-100 text-green-700",
    };
  }

  return (
    <main className="min-h-screen bg-gray-50 p-6">
      <div className="mx-auto max-w-7xl">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-800">
            Gestion du stock
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Suivez les quantités et les mouvements de vos produits.
          </p>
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

        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl bg-white p-5 shadow">
            <p className="text-sm text-gray-500">Quantité totale</p>
            <p className="mt-2 text-3xl font-bold text-blue-700">
              {totalQuantity}
            </p>
          </div>

          <div className="rounded-xl bg-white p-5 shadow">
            <p className="text-sm text-gray-500">Produits en rupture</p>
            <p className="mt-2 text-3xl font-bold text-red-600">
              {outOfStock}
            </p>
          </div>

          <div className="rounded-xl bg-white p-5 shadow">
            <p className="text-sm text-gray-500">Stocks faibles</p>
            <p className="mt-2 text-3xl font-bold text-amber-600">
              {lowStock}
            </p>
          </div>
        </div>

        {isAdmin && (
          <div className="mb-6 flex flex-wrap gap-3">
            <button
              onClick={() => openMovementForm("IN")}
              className="rounded-lg bg-green-600 px-4 py-2 text-white hover:bg-green-700"
            >
              + Entrée de stock
            </button>

            <button
              onClick={() => openMovementForm("OUT")}
              className="rounded-lg bg-orange-600 px-4 py-2 text-white hover:bg-orange-700"
            >
              - Sortie de stock
            </button>
          </div>
        )}

        {showForm && isAdmin && (
          <form
            onSubmit={handleMovement}
            className="mb-6 rounded-xl bg-white p-6 shadow"
          >
            <h2 className="mb-4 text-lg font-semibold text-gray-800">
              {movementType === "IN"
                ? "Enregistrer une entrée"
                : "Enregistrer une sortie"}
            </h2>

            <div className="mb-4">
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Produit
              </label>
              <select
                required
                value={productId}
                onChange={(e) => setProductId(e.target.value)}
                className="w-full rounded-lg border border-gray-300 p-2 text-gray-800"
              >
                <option value="">Choisir un produit</option>
                {products.map((product) => (
                  <option key={product.id} value={product.id}>
                    {product.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="mb-4">
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Quantité
              </label>
              <input
                required
                type="number"
                min="1"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full rounded-lg border border-gray-300 p-2 text-gray-800"
              />
            </div>

            <div className="flex gap-3">
              <button
                type="submit"
                disabled={saving || !productId || Number(quantity) <= 0}
                className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {saving ? "Enregistrement..." : "Confirmer"}
              </button>

              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-lg bg-gray-200 px-4 py-2 text-gray-700 hover:bg-gray-300"
              >
                Annuler
              </button>
            </div>
          </form>
        )}

        <section className="mb-8 overflow-hidden rounded-xl bg-white shadow">
          <div className="border-b p-5">
            <h2 className="text-lg font-semibold text-gray-800">
              État du stock
            </h2>
          </div>

          {loading ? (
            <p className="p-6 text-gray-600">Chargement...</p>
          ) : stocks.length === 0 ? (
            <p className="p-6 text-gray-600">Aucun stock disponible.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-gray-100 text-gray-700">
                  <tr>
                    <th className="p-4">Produit</th>
                    <th className="p-4">Quantité</th>
                    <th className="p-4">Seuil minimum</th>
                    <th className="p-4">État</th>
                  </tr>
                </thead>
                <tbody>
                  {stocks.map((stock) => {
                    const status = getStockStatus(stock);
                    return (
                      <tr key={stock.id} className="border-t">
                        <td className="p-4 font-medium text-gray-800">
                          {stock.product_name}
                        </td>
                        <td className="p-4 text-gray-700">
                          {stock.quantity}
                        </td>
                        <td className="p-4 text-gray-700">
                          {stock.minimum_quantity}
                        </td>
                        <td className="p-4">
                          <span
                            className={`rounded-full px-3 py-1 text-sm ${status.className}`}
                          >
                            {status.label}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="overflow-hidden rounded-xl bg-white shadow">
          <div className="border-b p-5">
            <h2 className="text-lg font-semibold text-gray-800">
              Historique des mouvements
            </h2>
          </div>

          {loading ? (
            <p className="p-6 text-gray-600">Chargement...</p>
          ) : movements.length === 0 ? (
            <p className="p-6 text-gray-600">
              Aucun mouvement enregistré.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-gray-100 text-gray-700">
                  <tr>
                    <th className="p-4">Produit</th>
                    <th className="p-4">Type</th>
                    <th className="p-4">Quantité</th>
                    <th className="p-4">Utilisateur</th>
                    <th className="p-4">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {movements.map((movement) => (
                    <tr key={movement.id} className="border-t">
                      <td className="p-4 font-medium text-gray-800">
                        {movement.product_name}
                      </td>
                      <td className="p-4">
                        {movement.movement_type === "IN" ? (
                          <span className="text-green-700">Entrée</span>
                        ) : (
                          <span className="text-orange-700">Sortie</span>
                        )}
                      </td>
                      <td className="p-4 text-gray-700">
                        {movement.quantity}
                      </td>
                      <td className="p-4 text-gray-700">
                        {movement.created_by_username}
                      </td>
                      <td className="p-4 text-gray-500">
                        {new Date(movement.created_at).toLocaleString("fr-FR")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
