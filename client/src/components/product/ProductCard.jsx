import { Link } from "react-router-dom";
import { useCart } from "../../context/CartContext.jsx";
import { formatPriceFCFA } from "../../utils/format.js";

function getStockBadge(stock = 0, isActive = true) {
  if (!isActive) return { label: "Désactivé", className: "badge-muted" };
  if (stock <= 0) return { label: "Rupture", className: "badge-danger" };
  if (stock <= 5) return { label: "Stock faible", className: "badge-warning" };
  return { label: "En stock", className: "badge-success" };
}

export default function ProductCard({ product }) {
  const { addItem } = useCart();
  const stockBadge = getStockBadge(product.stock, product.isActive);
  const categoryName = product.category?.name || "Sans catégorie";
  const image = product.image || "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=900&q=80";
  const canBuy = product.isActive !== false && (product.stock ?? 0) > 0;

  return (
    <article className="product-card">
      <Link to={`/produits/${product._id}`} className="product-image-link" aria-label={`Voir ${product.name}`}>
        <div className="product-image-wrap">
          <img src={image} alt={product.name} className="product-image" loading="lazy" />
          <span className={`badge stock-badge ${stockBadge.className}`}>{stockBadge.label}</span>
        </div>
      </Link>

      <div className="product-card-body">
        <div className="product-meta-row">
          <span className="category-pill">{categoryName}</span>
          <span className="product-ref">{product.reference || "Réf. en attente"}</span>
        </div>

        <h3 className="product-title">
          <Link to={`/produits/${product._id}`}>{product.name}</Link>
        </h3>

        <p className="product-description">
          {product.description?.length > 95 ? `${product.description.slice(0, 95)}...` : product.description}
        </p>

        <div className="product-card-footer">
          <div>
            <p className="product-price">{formatPriceFCFA(product.price)}</p>
            <p className="product-stock">Stock: {product.stock ?? 0}</p>
          </div>
          <div className="card-actions">
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => addItem(product, 1)}
              disabled={!canBuy}
            >
              Ajouter
            </button>
            <Link to={`/produits/${product._id}`} className="btn btn-secondary btn-sm">
              Détail
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
