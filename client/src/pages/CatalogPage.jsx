import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import ProductCard from "../components/ProductCard.jsx";
import StatusMessage from "../components/StatusMessage.jsx";
import { api } from "../services/api.js";

export default function CatalogPage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [filters, setFilters] = useState({
    search: "",
    category: "",
    inStock: "all",
    sort: "newest"
  });

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        setLoading(true);
        setError("");
        const [productsRes, categoriesRes] = await Promise.all([
          api.getProducts({ limit: 100 }),
          api.getCategories()
        ]);
        if (!mounted) return;
        setProducts(productsRes.products || []);
        setCategories(categoriesRes.categories || []);
      } catch (err) {
        if (!mounted) return;
        setError(err.message || "Impossible de charger le catalogue.");
      } finally {
        if (mounted) setLoading(false);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, []);

  const filteredProducts = useMemo(() => {
    let list = [...products];

    if (filters.search) {
      const q = filters.search.toLowerCase();
      list = list.filter((p) => {
        const name = p.name?.toLowerCase() || "";
        const description = p.description?.toLowerCase() || "";
        const reference = p.reference?.toLowerCase() || "";
        return name.includes(q) || description.includes(q) || reference.includes(q);
      });
    }

    if (filters.category) {
      list = list.filter((p) => (p.category?._id || p.category) === filters.category);
    }

    if (filters.inStock === "in") {
      list = list.filter((p) => (p.stock || 0) > 0);
    } else if (filters.inStock === "out") {
      list = list.filter((p) => (p.stock || 0) <= 0);
    }

    if (filters.sort === "priceAsc") list.sort((a, b) => (a.price || 0) - (b.price || 0));
    if (filters.sort === "priceDesc") list.sort((a, b) => (b.price || 0) - (a.price || 0));
    if (filters.sort === "name") list.sort((a, b) => (a.name || "").localeCompare(b.name || "", "fr"));

    return list;
  }, [products, filters]);

  const onSubmitSearch = (event) => {
    event.preventDefault();
    setFilters((prev) => ({ ...prev, search: searchInput.trim() }));
  };

  const resetFilters = () => {
    setSearchInput("");
    setFilters({ search: "", category: "", inStock: "all", sort: "newest" });
  };

  return (
    <div className="page catalog-page">
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-copy">
            <p className="eyebrow">Electronik 3.0 • Boutique tech</p>
            <h1 className="hero-title">
              La technologie fiable,
              <span className="hero-title-accent"> au bon prix.</span>
            </h1>
            <p className="hero-text">
              Découvrez une sélection de produits électroniques pensés pour le quotidien : smartphones,
              ordinateurs, audio et accessoires. Qualité, clarté et service.
            </p>
            <div className="hero-actions">
              <a href="#catalogue" className="btn btn-primary">Voir le catalogue</a>
              <Link to="/admin" className="btn btn-ghost">Espace admin</Link>
            </div>
            <div className="hero-stats">
              <div className="stat-item">
                <strong>{products.length}</strong>
                <span>Produits</span>
              </div>
              <div className="stat-item">
                <strong>{categories.length}</strong>
                <span>Catégories</span>
              </div>
              <div className="stat-item">
                <strong>FCFA</strong>
                <span>Prix clairs</span>
              </div>
            </div>
          </div>

          <div className="hero-panel">
            <div className="hero-panel-card">
              <p className="panel-label">Sélection Electronik</p>
              <h2>Des essentiels tech pour chaque besoin</h2>
              <ul className="hero-feature-list">
                <li><span className="feature-dot" />Catalogue clair et organisé</li>
                <li><span className="feature-dot" />Stock visible en temps réel</li>
                <li><span className="feature-dot" />Gestion simple côté administration</li>
              </ul>
              <div className="hero-panel-note">
                <span className="note-icon">⚡</span>
                <p>Une base solide pour faire évoluer la boutique (commandes, paiement, sécurité).</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="catalog-section" id="catalogue">
        <div className="container">
          <div className="section-head">
            <div>
              <p className="eyebrow">Catalogue</p>
              <h2>Nos produits électroniques</h2>
              <p className="section-subtitle">Filtrez rapidement et trouvez le produit adapté à votre besoin.</p>
            </div>
          </div>

          <div className="catalog-toolbar">
            <form className="search-bar" onSubmit={onSubmitSearch}>
              <label className="sr-only" htmlFor="search">Rechercher un produit</label>
              <input
                id="search"
                type="search"
                className="input"
                placeholder="Rechercher (nom, référence, description)..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
              <button type="submit" className="btn btn-primary">Rechercher</button>
            </form>

            <div className="filters-grid">
              <label className="field">
                <span>Catégorie</span>
                <select
                  className="input"
                  value={filters.category}
                  onChange={(e) => setFilters((p) => ({ ...p, category: e.target.value }))}
                >
                  <option value="">Toutes les catégories</option>
                  {categories.map((category) => (
                    <option key={category._id} value={category._id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="field">
                <span>Disponibilité</span>
                <select
                  className="input"
                  value={filters.inStock}
                  onChange={(e) => setFilters((p) => ({ ...p, inStock: e.target.value }))}
                >
                  <option value="all">Tous</option>
                  <option value="in">En stock</option>
                  <option value="out">Rupture</option>
                </select>
              </label>

              <label className="field">
                <span>Trier par</span>
                <select
                  className="input"
                  value={filters.sort}
                  onChange={(e) => setFilters((p) => ({ ...p, sort: e.target.value }))}
                >
                  <option value="newest">Plus récents</option>
                  <option value="priceAsc">Prix croissant</option>
                  <option value="priceDesc">Prix décroissant</option>
                  <option value="name">Nom (A-Z)</option>
                </select>
              </label>

              <div className="field field-actions">
                <span>&nbsp;</span>
                <button type="button" className="btn btn-ghost btn-block" onClick={resetFilters}>
                  Réinitialiser
                </button>
              </div>
            </div>
          </div>

          {error ? <StatusMessage type="error" title="Erreur de chargement" message={error} /> : null}

          {loading ? (
            <div className="loading-state">
              <div className="spinner" aria-hidden="true" />
              <p>Chargement du catalogue...</p>
            </div>
          ) : (
            <>
              <div className="results-bar">
                <p>
                  <strong>{filteredProducts.length}</strong> produit{filteredProducts.length > 1 ? "s" : ""} affiché{filteredProducts.length > 1 ? "s" : ""}
                </p>
                {filters.search ? <p className="muted">Recherche : “{filters.search}”</p> : <span />}
              </div>

              {filteredProducts.length === 0 ? (
                <div className="empty-state">
                  <p className="empty-icon">🔎</p>
                  <h3>Aucun produit trouvé</h3>
                  <p>Essayez de modifier vos filtres ou votre recherche.</p>
                  <button type="button" className="btn btn-secondary" onClick={resetFilters}>
                    Effacer les filtres
                  </button>
                </div>
              ) : (
                <div className="products-grid">
                  {filteredProducts.map((product) => (
                    <ProductCard key={product._id} product={product} />
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </div>
  );
}
