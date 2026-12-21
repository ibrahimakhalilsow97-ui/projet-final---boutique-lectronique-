import { useState } from "react";
import { Link } from "react-router-dom";
import StatusMessage from "../components/StatusMessage.jsx";
import { useCart } from "../context/CartContext.jsx";
import { api, formatPriceFCFA } from "../services/api.js";

const initialCustomer = {
  customerName: "",
  phone: "",
  address: "Dakar, Grand Yoff",
  note: ""
};

export default function CartPage() {
  const { items, updateQuantity, removeItem, clearCart, totalAmount, totalItems } = useCart();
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
        items: items.map((item) => ({
          productId: item.productId,
          quantity: item.quantity
        }))
      };

      const result = await api.createOrder(payload);
      setCreatedOrder(result.order);
      clearCart();
      setFeedback({ type: "success", message: "Commande envoyée avec succès. Nous vous contacterons pour la livraison." });
      setCustomer((prev) => ({ ...initialCustomer, customerName: prev.customerName, phone: prev.phone, address: prev.address }));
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
            <p className="eyebrow">Panier & Commande</p>
            <h1>Votre panier</h1>
            <p className="section-subtitle">Vérifiez vos articles puis validez votre commande (paiement à la livraison).</p>
          </div>
        </div>

        {feedback.message ? <StatusMessage type={feedback.type || "info"} message={feedback.message} /> : null}

        {createdOrder ? (
          <section className="card-surface panel order-success">
            <p className="panel-kicker">Commande confirmée</p>
            <h2>Merci pour votre commande</h2>
            <p className="muted">Numéro de commande: <strong>{createdOrder._id}</strong></p>
            <p className="muted">Statut: <strong>{createdOrder.status}</strong></p>
            <p className="muted">Total: <strong>{formatPriceFCFA(createdOrder.totalAmount)}</strong></p>
            <div className="detail-actions" style={{ marginTop: "1rem" }}>
              <Link to="/" className="btn btn-primary">Retour au catalogue</Link>
              <button type="button" className="btn btn-ghost" onClick={() => setCreatedOrder(null)}>Nouvelle commande</button>
            </div>
          </section>
        ) : null}

        <div className="cart-layout">
          <section className="card-surface panel">
            <div className="panel-head">
              <div>
                <p className="panel-kicker">Articles</p>
                <h2>Panier ({totalItems})</h2>
              </div>
              {items.length > 0 ? (
                <button type="button" className="btn btn-ghost btn-sm" onClick={clearCart}>Vider le panier</button>
              ) : null}
            </div>

            {items.length === 0 ? (
              <div className="empty-state">
                <p className="empty-icon">🛒</p>
                <h3>Votre panier est vide</h3>
                <p>Ajoutez des produits depuis le catalogue pour passer une commande.</p>
                <Link to="/" className="btn btn-secondary">Voir les produits</Link>
              </div>
            ) : (
              <div className="cart-items">
                {items.map((item) => (
                  <div className="cart-item" key={item.productId}>
                    <div className="cart-item-media">
                      {item.image ? <img src={item.image} alt={item.name} /> : <span>📦</span>}
                    </div>
                    <div className="cart-item-body">
                      <div className="cart-item-top">
                        <div>
                          <p className="cart-item-name">{item.name}</p>
                          <p className="cart-item-ref">{item.reference || "Sans référence"}</p>
                        </div>
                        <button type="button" className="btn btn-ghost btn-xs" onClick={() => removeItem(item.productId)}>
                          Retirer
                        </button>
                      </div>
                      <div className="cart-item-bottom">
                        <div className="cart-qty">
                          <label htmlFor={`qty-${item.productId}`}>Qté</label>
                          <input
                            id={`qty-${item.productId}`}
                            className="input input-compact"
                            type="number"
                            min="1"
                            max={item.stock || undefined}
                            value={item.quantity}
                            onChange={(e) => updateQuantity(item.productId, e.target.value)}
                          />
                          <span className="muted small">Stock: {item.stock}</span>
                        </div>
                        <div className="cart-price-block">
                          <p className="cart-line-total">{formatPriceFCFA(item.price * item.quantity)}</p>
                          <p className="cart-unit-price">{formatPriceFCFA(item.price)} / unité</p>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="card-surface panel">
            <div className="panel-head">
              <div>
                <p className="panel-kicker">Livraison</p>
                <h2>Finaliser la commande</h2>
              </div>
            </div>

            <div className="order-summary">
              <div className="summary-row">
                <span>Articles</span>
                <strong>{totalItems}</strong>
              </div>
              <div className="summary-row total">
                <span>Total</span>
                <strong>{formatPriceFCFA(totalAmount)}</strong>
              </div>
              <p className="muted small">Paiement à la livraison. Les prix sont en FCFA.</p>
            </div>

            <form className="form-stack" onSubmit={onSubmit}>
              <label className="field">
                <span>Nom complet</span>
                <input
                  className="input"
                  value={customer.customerName}
                  onChange={(e) => setCustomer((p) => ({ ...p, customerName: e.target.value }))}
                  placeholder="Votre nom"
                  required
                />
              </label>
              <label className="field">
                <span>Téléphone</span>
                <input
                  className="input"
                  value={customer.phone}
                  onChange={(e) => setCustomer((p) => ({ ...p, phone: e.target.value }))}
                  placeholder="77 000 00 00"
                  required
                />
              </label>
              <label className="field">
                <span>Adresse de livraison</span>
                <input
                  className="input"
                  value={customer.address}
                  onChange={(e) => setCustomer((p) => ({ ...p, address: e.target.value }))}
                  placeholder="Dakar, Grand Yoff"
                  required
                />
              </label>
              <label className="field">
                <span>Note (optionnel)</span>
                <textarea
                  className="input textarea"
                  rows={3}
                  value={customer.note}
                  onChange={(e) => setCustomer((p) => ({ ...p, note: e.target.value }))}
                  placeholder="Instruction de livraison..."
                />
              </label>

              <button type="submit" className="btn btn-primary" disabled={submitting || items.length === 0}>
                {submitting ? "Envoi de la commande..." : "Confirmer la commande"}
              </button>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}
