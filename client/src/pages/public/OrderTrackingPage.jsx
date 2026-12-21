import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import StatusMessage from "../../components/ui/StatusMessage.jsx";
import { orderService } from "../../services/orderService.js";
import { ORDER_STATUS_LABELS, PAYMENT_METHOD_LABELS, PAYMENT_STATUS_LABELS } from "../../utils/constants.js";
import { formatDateTime, formatPriceFCFA } from "../../utils/format.js";

export default function OrderTrackingPage() {
  const [searchParams] = useSearchParams();
  const [form, setForm] = useState({
    orderNumber: searchParams.get("orderNumber") || "",
    phone: searchParams.get("phone") || ""
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [order, setOrder] = useState(null);

  const onTrack = async (event) => {
    event?.preventDefault?.();
    setLoading(true);
    setError("");
    setOrder(null);
    try {
      const result = await orderService.trackOrder({
        orderNumber: form.orderNumber.trim(),
        phone: form.phone.trim()
      });
      setOrder(result.order);
    } catch (err) {
      setError(err.message || "Impossible de retrouver la commande.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (form.orderNumber && form.phone) {
      onTrack();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="page">
      <div className="container page-block">
        <div className="section-head">
          <div>
            <p className="eyebrow">Suivi de commande</p>
            <h1>Suivre votre commande</h1>
            <p className="section-subtitle">Entrez votre numéro de commande et le numéro de téléphone utilisé lors de l’achat.</p>
          </div>
        </div>

        <div className="cart-layout">
          <section className="card-surface panel">
            <div className="panel-head">
              <div>
                <p className="panel-kicker">Recherche</p>
                <h2>Retrouver ma commande</h2>
              </div>
            </div>
            <form className="form-stack" onSubmit={onTrack}>
              <label className="field">
                <span>Numéro de commande</span>
                <input className="input" value={form.orderNumber} onChange={(e) => setForm((p) => ({ ...p, orderNumber: e.target.value.toUpperCase() }))} placeholder="ELK-20261221-XXXXXX" required />
              </label>
              <label className="field">
                <span>Téléphone</span>
                <input className="input" value={form.phone} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} placeholder="77 125 21 12" required />
              </label>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? "Recherche..." : "Suivre la commande"}
              </button>
            </form>
          </section>

          <section className="card-surface panel">
            <div className="panel-head">
              <div>
                <p className="panel-kicker">Résultat</p>
                <h2>Détails de la commande</h2>
              </div>
            </div>

            {error ? <StatusMessage type="error" message={error} /> : null}

            {!order && !error ? <p className="muted">Aucun résultat affiché pour le moment.</p> : null}

            {order ? (
              <div className="order-tracking-result">
                <div className="detail-specs">
                  <div className="spec-item"><span className="spec-label">N° commande</span><span className="spec-value">{order.orderNumber}</span></div>
                  <div className="spec-item"><span className="spec-label">Statut</span><span className="spec-value">{ORDER_STATUS_LABELS[order.status] || order.status}</span></div>
                  <div className="spec-item"><span className="spec-label">Paiement</span><span className="spec-value">{PAYMENT_METHOD_LABELS[order.paymentMethod] || order.paymentMethod}</span></div>
                  <div className="spec-item"><span className="spec-label">État paiement</span><span className="spec-value">{PAYMENT_STATUS_LABELS[order.paymentStatus] || order.paymentStatus}</span></div>
                  <div className="spec-item"><span className="spec-label">Date</span><span className="spec-value">{formatDateTime(order.createdAt)}</span></div>
                  <div className="spec-item"><span className="spec-label">Total</span><span className="spec-value">{formatPriceFCFA(order.totalAmount)}</span></div>
                </div>

                <div className="checkout-items" style={{ marginTop: "1rem" }}>
                  {(order.items || []).map((item, index) => (
                    <div className="checkout-item" key={`${item.reference || item.name}-${index}`}>
                      <span>{item.name} x{item.quantity}</span>
                      <strong>{formatPriceFCFA(item.lineTotal)}</strong>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </section>
        </div>
      </div>
    </div>
  );
}

