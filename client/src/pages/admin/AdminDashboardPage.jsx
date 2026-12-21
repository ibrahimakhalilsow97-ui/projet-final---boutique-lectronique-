import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import StatusMessage from "../../components/ui/StatusMessage.jsx";
import { categoryService } from "../../services/categoryService.js";
import { orderService } from "../../services/orderService.js";
import { productService } from "../../services/productService.js";
import { formatPriceFCFA } from "../../utils/format.js";

export default function AdminDashboardPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [orders, setOrders] = useState([]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setLoading(true);
        const [pRes, cRes, oRes] = await Promise.all([
          productService.getProducts({ includeInactive: "true", limit: 100 }),
          categoryService.getCategories({ includeInactive: "true" }),
          orderService.getOrders()
        ]);
        if (!mounted) return;
        setProducts(pRes.products || []);
        setCategories(cRes.categories || []);
        setOrders(oRes.orders || []);
      } catch (err) {
        if (mounted) setError(err.message || "Impossible de charger le tableau de bord.");
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, []);

  const stats = useMemo(() => {
    const activeProducts = products.filter((p) => p.isActive);
    const outOfStock = products.filter((p) => p.isActive && (p.stock ?? 0) <= 0);
    const lowStock = products.filter((p) => p.isActive && (p.stock ?? 0) > 0 && (p.stock ?? 0) <= 5);
    const pendingOrders = orders.filter((o) => o.status === "en_attente");
    const revenue = orders
      .filter((o) => o.status !== "annulee" && o.paymentStatus === "paye")
      .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);
    return {
      totalProducts: products.length,
      activeProducts: activeProducts.length,
      categories: categories.length,
      orders: orders.length,
      pendingOrders: pendingOrders.length,
      outOfStock: outOfStock.length,
      lowStock: lowStock.length,
      revenue
    };
  }, [products, categories, orders]);

  const recentOrders = orders.slice(0, 6);
  const lowStockProducts = products
    .filter((p) => p.isActive && (p.stock ?? 0) <= 5)
    .sort((a, b) => (a.stock ?? 0) - (b.stock ?? 0))
    .slice(0, 6);

  return (
    <div className="page-block">
      <div className="section-head">
        <div>
          <p className="eyebrow">Administration</p>
          <h1>Tableau de bord</h1>
          <p className="section-subtitle">Vue d’ensemble basée sur les données réelles de la boutique.</p>
        </div>
      </div>

      {error ? <StatusMessage type="error" message={error} /> : null}

      {loading ? (
        <div className="loading-state"><div className="spinner" aria-hidden="true" /><p>Chargement du tableau de bord...</p></div>
      ) : (
        <>
          <div className="stats-grid">
            <div className="stat-card card-surface"><p className="stat-label">Produits actifs</p><p className="stat-value">{stats.activeProducts}</p><p className="stat-hint">sur {stats.totalProducts} produits</p></div>
            <div className="stat-card card-surface"><p className="stat-label">Commandes</p><p className="stat-value">{stats.orders}</p><p className="stat-hint">{stats.pendingOrders} en attente</p></div>
            <div className="stat-card card-surface"><p className="stat-label">Revenu encaissé</p><p className="stat-value">{formatPriceFCFA(stats.revenue)}</p><p className="stat-hint">commandes payées (non annulées)</p></div>
            <div className="stat-card card-surface"><p className="stat-label">Alertes stock</p><p className="stat-value">{stats.outOfStock + stats.lowStock}</p><p className="stat-hint">{stats.outOfStock} rupture(s), {stats.lowStock} stock(s) faible(s)</p></div>
          </div>

          <div className="admin-grid" style={{ marginTop: "1rem" }}>
            <section className="card-surface panel">
              <div className="panel-head">
                <div>
                  <p className="panel-kicker">Aperçu</p>
                  <h2>Commandes récentes</h2>
                </div>
                <Link to="/admin/commandes" className="btn btn-secondary btn-sm">Voir tout</Link>
              </div>
              <div className="table-wrap">
                <table className="data-table">
                  <thead><tr><th>N°</th><th>Client</th><th>Total</th><th>Statut</th></tr></thead>
                  <tbody>
                    {recentOrders.length === 0 ? <tr><td colSpan="4" className="empty-cell">Aucune commande.</td></tr> : recentOrders.map((o) => (
                      <tr key={o._id}>
                        <td className="table-main">{o.orderNumber || o._id.slice(-6)}</td>
                        <td>{o.customerName}</td>
                        <td>{formatPriceFCFA(o.totalAmount)}</td>
                        <td><span className="badge badge-muted">{o.status}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="card-surface panel">
              <div className="panel-head">
                <div>
                  <p className="panel-kicker">Stock</p>
                  <h2>Produits à surveiller</h2>
                </div>
                <Link to="/admin/produits" className="btn btn-secondary btn-sm">Gérer</Link>
              </div>
              <div className="table-wrap">
                <table className="data-table">
                  <thead><tr><th>Produit</th><th>Stock</th><th>Réf.</th></tr></thead>
                  <tbody>
                    {lowStockProducts.length === 0 ? <tr><td colSpan="3" className="empty-cell">Aucune alerte stock.</td></tr> : lowStockProducts.map((p) => (
                      <tr key={p._id}>
                        <td className="table-main">{p.name}</td>
                        <td><span className={`badge ${(p.stock ?? 0) <= 0 ? "badge-danger" : "badge-warning"}`}>{p.stock ?? 0}</span></td>
                        <td>{p.reference || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
}

