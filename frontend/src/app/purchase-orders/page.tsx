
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
  product: number;
  product_name: string;
  purchase_price: string;
}

interface OrderItem {
  id: number;
  product: number;
  product_name: string;
  quantity: number;
  unit_price: string;
}

interface PurchaseOrder {
  id: number;
  supplier: number;
  supplier_name: string;
  status: string;
  items: OrderItem[];
  created_by_username: string;
  created_at: string;
}

interface DraftItem {
  product: string;
  quantity: string;
}

const statusLabels: Record<string, string> = {
  DRAFT: "Brouillon",
  CONFIRMED: "Confirmée",
  SENT: "Envoyée",
  CANCELLED: "Annulée",
};

export default function PurchaseOrdersPage() {
  const [orders, setOrders] = useState<PurchaseOrder[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [supplierProducts, setSupplierProducts] = useState<SupplierProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  const [supplierId, setSupplierId] = useState("");
  const [draftItems, setDraftItems] = useState<DraftItem[]>([
    { product: "", quantity: "1" },
  ]);

  const getHeaders = () => ({
    "Content-Type": "application/json",
    Authorization: `Bearer ${localStorage.getItem("access")}`,
  });

  const readList = async <T,>(response: Response): Promise<T[]> => {
    const data = await response.json();
    return Array.isArray(data) ? data : data.results || [];
  };

  const loadData = async () => {
    try {
      setLoading(true);
      setError("");

      const [ordersRes, suppliersRes, productsRes, supplierProductsRes] =
        await Promise.all([
          fetch(`${API}/purchase-orders/`, { headers: getHeaders() }),
          fetch(`${API}/suppliers/`, { headers: getHeaders() }),
          fetch(`${API}/products/`, { headers: getHeaders() }),
          fetch(`${API}/supplier-products/`, { headers: getHeaders() }),
        ]);

      if (
        !ordersRes.ok ||
        !suppliersRes.ok ||
        !productsRes.ok ||
        !supplierProductsRes.ok
      ) {
        throw new Error("Impossible de charger les données des commandes.");
      }

      const [ordersData, suppliersData, productsData, supplierProductsData] =
        await Promise.all([
          readList<PurchaseOrder>(ordersRes),
          readList<Supplier>(suppliersRes),
          readList<Product>(productsRes),
          readList<SupplierProduct>(supplierProductsRes),
        ]);

      setOrders(ordersData);
      setSuppliers(suppliersData);
      setProducts(productsData);
      setSupplierProducts(supplierProductsData);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Une erreur est survenue.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setIsAdmin(localStorage.getItem("role") === "ADMIN");
    loadData();
  }, []);

  const resetForm = () => {
    setSupplierId("");
    setDraftItems([{ product: "", quantity: "1" }]);
    setEditingId(null);
    setShowForm(false);
  };

  const availableProducts = supplierProducts.filter(
    (sp) => String(sp.supplier) === supplierId
  );

  const getPrice = (productId: string) => {
    const association = availableProducts.find(
      (sp) => String(sp.product) === productId
    );
    return association ? Number(association.purchase_price) : 0;
  };

  const total = draftItems.reduce((sum, item) => {
    return sum + getPrice(item.product) * Number(item.quantity || 0);
  }, 0);

  const addItem = () => {
    setDraftItems([...draftItems, { product: "", quantity: "1" }]);
  };

  const updateItem = (
    index: number,
    field: keyof DraftItem,
    value: string
  ) => {
    setDraftItems((previous) =>
      previous.map((item, i) =>
        i === index ? { ...item, [field]: value } : item
      )
    );
  };

  const removeItem = (index: number) => {
    setDraftItems((previous) => previous.filter((_, i) => i !== index));
  };

  const handleEdit = (order: PurchaseOrder) => {
    setEditingId(order.id);
    setSupplierId(String(order.supplier));
    setDraftItems(
      order.items.map((item) => ({
        product: String(item.product),
        quantity: String(item.quantity),
      }))
    );
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!supplierId || draftItems.length === 0) {
      alert("Choisissez un fournisseur et ajoutez au moins un produit.");
      return;
    }

    if (
      draftItems.some(
        (item) =>
          !item.product ||
          Number(item.quantity) <= 0 ||
          !Number.isInteger(Number(item.quantity))
      )
    ) {
      alert("Vérifiez les produits et les quantités.");
      return;
    }

    if (new Set(draftItems.map((item) => item.product)).size !== draftItems.length) {
      alert("Un même produit ne peut pas apparaître deux fois.");
      return;
    }

    try {
      const url = editingId
        ? `${API}/purchase-orders/${editingId}/`
        : `${API}/purchase-orders/`;

      const response = await fetch(url, {
        method: editingId ? "PUT" : "POST",
        headers: getHeaders(),
        body: JSON.stringify({
          supplier: Number(supplierId),
          status: "DRAFT",
          items: draftItems.map((item) => ({
            product: Number(item.product),
            quantity: Number(item.quantity),
          })),
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(
          data.detail ||
            data.non_field_errors?.[0] ||
            data.items?.[0] ||
            "Impossible d'enregistrer la commande."
        );
      }

      resetForm();
      await loadData();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Une erreur est survenue.");
    }
  };

  const changeStatus = async (order: PurchaseOrder, status: string) => {
    if (!confirm(`Voulez-vous changer le statut en ${statusLabels[status]} ?`)) {
      return;
    }

    try {
      const response = await fetch(`${API}/purchase-orders/${order.id}/`, {
        method: "PATCH",
        headers: getHeaders(),
        body: JSON.stringify({ status }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(
          data.detail ||
            data.status?.[0] ||
            "Impossible de modifier le statut."
        );
      }

      await loadData();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Une erreur est survenue.");
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Voulez-vous vraiment supprimer ce brouillon ?")) return;

    try {
      const response = await fetch(`${API}/purchase-orders/${id}/`, {
        method: "DELETE",
        headers: getHeaders(),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.detail || "Impossible de supprimer la commande.");
      }

      await loadData();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Une erreur est survenue.");
    }
  };

  const orderTotal = (order: PurchaseOrder) =>
    order.items.reduce(
      (sum, item) => sum + Number(item.unit_price) * item.quantity,
      0
    );

  return (
    <main className="p-6 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Bons de commande</h1>
          <p className="text-gray-500 mt-2">
            Créez et gérez les commandes auprès des fournisseurs.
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
            + Nouvelle commande
          </button>
        )}
      </div>

      {showForm && isAdmin && (
        <section className="bg-white border rounded-xl p-6 space-y-5">
          <h2 className="text-xl font-semibold">
            {editingId ? "Modifier le brouillon" : "Créer une commande"}
          </h2>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block font-medium mb-2">Fournisseur</label>
              <select
                required
                value={supplierId}
                disabled={Boolean(editingId)}
                onChange={(e) => {
                  setSupplierId(e.target.value);
                  setDraftItems([{ product: "", quantity: "1" }]);
                }}
                className="w-full border rounded-lg p-3 disabled:bg-gray-100"
              >
                <option value="">Choisir un fournisseur</option>
                {suppliers.map((supplier) => (
                  <option key={supplier.id} value={supplier.id}>
                    {supplier.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold">Produits de la commande</h3>
                <button
                  type="button"
                  onClick={addItem}
                  disabled={!supplierId}
                  className="bg-gray-200 px-3 py-2 rounded-lg disabled:opacity-50"
                >
                  + Ajouter un produit
                </button>
              </div>

              {draftItems.map((item, index) => (
                <div
                  key={index}
                  className="grid grid-cols-1 md:grid-cols-4 gap-3 border rounded-lg p-3"
                >
                  <select
                    required
                    value={item.product}
                    onChange={(e) =>
                      updateItem(index, "product", e.target.value)
                    }
                    disabled={!supplierId}
                    className="border rounded-lg p-2 md:col-span-2"
                  >
                    <option value="">Choisir un produit</option>
                    {availableProducts.map((sp) => (
                      <option key={sp.id} value={sp.product}>
                        {sp.product_name}
                      </option>
                    ))}
                  </select>

                  <input
                    type="number"
                    min="1"
                    step="1"
                    required
                    value={item.quantity}
                    onChange={(e) =>
                      updateItem(index, "quantity", e.target.value)
                    }
                    placeholder="Quantité"
                    className="border rounded-lg p-2"
                  />

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm text-gray-600">
                      {item.product
                        ? `${getPrice(item.product).toFixed(2)} DA / unité`
                        : "Prix non défini"}
                    </span>
                    {draftItems.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeItem(index)}
                        className="text-red-600 font-medium"
                      >
                        Retirer
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="bg-blue-50 rounded-lg p-4">
              <p className="text-gray-600">Montant total estimé</p>
              <p className="text-2xl font-bold">{total.toFixed(2)} DA</p>
              <p className="text-xs text-gray-500 mt-1">
                Les prix définitifs sont enregistrés par le backend.
              </p>
            </div>

            <div className="flex gap-3">
              <button
                type="submit"
                className="bg-blue-600 text-white px-5 py-2 rounded-lg"
              >
                {editingId ? "Enregistrer" : "Créer le brouillon"}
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
        <p>Chargement des commandes...</p>
      ) : orders.length === 0 ? (
        <p className="bg-white border rounded-lg p-6 text-gray-500">
          Aucune commande enregistrée.
        </p>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <section
              key={order.id}
              className="bg-white border rounded-xl p-5 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold">
                    Commande #{order.id}
                  </h2>
                  <p className="text-gray-500">{order.supplier_name}</p>
                </div>

                <span className="rounded-full bg-gray-100 px-3 py-1 text-sm font-medium">
                  {statusLabels[order.status] || order.status}
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="bg-gray-100">
                    <tr>
                      <th className="p-3">Produit</th>
                      <th className="p-3">Quantité</th>
                      <th className="p-3">Prix unitaire</th>
                      <th className="p-3">Sous-total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {order.items.map((item) => (
                      <tr key={item.id} className="border-t">
                        <td className="p-3">{item.product_name}</td>
                        <td className="p-3">{item.quantity}</td>
                        <td className="p-3">
                          {Number(item.unit_price).toFixed(2)} DA
                        </td>
                        <td className="p-3">
                          {(
                            Number(item.unit_price) * item.quantity
                          ).toFixed(2)}{" "}
                          DA
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="text-sm text-gray-500">
                  Créée par : {order.created_by_username}
                  <br />
                  Date : {new Date(order.created_at).toLocaleDateString("fr-FR")}
                </div>

                <div className="text-lg font-bold">
                  Total : {orderTotal(order).toFixed(2)} DA
                </div>
              </div>

              {isAdmin && (
                <div className="flex flex-wrap gap-2 border-t pt-4">
                  {order.status === "DRAFT" && (
                    <>
                      <button
                        onClick={() => handleEdit(order)}
                        className="bg-yellow-500 text-white px-3 py-2 rounded-lg"
                      >
                        Modifier
                      </button>
                      <button
                        onClick={() => changeStatus(order, "CONFIRMED")}
                        className="bg-blue-600 text-white px-3 py-2 rounded-lg"
                      >
                        Confirmer
                      </button>
                      <button
                        onClick={() => changeStatus(order, "CANCELLED")}
                        className="bg-gray-600 text-white px-3 py-2 rounded-lg"
                      >
                        Annuler
                      </button>
                      <button
                        onClick={() => handleDelete(order.id)}
                        className="bg-red-600 text-white px-3 py-2 rounded-lg"
                      >
                        Supprimer
                      </button>
                    </>
                  )}

                  {order.status === "CONFIRMED" && (
                    <>
                      <button
                        onClick={() => changeStatus(order, "SENT")}
                        className="bg-green-600 text-white px-3 py-2 rounded-lg"
                      >
                        Marquer comme envoyée
                      </button>
                      <button
                        onClick={() => changeStatus(order, "CANCELLED")}
                        className="bg-gray-600 text-white px-3 py-2 rounded-lg"
                      >
                        Annuler
                      </button>
                    </>
                  )}
                </div>
              )}
            </section>
          ))}
        </div>
      )}

      <p className="text-gray-500 text-sm">
        Nombre de commandes : {orders.length}
      </p>
    </main>
  );
}
