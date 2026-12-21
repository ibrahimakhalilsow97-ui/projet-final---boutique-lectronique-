import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import ProductCard from "../../components/product/ProductCard.jsx";
import StatusMessage from "../../components/ui/StatusMessage.jsx";
import { productService } from "../../services/productService.js";
import { categoryService } from "../../services/categoryService.js";

export default function HomePage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setLoading(true);
        const [productsRes, categoriesRes] = await Promise.all([
          productService.getProducts({ limit: 8, inStock: "true" }),
          categoryService.getCategories()
        ]);
        if (!mounted) return;
        setProducts(productsRes.products || []);
        setCategories(categoriesRes.categories || []);
      } catch (err) {
        if (mounted) setError(err.message || "Impossible de charger la page d'accueil.");
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, []);

  return (
    <div className="page">
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-copy">
            <p className="eyebrow">Electronik 3.0 • Dakar</p>
            <h1 className="hero-title">
              La technologie qui simplifie
              <span className="hero-title-accent"> votre quotidien.</span>
            </h1>
            <p className="hero-text">
              Découvrez une boutique électronique moderne à Dakar (Grand Yoff) : smartphones, ordinateurs,
              audio et accessoires. Commandez facilement et suivez votre commande en ligne.
            </p>
            <div className="hero-actions">
              <Link to="/catalogue" className="btn btn-primary">Explorer le catalogue</Link>
              <Link to="/suivi-commande" className="btn btn-ghost">Suivre une commande</Link>
            </div>
            <div className="hero-stats">
              <div className="stat-item"><strong>{products.length}</strong><span>Produits en avant</span></div>
              <div className="stat-item"><strong>{categories.length}</strong><span>Catégories</span></div>
              <div className="stat-item"><strong>77 125 21 12</strong><span>Support client</span></div>
            </div>
          </div>
          <div className="hero-panel">
            <div className="hero-panel-card">
              <p className="panel-label">Pourquoi Electronik 3.0</p>
              <h2>Une expérience simple, claire et fiable</h2>
              <ul className="hero-feature-list">
                <li><span className="feature-dot" />Catalogue clair avec recherche et filtres</li>
                <li><span className="feature-dot" />Commande sans création de compte</li>
                <li><span className="feature-dot" />Paiement à la livraison / Wave / Orange Money</li>
                <li><span className="feature-dot" />Suivi de commande en ligne</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="catalog-section">
        <div className="container">
          <div className="section-head section-head-row">
            <div>
              <p className="eyebrow">Sélection</p>
              <h2>Produits populaires</h2>
              <p className="section-subtitle">Des produits disponibles, avec prix en FCFA et stock visible.</p>
            </div>
            <Link to="/catalogue" className="btn btn-secondary">Voir tout le catalogue</Link>
          </div>

          {error ? <StatusMessage type="error" title="Erreur" message={error} /> : null}

          {loading ? (
            <div className="loading-state"><div className="spinner" aria-hidden="true" /><p>Chargement...</p></div>
          ) : products.length === 0 ? (
            <div className="empty-state">
              <h3>Aucun produit disponible pour le moment</h3>
              <p>Revenez bientôt ou contactez la boutique.</p>
            </div>
          ) : (
            <div className="products-grid">
              {products.map((product) => <ProductCard key={product._id} product={product} />)}
            </div>
          )}
        </div>
      </section>

      <section className="catalog-section pt-0">
        <div className="container">
          <div className="card-surface panel">
            <div className="panel-head">
              <div>
                <p className="panel-kicker">Catégories</p>
                <h2>Choisissez votre univers</h2>
              </div>
            </div>
            <div className="category-chips">
              {categories.map((category) => (
                <Link key={category._id} to={`/catalogue?category=${category._id}`} className="category-chip">
                  <span>{category.name}</span>
                  <small>{category.prefix}</small>
                </Link>
              ))}
              {categories.length === 0 && !loading ? <p className="muted">Aucune catégorie active.</p> : null}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
