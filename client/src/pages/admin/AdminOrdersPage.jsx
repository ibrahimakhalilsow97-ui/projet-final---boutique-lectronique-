import { useEffect, useState } from "react";
import StatusMessage from "../../components/ui/StatusMessage.jsx";
import { orderService } from "../../services/orderService.js";
import { ORDER_STATUS_LABELS, PAYMENT_METHOD_LABELS, PAYMENT_STATUS_LABELS } from "../../utils/constants.js";
import { formatDateTime, formatPriceFCFA } from "../../utils/format.js";

const ORDER_STATUSES = ["en_attente", "confirmee", "livree", "annulee"];

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [feedback, setFeedback] = useState({ type: "", message: "" });
  const [statusFilter, setStatusFilter] = useState("");

  const loadOrders = async ({ silent = false } = {}) => {
    try {
      if (!silent) setLoading(true);
      const result = await orderService.getOrders(statusFilter ? { status: statusFilter } : {});
      setOrders(result.orders || []);
    } catch (error) {
      setFeedback({ type: "error", message: error.message || "Impossible de charger les commandes." });
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => { loadOrders(); }, [statusFilter]); // eslint-disable-line react-hooks/exhaustive-deps

  const onStatusChange = async (orderId, status) => {
    setBusy(`order-${orderId}`);
    setFeedback({ type: "", message: "" });
    try {
      await orderService.updateOrderStatus(orderId, status);
      setFeedback({ type: "success", message: "Statut de commande mis à jour." });
      await loadOrders({ silent: true });
    } catch (error) {
      setFeedback({ type: "error", message: error.message || "Impossible de mettre à jour la commande." });
    } finally {
      setBusy("");
    }
  };

  return (
    <div className="page-block">
      <div className="section-head section-head-row">
        <div>
          <p className="eyebrow">Administration</p>
          <h1>Commandes</h1>
          <p className="section-subtitle">Suivi des commandes clients, statuts de traitement et détails de livraison.</p>
        </div>
        <div style={{ minWidth: 220 }}>
          <label className="field">
            <span>Filtrer par statut</span>
            <select className="input" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="">Tous les statuts</option>
              {ORDER_STATUSES.map((s) => <option key={s} value={s}>{ORDER_STATUS_LABELS[s]}</option>)}
            </select>
          </label>
        </div>
      </div>

      {feedback.message ? <StatusMessage type={feedback.type || "info"} message={feedback.message} /> : null}

      <section className="card-surface panel">
        <div className="panel-head">
          <div>
            <p className="panel-kicker">Liste</p>
            <h2>Commandes ({orders.length})</h2>
          </div>
        </div>

        {loading ? (
          <div className="loading-state"><div className="spinner" aria-hidden="true" /><p>Chargement des commandes...</p></div>
        ) : (
          <div className="table-wrap">
            <table className="data-table orders-table">
              <thead>
                <tr>
                  <th>Commande</th>
                  <th>Client</th>
                  <th>Articles</th>
                  <th>Paiement</th>
                  <th>Total</th>
                  <th>Statut</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {orders.length === 0 ? (
                  <tr><td colSpan="7" className="empty-cell">Aucune commande.</td></tr>
                ) : orders.map((order) => (
                  <tr key={order._id}>
                    <td>
                      <div className="table-main">{order.orderNumber || order._id.slice(-8)}</div>
                      <div className="table-sub">{order._id}</div>
                    </td>
                    <td>
                      <div className="table-main">{order.customerName}</div>
                      <div className="table-sub">{order.phone}</div>
                      <div className="table-sub">{order.address}</div>
                    </td>
                    <td>
                      <div className="order-items-mini">
                        {(order.items || []).map((item, idx) => (
                          <div key={`${order._id}-${idx}`} className="table-sub">{item.name} x{item.quantity}</div>
                        ))}
                      </div>
                    </td>
                    <td>
                      <div className="table-main">{PAYMENT_METHOD_LABELS[order.paymentMethod] || order.paymentMethod || "-"}</div>
                      <div className="table-sub">{PAYMENT_STATUS_LABELS[order.paymentStatus] || order.paymentStatus || "-"}</div>
                    </td>
                    <td>{formatPriceFCFA(order.totalAmount)}</td>
                    <td>
                      <select className="input input-compact status-select" value={order.status} onChange={(e) => onStatusChange(order._id, e.target.value)} disabled={busy === `order-${order._id}`}>
                        {ORDER_STATUSES.map((status) => <option key={status} value={status}>{ORDER_STATUS_LABELS[status]}</option>)}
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

