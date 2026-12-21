import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import ProductCard from "../../components/product/ProductCard.jsx";
import StatusMessage from "../../components/ui/StatusMessage.jsx";
import { categoryService } from "../../services/categoryService.js";
import { productService } from "../../services/productService.js";

export default function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchInput, setSearchInput] = useState(searchParams.get("search") || "");
  const [filters, setFilters] = useState({
    search: searchParams.get("search") || "",
    category: searchParams.get("category") || "",
    inStock: searchParams.get("inStock") || "all",
    sort: searchParams.get("sort") || "newest"
  });

  useEffect(() => {
    setSearchInput(searchParams.get("search") || "");
    setFilters({
      search: searchParams.get("search") || "",
      category: searchParams.get("category") || "",
      inStock: searchParams.get("inStock") || "all",
      sort: searchParams.get("sort") || "newest"
    });
  }, [searchParams]);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        setLoading(true);
        setError("");
        const [productsRes, categoriesRes] = await Promise.all([
          productService.getProducts({ limit: 100 }),
          categoryService.getCategories()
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
    return () => { mounted = false; };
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

  const syncParams = (next) => {
    const params = new URLSearchParams();
    if (next.search) params.set("search", next.search);
    if (next.category) params.set("category", next.category);
    if (next.inStock && next.inStock !== "all") params.set("inStock", next.inStock);
    if (next.sort && next.sort !== "newest") params.set("sort", next.sort);
    setSearchParams(params);
  };

  const onSubmitSearch = (event) => {
    event.preventDefault();
    const next = { ...filters, search: searchInput.trim() };
    setFilters(next);
    syncParams(next);
  };

  const updateFilter = (patch) => {
    const next = { ...filters, ...patch };
    setFilters(next);
    syncParams(next);
  };

  const resetFilters = () => {
    setSearchInput("");
    const next = { search: "", category: "", inStock: "all", sort: "newest" };
    setFilters(next);
    setSearchParams(new URLSearchParams());
  };

  return (
    <div className="page catalog-page">
      <section className="catalog-section">
        <div className="container">
          <div className="section-head section-head-row">
            <div>
              <p className="eyebrow">Catalogue</p>
              <h1>Nos produits électroniques</h1>
              <p className="section-subtitle">Recherchez, filtrez par catégorie et ajoutez vos produits au panier.</p>
            </div>
            <Link to="/panier" className="btn btn-secondary">Voir le panier</Link>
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
                <select className="input" value={filters.category} onChange={(e) => updateFilter({ category: e.target.value })}>
                  <option value="">Toutes les catégories</option>
                  {categories.map((category) => (
                    <option key={category._id} value={category._id}>{category.name}</option>
                  ))}
                </select>
              </label>

              <label className="field">
                <span>Disponibilité</span>
                <select className="input" value={filters.inStock} onChange={(e) => updateFilter({ inStock: e.target.value })}>
                  <option value="all">Tous</option>
                  <option value="in">En stock</option>
                  <option value="out">Rupture</option>
                </select>
              </label>

              <label className="field">
                <span>Trier par</span>
                <select className="input" value={filters.sort} onChange={(e) => updateFilter({ sort: e.target.value })}>
                  <option value="newest">Plus récents</option>
                  <option value="priceAsc">Prix croissant</option>
                  <option value="priceDesc">Prix décroissant</option>
                  <option value="name">Nom (A-Z)</option>
                </select>
              </label>

              <div className="field field-actions">
                <span>&nbsp;</span>
                <button type="button" className="btn btn-ghost btn-block" onClick={resetFilters}>Réinitialiser</button>
              </div>
            </div>
          </div>

          {error ? <StatusMessage type="error" title="Erreur de chargement" message={error} /> : null}

          {loading ? (
            <div className="loading-state"><div className="spinner" aria-hidden="true" /><p>Chargement du catalogue...</p></div>
          ) : (
            <>
              <div className="results-bar">
                <p><strong>{filteredProducts.length}</strong> produit{filteredProducts.length > 1 ? "s" : ""} affiché{filteredProducts.length > 1 ? "s" : ""}</p>
                {filters.search ? <p className="muted">Recherche : "{filters.search}"</p> : <span />}
              </div>

              {filteredProducts.length === 0 ? (
                <div className="empty-state">
                  <p className="empty-icon">🔎</p>
                  <h3>Aucun produit trouvé</h3>
                  <p>Essayez de modifier vos filtres ou votre recherche.</p>
                  <button type="button" className="btn btn-secondary" onClick={resetFilters}>Effacer les filtres</button>
                </div>
              ) : (
                <div className="products-grid">
                  {filteredProducts.map((product) => <ProductCard key={product._id} product={product} />)}
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </div>
  );
}
