import { useEffect, useState } from "react";
import StatusMessage from "../../components/ui/StatusMessage.jsx";
import { request } from "../../services/apiClient.js";
import { formatPriceFCFA } from "../../utils/format.js";

export default function AdminReportsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setLoading(true);
        const result = await request("/api/stats/overview", { auth: true });
        if (mounted) setData(result);
      } catch (err) {
        if (mounted) setError(err.message || "Impossible de charger les statistiques.");
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, []);

  const stats = data?.stats;
  const maxRevenue = Math.max(1, ...(data?.charts?.last7Days || []).map((d) => d.revenue || 0));

  return (
    <div className="page-block">
      <div className="section-head">
        <div>
          <p className="eyebrow">Administration</p>
          <h1>Statistiques & rapports</h1>
          <p className="section-subtitle">Indicateurs calculés depuis les données réelles (commandes, paiements, stock, catalogue).</p>
        </div>
      </div>

      {error ? <StatusMessage type="error" message={error} /> : null}
      {loading ? <div className="loading-state"><div className="spinner" aria-hidden="true" /><p>Chargement des statistiques...</p></div> : null}

      {!loading && stats ? (
        <>
          <div className="stats-grid">
            <div className="stat-card card-surface"><p className="stat-label">Revenu encaissé</p><p className="stat-value">{formatPriceFCFA(stats.orders.revenuePaid)}</p><p className="stat-hint">paiements marqués payés</p></div>
            <div className="stat-card card-surface"><p className="stat-label">Commandes</p><p className="stat-value">{stats.orders.total}</p><p className="stat-hint">{stats.orders.pending} en attente</p></div>
            <div className="stat-card card-surface"><p className="stat-label">Produits actifs</p><p className="stat-value">{stats.products.active}</p><p className="stat-hint">{stats.products.outOfStock} rupture(s)</p></div>
            <div className="stat-card card-surface"><p className="stat-label">Utilisateurs admin</p><p className="stat-value">{stats.users.active}</p><p className="stat-hint">sur {stats.users.total} comptes</p></div>
          </div>

          <div className="admin-grid" style={{ marginTop: "1rem" }}>
            <section className="card-surface panel">
              <div className="panel-head"><div><p className="panel-kicker">7 derniers jours</p><h2>Commandes / revenu</h2></div></div>
              <div className="bars-chart">
                {(data.charts?.last7Days || []).map((day) => (
                  <div className="bar-col" key={day.key}>
                    <div className="bar-value">{day.orders}</div>
                    <div className="bar-track">
                      <div className="bar-fill" style={{ height: `${Math.max(6, (day.revenue / maxRevenue) * 100)}%` }} title={`${formatPriceFCFA(day.revenue)}`} />
                    </div>
                    <div className="bar-label">{day.label}</div>
                    <div className="bar-sub">{formatPriceFCFA(day.revenue)}</div>
                  </div>
                ))}
              </div>
            </section>

            <section className="card-surface panel">
              <div className="panel-head"><div><p className="panel-kicker">Répartition</p><h2>Catalogue par catégorie</h2></div></div>
              <div className="table-wrap">
                <table className="data-table">
                  <thead><tr><th>Catégorie</th><th>Produits</th><th>Stock total</th></tr></thead>
                  <tbody>
                    {(data.charts?.stockByCategory || []).map((row) => (
                      <tr key={row.name}><td className="table-main">{row.name}</td><td>{row.products}</td><td>{row.stock}</td></tr>
                    ))}
                    {(data.charts?.stockByCategory || []).length === 0 ? <tr><td colSpan="3" className="empty-cell">Aucune donnée.</td></tr> : null}
                  </tbody>
                </table>
              </div>
            </section>
          </div>

          <div className="admin-grid" style={{ marginTop: "1rem" }}>
            <section className="card-surface panel">
              <div className="panel-head"><div><p className="panel-kicker">Commandes</p><h2>Par statut</h2></div></div>
              <div className="simple-list">
                {Object.entries(stats.orders.byStatus || {}).map(([k, v]) => (
                  <div className="simple-list-row" key={k}><span>{k}</span><strong>{v}</strong></div>
                ))}
                {Object.keys(stats.orders.byStatus || {}).length === 0 ? <p className="muted">Aucune commande.</p> : null}
              </div>
            </section>
            <section className="card-surface panel">
              <div className="panel-head"><div><p className="panel-kicker">Paiements</p><h2>Par statut</h2></div></div>
              <div className="simple-list">
                {Object.entries(stats.orders.byPaymentStatus || {}).map(([k, v]) => (
                  <div className="simple-list-row" key={k}><span>{k}</span><strong>{v}</strong></div>
                ))}
                {Object.keys(stats.orders.byPaymentStatus || {}).length === 0 ? <p className="muted">Aucune donnée.</p> : null}
              </div>
            </section>
          </div>
        </>
      ) : null}
    </div>
  );
}

