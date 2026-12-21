import { useState } from "react";
import { Link } from "react-router-dom";
import StatusMessage from "../../components/ui/StatusMessage.jsx";
import { useCart } from "../../context/CartContext.jsx";
import { orderService } from "../../services/orderService.js";
import { PAYMENT_METHODS, PAYMENT_METHOD_LABELS } from "../../utils/constants.js";
import { formatPriceFCFA } from "../../utils/format.js";

const initialCustomer = {
  customerName: "",
  phone: "",
  address: "Dakar, Grand Yoff",
  note: "",
  paymentMethod: "cash_on_delivery"
};

export default function CheckoutPage() {
  const { items, clearCart, totalAmount, totalItems } = useCart();
  const [customer, setCustomer] = useState(initialCustomer);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", message: "" });
  const [createdOrder, setCreatedOrder] = useState(null);

  const onSubmit = async (e) => {
    e.preventDefault();
    setFeedback({ type: "", message: "" });

    if (items.length === 0) {
      setFeedback({ type: "error", message: "Votre panier est vide." });
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        customerName: customer.customerName.trim(),
        phone: customer.phone.trim(),
        address: customer.address.trim(),
        note: customer.note.trim(),
        paymentMethod: customer.paymentMethod,
        items: items.map((item) => ({
          productId: item.productId,
          quantity: item.quantity
        }))
      };

      const result = await orderService.createOrder(payload);
      setCreatedOrder(result.order);
      clearCart();
      setFeedback({ type: "success", message: "Commande envoyée avec succès. Conservez le numéro de commande pour le suivi." });
    } catch (error) {
      setFeedback({ type: "error", message: error.message || "Impossible de créer la commande." });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page cart-page">
      <div className="container page-block">
        <div className="section-head">
          <div>
            <p className="eyebrow">Commande</p>
            <h1>Finaliser votre commande</h1>
            <p className="section-subtitle">Commande sans création de compte. Choisissez votre mode de paiement et renseignez la livraison.</p>
          </div>
        </div>

        {feedback.message ? <StatusMessage type={feedback.type || "info"} message={feedback.message} /> : null}

        {createdOrder ? (
          <section className="card-surface panel order-success">
            <p className="panel-kicker">Commande confirmée</p>
            <h2>Merci pour votre commande</h2>
            <p className="muted">Numéro de commande: <strong>{createdOrder.orderNumber || createdOrder._id}</strong></p>
            <p className="muted">Statut: <strong>{createdOrder.status}</strong></p>
            <p className="muted">Paiement: <strong>{PAYMENT_METHOD_LABELS[createdOrder.paymentMethod] || createdOrder.paymentMethod}</strong></p>
            <p className="muted">Total: <strong>{formatPriceFCFA(createdOrder.totalAmount)}</strong></p>
            <div className="detail-actions" style={{ marginTop: "1rem" }}>
              <Link to={`/suivi-commande?orderNumber=${encodeURIComponent(createdOrder.orderNumber || "")}&phone=${encodeURIComponent(createdOrder.phone || "")}`} className="btn btn-primary">Suivre ma commande</Link>
              <Link to="/catalogue" className="btn btn-ghost">Retour au catalogue</Link>
            </div>
          </section>
        ) : null}

        <div className="cart-layout">
          <section className="card-surface panel">
            <div className="panel-head">
              <div>
                <p className="panel-kicker">Livraison</p>
                <h2>Informations client</h2>
              </div>
            </div>

            <form className="form-stack" onSubmit={onSubmit}>
              <label className="field">
                <span>Nom complet</span>
                <input className="input" value={customer.customerName} onChange={(e) => setCustomer((p) => ({ ...p, customerName: e.target.value }))} placeholder="Votre nom" required />
              </label>
              <label className="field">
                <span>Téléphone</span>
                <input className="input" value={customer.phone} onChange={(e) => setCustomer((p) => ({ ...p, phone: e.target.value }))} placeholder="77 000 00 00" required />
              </label>
              <label className="field">
                <span>Adresse de livraison</span>
                <input className="input" value={customer.address} onChange={(e) => setCustomer((p) => ({ ...p, address: e.target.value }))} placeholder="Dakar, Grand Yoff" required />
              </label>

              <div className="field">
                <span>Moyen de paiement</span>
                <div className="payment-options">
                  {PAYMENT_METHODS.map((method) => (
                    <label key={method.value} className={payment-option }>
                      <input
                        type="radio"
                        name="paymentMethod"
                        value={method.value}
                        checked={customer.paymentMethod === method.value}
                        onChange={(e) => setCustomer((p) => ({ ...p, paymentMethod: e.target.value }))}
                      />
                      <span className="payment-option-body">
                        <strong>{method.label}</strong>
                        <small>{method.hint}</small>
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              <label className="field">
                <span>Note (optionnel)</span>
                <textarea className="input textarea" rows={3} value={customer.note} onChange={(e) => setCustomer((p) => ({ ...p, note: e.target.value }))} placeholder="Instruction de livraison..." />
              </label>

              <button type="submit" className="btn btn-primary" disabled={submitting || items.length === 0}>
                {submitting ? "Envoi de la commande..." : "Confirmer la commande"}
              </button>
            </form>
          </section>

          <section className="card-surface panel">
            <div className="panel-head">
              <div>
                <p className="panel-kicker">Résumé</p>
                <h2>Votre commande</h2>
              </div>
            </div>

            {items.length === 0 ? (
              <p className="muted">Votre panier est vide. <Link to="/catalogue" className="back-link">Ajouter des produits</Link></p>
            ) : (
              <div className="checkout-items">
                {items.map((item) => (
                  <div className="checkout-item" key={item.productId}>
                    <span>{item.name} x{item.quantity}</span>
                    <strong>{formatPriceFCFA(item.price * item.quantity)}</strong>
                  </div>
                ))}
              </div>
            )}

            <div className="order-summary">
              <div className="summary-row"><span>Articles</span><strong>{totalItems}</strong></div>
              <div className="summary-row total"><span>Total</span><strong>{formatPriceFCFA(totalAmount)}</strong></div>
              <p className="muted small">Le total est recalculé côté serveur lors de la validation.</p>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
