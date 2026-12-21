import { Link } from "react-router-dom";
import { useCart } from "../../context/CartContext.jsx";
import { formatPriceFCFA } from "../../utils/format.js";

export default function CartPage() {
  const { items, updateQuantity, removeItem, clearCart, totalAmount, totalItems } = useCart();

  return (
    <div className="page cart-page">
      <div className="container page-block">
        <div className="section-head section-head-row">
          <div>
            <p className="eyebrow">Panier</p>
            <h1>Votre panier</h1>
            <p className="section-subtitle">Vérifiez vos articles avant de passer la commande.</p>
          </div>
          {items.length > 0 ? (
            <button type="button" className="btn btn-ghost" onClick={clearCart}>Vider le panier</button>
          ) : null}
        </div>

        <div className="cart-layout">
          <section className="card-surface panel">
            <div className="panel-head">
              <div>
                <p className="panel-kicker">Articles</p>
                <h2>Panier ({totalItems})</h2>
              </div>
            </div>

            {items.length === 0 ? (
              <div className="empty-state">
                <p className="empty-icon">🛒</p>
                <h3>Votre panier est vide</h3>
                <p>Ajoutez des produits depuis le catalogue pour passer une commande.</p>
                <Link to="/catalogue" className="btn btn-secondary">Voir le catalogue</Link>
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
                <p className="panel-kicker">Résumé</p>
                <h2>Total</h2>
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
              <p className="muted small">Les prix sont affichés en FCFA. Le paiement se fait selon le mode choisi à la commande.</p>
            </div>

            <div className="form-stack">
              <Link to="/commande" className={`btn btn-primary ${items.length === 0 ? "btn-disabled-link" : ""}`} aria-disabled={items.length === 0} onClick={(e) => { if (items.length === 0) e.preventDefault(); }}>
                Passer la commande
              </Link>
              <Link to="/catalogue" className="btn btn-ghost">Continuer les achats</Link>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}


