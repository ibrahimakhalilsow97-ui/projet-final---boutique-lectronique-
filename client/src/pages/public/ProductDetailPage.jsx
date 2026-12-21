import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import StatusMessage from "../../components/ui/StatusMessage.jsx";
import { useCart } from "../../context/CartContext.jsx";
import { productService } from "../../services/productService.js";
import { formatPriceFCFA } from "../../utils/format.js";

export default function ProductDetailPage() {
  const { id } = useParams();
  const { addItem } = useCart();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [qty, setQty] = useState(1);
  const [addedMsg, setAddedMsg] = useState("");

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        setLoading(true);
        setError("");
        const response = await productService.getProduct(id);
        if (!mounted) return;
        setProduct(response.product);
      } catch (err) {
        if (!mounted) return;
        setError(err.message || "Impossible de charger le produit.");
      } finally {
        if (mounted) setLoading(false);
      }
    };
    load();
    return () => { mounted = false; };
  }, [id]);

  if (loading) {
    return (
      <div className="page">
        <div className="container page-block">
          <div className="loading-state">
            <div className="spinner" aria-hidden="true" />
            <p>Chargement du produit...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="page">
        <div className="container page-block">
          <StatusMessage type="error" title="Produit indisponible" message={error || "Produit introuvable."} />
          <div style={{ marginTop: "1rem" }}>
            <Link to="/catalogue" className="btn btn-secondary">Retour au catalogue</Link>
          </div>
        </div>
      </div>
    );
  }

  const stock = product.stock ?? 0;
  const inStock = stock > 0 && product.isActive !== false;
  const image = product.image || "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=80";

  const handleAddToCart = () => {
    const safeQty = Math.max(1, Math.min(Number(qty) || 1, stock));
    addItem(product, safeQty);
    setAddedMsg(`${safeQty} article(s) ajouté(s) au panier.`);
    setTimeout(() => setAddedMsg(""), 2000);
  };

  return (
    <div className="page product-detail-page">
      <div className="container page-block">
        <div className="breadcrumb-row">
          <Link to="/catalogue" className="back-link">← Retour au catalogue</Link>
        </div>

        <div className="product-detail-layout">
          <div className="product-detail-media card-surface">
            <div className="product-detail-image-wrap">
              <img src={image} alt={product.name} className="product-detail-image" />
            </div>
          </div>

          <div className="product-detail-content card-surface">
            <div className="detail-topline">
              <span className="category-pill">{product.category?.name || "Sans catégorie"}</span>
              <span className={`badge ${inStock ? "badge-success" : "badge-danger"}`}>
                {inStock ? "En stock" : "Rupture de stock"}
              </span>
            </div>

            <p className="eyebrow">Fiche produit</p>
            <h1 className="detail-title">{product.name}</h1>
            <p className="detail-ref">Référence : <strong>{product.reference || "N/A"}</strong></p>
            <p className="detail-price">{formatPriceFCFA(product.price)}</p>

            <div className="detail-stock-box">
              <div>
                <p className="detail-stock-label">Disponibilité</p>
                <p className="detail-stock-value">
                  {inStock ? `${stock} unité${stock > 1 ? "s" : ""} disponible${stock > 1 ? "s" : ""}` : "Indisponible pour le moment"}
                </p>
              </div>
              <div className={`stock-indicator ${inStock ? "ok" : "out"}`} aria-hidden="true" />
            </div>

            <div className="detail-description-block">
              <h2>Description</h2>
              <p className="detail-description">{product.description}</p>
            </div>

            <div className="detail-specs">
              <div className="spec-item">
                <span className="spec-label">Catégorie</span>
                <span className="spec-value">{product.category?.name || "—"}</span>
              </div>
              <div className="spec-item">
                <span className="spec-label">Prix</span>
                <span className="spec-value">{formatPriceFCFA(product.price)}</span>
              </div>
              <div className="spec-item">
                <span className="spec-label">Statut</span>
                <span className="spec-value">{product.isActive === false ? "Désactivé" : "Actif"}</span>
              </div>
            </div>

            <div className="detail-actions">
              <div className="qty-control">
                <label htmlFor="qty">Qté</label>
                <input
                  id="qty"
                  className="input input-compact"
                  type="number"
                  min="1"
                  max={stock || 1}
                  value={qty}
                  onChange={(e) => setQty(e.target.value)}
                  disabled={!inStock}
                />
              </div>
              <button type="button" className="btn btn-primary" onClick={handleAddToCart} disabled={!inStock}>
                Ajouter au panier
              </button>
              <Link to="/panier" className="btn btn-secondary">Voir le panier</Link>
              <Link to="/catalogue" className="btn btn-ghost">Continuer les achats</Link>
            </div>
            {addedMsg ? <p className="added-msg">{addedMsg}</p> : null}
          </div>
        </div>
      </div>
    </div>
  );
}
