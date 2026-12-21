import { useEffect, useState } from "react";
import StatusMessage from "../../components/ui/StatusMessage.jsx";
import { orderService } from "../../services/orderService.js";
import { PAYMENT_METHOD_LABELS, PAYMENT_STATUS_LABELS } from "../../utils/constants.js";
import { formatDateTime, formatPriceFCFA } from "../../utils/format.js";

const PAYMENT_STATUSES = ["en_attente", "paye", "echoue", "rembourse"];

export default function AdminPaymentsPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [feedback, setFeedback] = useState({ type: "", message: "" });
  const [paymentStatusFilter, setPaymentStatusFilter] = useState("");

  const loadOrders = async ({ silent = false } = {}) => {
    try {
      if (!silent) setLoading(true);
      const result = await orderService.getOrders(paymentStatusFilter ? { paymentStatus: paymentStatusFilter } : {});
      setOrders(result.orders || []);
    } catch (error) {
      setFeedback({ type: "error", message: error.message || "Impossible de charger les paiements." });
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => { loadOrders(); }, [paymentStatusFilter]); // eslint-disable-line react-hooks/exhaustive-deps

  const onPaymentStatusChange = async (orderId, paymentStatus) => {
    setBusy(`pay-${orderId}`);
    setFeedback({ type: "", message: "" });
    try {
      await orderService.updateOrderPaymentStatus(orderId, paymentStatus);
      setFeedback({ type: "success", message: "Statut de paiement mis à jour." });
      await loadOrders({ silent: true });
    } catch (error) {
      setFeedback({ type: "error", message: error.message || "Impossible de mettre à jour le paiement." });
    } finally {
      setBusy("");
    }
  };

  const totals = orders.reduce((acc, order) => {
    acc.count += 1;
    acc.amount += Number(order.totalAmount || 0);
    if (order.paymentStatus === "paye") { acc.paidCount += 1; acc.paidAmount += Number(order.totalAmount || 0); }
    if (order.paymentStatus === "en_attente") { acc.pendingCount += 1; acc.pendingAmount += Number(order.totalAmount || 0); }
    return acc;
  }, { count: 0, amount: 0, paidCount: 0, paidAmount: 0, pendingCount: 0, pendingAmount: 0 });

  return (
    <div className="page-block">
      <div className="section-head section-head-row">
        <div>
          <p className="eyebrow">Administration</p>
          <h1>Paiements</h1>
          <p className="section-subtitle">Suivi des paiements (cash, Wave, Orange Money) avec mise à jour manuelle du statut.</p>
        </div>
        <div style={{ minWidth: 220 }}>
          <label className="field">
            <span>Filtrer par statut</span>
            <select className="input" value={paymentStatusFilter} onChange={(e) => setPaymentStatusFilter(e.target.value)}>
              <option value="">Tous</option>
              {PAYMENT_STATUSES.map((s) => <option key={s} value={s}>{PAYMENT_STATUS_LABELS[s]}</option>)}
            </select>
          </label>
        </div>
      </div>

      {feedback.message ? <StatusMessage type={feedback.type || "info"} message={feedback.message} /> : null}

      <div className="stats-grid" style={{ marginBottom: "1rem" }}>
        <div className="stat-card card-surface"><p className="stat-label">Transactions</p><p className="stat-value">{totals.count}</p><p className="stat-hint">{formatPriceFCFA(totals.amount)}</p></div>
        <div className="stat-card card-surface"><p className="stat-label">Payées</p><p className="stat-value">{totals.paidCount}</p><p className="stat-hint">{formatPriceFCFA(totals.paidAmount)}</p></div>
        <div className="stat-card card-surface"><p className="stat-label">En attente</p><p className="stat-value">{totals.pendingCount}</p><p className="stat-hint">{formatPriceFCFA(totals.pendingAmount)}</p></div>
        <div className="stat-card card-surface"><p className="stat-label">Mode</p><p className="stat-value">Manuel</p><p className="stat-hint">Confirmation admin (MVP)</p></div>
      </div>

      <section className="card-surface panel">
        <div className="panel-head">
          <div>
            <p className="panel-kicker">Suivi</p>
            <h2>Paiements des commandes</h2>
          </div>
        </div>

        {loading ? (
          <div className="loading-state"><div className="spinner" aria-hidden="true" /><p>Chargement...</p></div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Commande</th>
                  <th>Client</th>
                  <th>Méthode</th>
                  <th>Montant</th>
                  <th>Statut paiement</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {orders.length === 0 ? <tr><td colSpan="6" className="empty-cell">Aucune commande.</td></tr> : orders.map((order) => (
                  <tr key={order._id}>
                    <td>
                      <div className="table-main">{order.orderNumber || order._id.slice(-8)}</div>
                      <div className="table-sub">Commande: {order.status}</div>
                    </td>
                    <td>
                      <div className="table-main">{order.customerName}</div>
                      <div className="table-sub">{order.phone}</div>
                    </td>
                    <td>{PAYMENT_METHOD_LABELS[order.paymentMethod] || order.paymentMethod || "-"}</td>
                    <td>{formatPriceFCFA(order.totalAmount)}</td>
                    <td>
                      <select className="input input-compact status-select" value={order.paymentStatus || "en_attente"} onChange={(e) => onPaymentStatusChange(order._id, e.target.value)} disabled={busy === `pay-${order._id}`}>
                        {PAYMENT_STATUSES.map((status) => <option key={status} value={status}>{PAYMENT_STATUS_LABELS[status]}</option>)}
                      </select>
                    </td>
                    <td>{formatDateTime(order.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
