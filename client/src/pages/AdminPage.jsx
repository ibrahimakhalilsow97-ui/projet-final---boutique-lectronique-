import { useEffect, useMemo, useState } from "react";
import StatusMessage from "../components/StatusMessage.jsx";
import { api, clearAuthToken, formatPriceFCFA, getAuthToken, setAuthToken } from "../services/api.js";

const ORDER_STATUSES = ["en_attente", "confirmee", "livree", "annulee"];

const emptyCategoryForm = { name: "", prefix: "" };
const emptyProductForm = {
  name: "",
  description: "",
  price: "",
  categoryId: "",
  reference: "",
  stock: "0",
  image: ""
};

export default function AdminPage() {
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [feedback, setFeedback] = useState({ type: "", message: "" });

  const [authUser, setAuthUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [loginForm, setLoginForm] = useState({
    email: "ibrahimakhalilsow97@gmail.com",
    password: ""
  });

  const [categoryForm, setCategoryForm] = useState(emptyCategoryForm);
  const [editingCategoryId, setEditingCategoryId] = useState(null);

  const [productForm, setProductForm] = useState(emptyProductForm);
  const [editingProductId, setEditingProductId] = useState(null);
  const [stockDrafts, setStockDrafts] = useState({});

  const activeCategories = useMemo(() => categories.filter((c) => c.isActive), [categories]);

  const handleApiError = (error, fallbackMessage) => {
    if (error?.status === 401 || error?.status === 403) {
      clearAuthToken();
      setAuthUser(null);
      setFeedback({ type: "error", message: "Session expirÃ©e ou authentification requise. Veuillez vous reconnecter." });
      return;
    }
    setFeedback({ type: "error", message: error?.message || fallbackMessage });
  };

  const loadData = async ({ silent = false } = {}) => {
    try {
      if (!silent) setLoading(true);
      const [categoriesRes, productsRes, ordersRes] = await Promise.all([
        api.getCategories({ includeInactive: "true" }),
        api.getProducts({ includeInactive: "true", limit: 100 }),
        api.getOrders()
      ]);
      setCategories(categoriesRes.categories || []);
      setProducts(productsRes.products || []);
      setOrders(ordersRes.orders || []);
    } catch (error) {
      handleApiError(error, "Erreur de chargement des donnÃ©es admin.");
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    let mounted = true;

    const bootstrap = async () => {
      try {
        const token = getAuthToken();
        if (!token) {
          if (mounted) setAuthUser(null);
          return;
        }

        const me = await api.me();
        if (!mounted) return;
        setAuthUser(me.user || null);
      } catch {
        clearAuthToken();
        if (mounted) setAuthUser(null);
      } finally {
        if (mounted) setAuthChecking(false);
      }
    };

    bootstrap();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!authChecking && authUser) {
      loadData();
    }
    if (!authChecking && !authUser) {
      setLoading(false);
    }
  }, [authChecking, authUser]);

  const onLogin = async (event) => {
    event.preventDefault();
    setBusy("login");
    setFeedback({ type: "", message: "" });
    try {
      const result = await api.login({
        email: loginForm.email.trim(),
        password: loginForm.password
      });
      setAuthToken(result.token);
      setAuthUser(result.user);
      setLoginForm((prev) => ({ ...prev, password: "" }));
      setFeedback({ type: "success", message: "Connexion admin rÃ©ussie." });
    } catch (error) {
      handleApiError(error, "Connexion impossible.");
    } finally {
      setBusy("");
    }
  };

  const onLogout = () => {
    clearAuthToken();
    setAuthUser(null);
    setProducts([]);
    setCategories([]);
    setOrders([]);
    setFeedback({ type: "info", message: "Vous Ãªtes dÃ©connectÃ©." });
  };

  const onOrderStatusChange = async (orderId, status) => {
    setBusy(`order-${orderId}`);
    setFeedback({ type: "", message: "" });
    try {
      await api.updateOrderStatus(orderId, status);
      setFeedback({ type: "success", message: "Statut de commande mis Ã  jour." });
      await loadData({ silent: true });
    } catch (error) {
      handleApiError(error, "Impossible de mettre Ã  jour la commande.");
    } finally {
      setBusy("");
    }
  };

  const resetCategoryForm = () => {
    setEditingCategoryId(null);
    setCategoryForm(emptyCategoryForm);
  };

  const resetProductForm = () => {
    setEditingProductId(null);
    setProductForm(emptyProductForm);
  };

  const onCategorySubmit = async (event) => {
    event.preventDefault();
    setBusy("category-save");
    setFeedback({ type: "", message: "" });
    try {
      const payload = {
        name: categoryForm.name.trim(),
        prefix: categoryForm.prefix.trim().toUpperCase()
      };
      if (editingCategoryId) {
        await api.updateCategory(editingCategoryId, payload);
        setFeedback({ type: "success", message: "CatÃ©gorie modifiÃ©e avec succÃ¨s." });
      } else {
        await api.createCategory(payload);
        setFeedback({ type: "success", message: "CatÃ©gorie crÃ©Ã©e avec succÃ¨s." });
      }
      resetCategoryForm();
      await loadData({ silent: true });
    } catch (error) {
      handleApiError(error, "Erreur lors de l'enregistrement de la catÃ©gorie.");
    } finally {
      setBusy("");
    }
  };

  const onEditCategory = (category) => {
    setEditingCategoryId(category._id);
    setCategoryForm({
      name: category.name || "",
      prefix: category.prefix || ""
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const onToggleCategory = async (category) => {
    setBusy(`category-toggle-${category._id}`);
    setFeedback({ type: "", message: "" });
    try {
      if (category.isActive) {
        await api.deleteCategory(category._id);
        setFeedback({ type: "success", message: "CatÃ©gorie dÃ©sactivÃ©e (soft-delete)." });
      } else {
        await api.updateCategory(category._id, { isActive: true });
        setFeedback({ type: "success", message: "CatÃ©gorie rÃ©activÃ©e." });
      }
      await loadData({ silent: true });
    } catch (error) {
      handleApiError(error, "Action impossible sur la catÃ©gorie.");
    } finally {
      setBusy("");
    }
  };

  const onProductSubmit = async (event) => {
    event.preventDefault();
    setBusy("product-save");
    setFeedback({ type: "", message: "" });

    try {
      if (editingProductId) {
        const payload = {
          name: productForm.name.trim(),
          description: productForm.description.trim(),
          price: Number(productForm.price),
          stock: Number(productForm.stock),
          image: productForm.image.trim()
        };
        await api.updateProduct(editingProductId, payload);
        setFeedback({ type: "success", message: "Produit modifiÃ© avec succÃ¨s (rÃ©fÃ©rence immuable)." });
      } else {
        const payload = {
          name: productForm.name.trim(),
          description: productForm.description.trim(),
          price: Number(productForm.price),
          categoryId: productForm.categoryId,
          reference: productForm.reference.trim(),
          stock: Number(productForm.stock),
          image: productForm.image.trim()
        };
        await api.createProduct(payload);
        setFeedback({ type: "success", message: "Produit crÃ©Ã© avec succÃ¨s." });
      }

      resetProductForm();
      await loadData({ silent: true });
    } catch (error) {
      handleApiError(error, "Erreur lors de l'enregistrement du produit.");
    } finally {
      setBusy("");
    }
  };

  const onEditProduct = (product) => {
    setEditingProductId(product._id);
    setProductForm({
      name: product.name || "",
      description: product.description || "",
      price: product.price ?? "",
      categoryId: product.category?._id || product.category || "",
      reference: product.reference || "",
      stock: product.stock ?? 0,
      image: product.image || ""
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const onToggleProduct = async (product) => {
    setBusy(`product-toggle-${product._id}`);
    setFeedback({ type: "", message: "" });
    try {
      if (product.isActive) {
        await api.deleteProduct(product._id);
        setFeedback({ type: "success", message: "Produit dÃ©sactivÃ© (soft-delete)." });
      } else {
        await api.updateProduct(product._id, { isActive: true });
        setFeedback({ type: "success", message: "Produit rÃ©activÃ©." });
      }
      await loadData({ silent: true });
    } catch (error) {
      handleApiError(error, "Action impossible sur le produit.");
    } finally {
      setBusy("");
    }
  };

  const onAdjustStock = async (product, direction) => {
    const rawValue = stockDrafts[product._id] ?? "1";
    const amount = Number.parseInt(rawValue, 10);
    if (!Number.isInteger(amount) || amount <= 0) {
      setFeedback({ type: "error", message: "Veuillez saisir une quantitÃ© entiÃ¨re positive pour ajuster le stock." });
      return;
    }

    const delta = direction === "in" ? amount : -amount;
    setBusy(`stock-${product._id}`);
    setFeedback({ type: "", message: "" });
    try {
      await api.adjustProductStock(product._id, delta);
      setFeedback({
        type: "success",
        message: `Stock ${direction === "in" ? "augmentÃ©" : "diminuÃ©"} de ${amount} pour ${product.name}.`
      });
      setStockDrafts((prev) => ({ ...prev, [product._id]: "1" }));
      await loadData({ silent: true });
    } catch (error) {
      handleApiError(error, "Erreur lors de l'ajustement du stock.");
    } finally {
      setBusy("");
    }
  };

  if (authChecking) {
    return (
      <div className="page admin-page">
        <div className="container page-block">
          <div className="loading-state">
            <div className="spinner" aria-hidden="true" />
            <p>VÃ©rification de la session admin...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!authUser) {
    return (
      <div className="page admin-page">
        <div className="container page-block">
          <div className="section-head admin-head">
            <div>
              <p className="eyebrow">Administration</p>
              <h1>Connexion administrateur</h1>
              <p className="section-subtitle">
                Connectez-vous pour gÃ©rer les catÃ©gories, les produits et le stock.
              </p>
            </div>
          </div>

          {feedback.message ? <StatusMessage type={feedback.type || "info"} message={feedback.message} /> : null}

          <section className="card-surface panel" style={{ maxWidth: 560 }}>
            <div className="panel-head">
              <div>
                <p className="panel-kicker">SÃ©curitÃ©</p>
                <h2>AccÃ¨s admin</h2>
              </div>
            </div>

            <form className="form-stack" onSubmit={onLogin}>
              <label className="field">
                <span>Email</span>
                <input
                  className="input"
                  type="email"
                  value={loginForm.email}
                  onChange={(e) => setLoginForm((p) => ({ ...p, email: e.target.value }))}
                  placeholder="admin@email.com"
                  required
                />
              </label>

              <label className="field">
                <span>Mot de passe</span>
                <input
                  className="input"
                  type="password"
                  value={loginForm.password}
                  onChange={(e) => setLoginForm((p) => ({ ...p, password: e.target.value }))}
                  placeholder="Votre mot de passe"
                  required
                />
              </label>

              <button type="submit" className="btn btn-primary" disabled={busy === "login"}>
                {busy === "login" ? "Connexion..." : "Se connecter"}
              </button>
            </form>
          </section>
        </div>
      </div>
    );
  }

  return (
    <div className="page admin-page">
      <div className="container page-block">
        <div className="section-head admin-head" style={{ display: "flex", justifyContent: "space-between", gap: "1rem", alignItems: "flex-start", flexWrap: "wrap" }}>
          <div>
            <p className="eyebrow">Administration</p>
            <h1>Gestion du catalogue</h1>
            <p className="section-subtitle">
              ConnectÃ© en tant que <strong>{authUser.email}</strong>. Les suppressions sont des dÃ©sactivations (soft-delete) et la rÃ©fÃ©rence produit est immuable.
            </p>
          </div>
          <button type="button" className="btn btn-ghost" onClick={onLogout}>Se dÃ©connecter</button>
        </div>

        {feedback.message ? <StatusMessage type={feedback.type || "info"} message={feedback.message} /> : null}

        <div className="admin-grid">
          <section className="card-surface panel">
            <div className="panel-head">
              <div>
                <p className="panel-kicker">CatÃ©gories</p>
                <h2>{editingCategoryId ? "Modifier une catÃ©gorie" : "CrÃ©er une catÃ©gorie"}</h2>
              </div>
              {editingCategoryId ? (
                <button type="button" className="btn btn-ghost btn-sm" onClick={resetCategoryForm}>
                  Annuler
                </button>
              ) : null}
            </div>

            <form className="form-stack" onSubmit={onCategorySubmit}>
              <label className="field">
                <span>Nom</span>
                <input
                  className="input"
                  value={categoryForm.name}
                  onChange={(e) => setCategoryForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="Ex: Smartphones"
                  required
                />
              </label>

              <label className="field">
                <span>PrÃ©fixe (2-5 caractÃ¨res)</span>
                <input
                  className="input"
                  value={categoryForm.prefix}
                  onChange={(e) => setCategoryForm((p) => ({ ...p, prefix: e.target.value.toUpperCase() }))}
                  placeholder="Ex: PHONE"
                  minLength={2}
                  maxLength={5}
                  required
                />
              </label>

              <button type="submit" className="btn btn-primary" disabled={busy === "category-save"}>
                {busy === "category-save" ? "Enregistrement..." : editingCategoryId ? "Mettre Ã  jour la catÃ©gorie" : "CrÃ©er la catÃ©gorie"}
              </button>
            </form>
          </section>

          <section className="card-surface panel">
            <div className="panel-head">
              <div>
                <p className="panel-kicker">Produits</p>
                <h2>{editingProductId ? "Modifier un produit" : "Ajouter un produit"}</h2>
              </div>
              {editingProductId ? (
                <button type="button" className="btn btn-ghost btn-sm" onClick={resetProductForm}>
                  Annuler
                </button>
              ) : null}
            </div>

            <form className="form-stack" onSubmit={onProductSubmit}>
              <div className="form-grid">
                <label className="field">
                  <span>Nom du produit</span>
                  <input
                    className="input"
                    value={productForm.name}
                    onChange={(e) => setProductForm((p) => ({ ...p, name: e.target.value }))}
                    placeholder="Ex: Samsung Galaxy A15"
                    required
                  />
                </label>

                <label className="field">
                  <span>CatÃ©gorie {editingProductId ? "(immuable Ã  la crÃ©ation)" : ""}</span>
                  <select
                    className="input"
                    value={productForm.categoryId}
                    onChange={(e) => setProductForm((p) => ({ ...p, categoryId: e.target.value }))}
                    disabled={Boolean(editingProductId)}
                    required={!editingProductId}
                  >
                    <option value="">{editingProductId ? "CatÃ©gorie existante conservÃ©e" : "SÃ©lectionner une catÃ©gorie"}</option>
                    {activeCategories.map((category) => (
                      <option key={category._id} value={category._id}>
                        {category.name} ({category.prefix})
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="field">
                <span>Description</span>
                <textarea
                  className="input textarea"
                  value={productForm.description}
                  onChange={(e) => setProductForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder="DÃ©crivez le produit..."
                  rows={4}
                  required
                />
              </label>

              <div className="form-grid">
                <label className="field">
                  <span>Prix (FCFA)</span>
                  <input
                    className="input"
                    type="number"
                    min="0"
                    step="1"
                    value={productForm.price}
                    onChange={(e) => setProductForm((p) => ({ ...p, price: e.target.value }))}
                    placeholder="Ex: 150000"
                    required
                  />
                </label>

                <label className="field">
                  <span>Stock</span>
                  <input
                    className="input"
                    type="number"
                    min="0"
                    step="1"
                    value={productForm.stock}
                    onChange={(e) => setProductForm((p) => ({ ...p, stock: e.target.value }))}
                    placeholder="Ex: 10"
                    required
                  />
                </label>
              </div>

              <div className="form-grid">
                <label className="field">
                  <span>RÃ©fÃ©rence {editingProductId ? "(immuable)" : "(optionnelle, auto si vide)"}</span>
                  <input
                    className="input"
                    value={productForm.reference}
                    onChange={(e) => setProductForm((p) => ({ ...p, reference: e.target.value.toUpperCase() }))}
                    placeholder="Ex: PHONE-001"
                    disabled={Boolean(editingProductId)}
                  />
                </label>

                <label className="field">
                  <span>Image (URL)</span>
                  <input
                    className="input"
                    type="url"
                    value={productForm.image}
                    onChange={(e) => setProductForm((p) => ({ ...p, image: e.target.value }))}
                    placeholder="https://..."
                  />
                </label>
              </div>

              <button type="submit" className="btn btn-primary" disabled={busy === "product-save"}>
                {busy === "product-save" ? "Enregistrement..." : editingProductId ? "Mettre Ã  jour le produit" : "CrÃ©er le produit"}
              </button>
            </form>
          </section>
        </div>

        {loading ? (
          <div className="loading-state">
            <div className="spinner" aria-hidden="true" />
            <p>Chargement des donnÃ©es admin...</p>
          </div>
        ) : (
          <div className="admin-lists">
            <section className="card-surface panel">
              <div className="panel-head">
                <div>
                  <p className="panel-kicker">Liste</p>
                  <h2>CatÃ©gories ({categories.length})</h2>
                </div>
              </div>

              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Nom</th>
                      <th>PrÃ©fixe</th>
                      <th>Dernier nÂ°</th>
                      <th>Statut</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {categories.length === 0 ? (
                      <tr>
                        <td colSpan="5" className="empty-cell">Aucune catÃ©gorie.</td>
                      </tr>
                    ) : (
                      categories.map((category) => (
                        <tr key={category._id}>
                          <td>
                            <div className="table-main">{category.name}</div>
                            <div className="table-sub">{category._id}</div>
                          </td>
                          <td><span className="mono-pill">{category.prefix}</span></td>
                          <td>{category.lastReferenceNumber ?? 0}</td>
                          <td>
                            <span className={`badge ${category.isActive ? "badge-success" : "badge-muted"}`}>
                              {category.isActive ? "Active" : "DÃ©sactivÃ©e"}
                            </span>
                          </td>
                          <td>
                            <div className="table-actions">
                              <button type="button" className="btn btn-secondary btn-sm" onClick={() => onEditCategory(category)}>
                                Modifier
                              </button>
                              <button
                                type="button"
                                className={`btn btn-sm ${category.isActive ? "btn-danger-soft" : "btn-ghost"}`}
                                onClick={() => onToggleCategory(category)}
                                disabled={busy === `category-toggle-${category._id}`}
                              >
                                {busy === `category-toggle-${category._id}` ? "..." : category.isActive ? "DÃ©sactiver" : "RÃ©activer"}
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="card-surface panel">
              <div className="panel-head">
                <div>
                  <p className="panel-kicker">Liste</p>
                  <h2>Produits ({products.length})</h2>
                </div>
              </div>

              <div className="table-wrap">
                <table className="data-table products-table">
                  <thead>
                    <tr>
                      <th>Produit</th>
                      <th>CatÃ©gorie</th>
                      <th>Prix</th>
                      <th>Stock</th>
                      <th>Statut</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {products.length === 0 ? (
                      <tr>
                        <td colSpan="6" className="empty-cell">Aucun produit.</td>
                      </tr>
                    ) : (
                      products.map((product) => (
                        <tr key={product._id}>
                          <td>
                            <div className="product-cell">
                              <div className="product-cell-thumb">
                                {product.image ? <img src={product.image} alt={product.name} /> : <span>ðŸ“¦</span>}
                              </div>
                              <div>
                                <div className="table-main">{product.name}</div>
                                <div className="table-sub">{product.reference || "Sans rÃ©fÃ©rence"}</div>
                              </div>
                            </div>
                          </td>
                          <td>{product.category?.name || "â€”"}</td>
                          <td>{formatPriceFCFA(product.price)}</td>
                          <td>
                            <div className="stock-cell">
                              <span className="stock-value">{product.stock ?? 0}</span>
                              <div className="stock-adjust">
                                <input
                                  className="input input-compact"
                                  type="number"
                                  min="1"
                                  step="1"
                                  value={stockDrafts[product._id] ?? "1"}
                                  onChange={(e) => setStockDrafts((prev) => ({ ...prev, [product._id]: e.target.value }))}
                                  aria-label={`QuantitÃ© ajustement stock ${product.name}`}
                                />
                                <button
                                  type="button"
                                  className="btn btn-ghost btn-xs"
                                  onClick={() => onAdjustStock(product, "in")}
                                  disabled={busy === `stock-${product._id}` || !product.isActive}
                                >
                                  + EntrÃ©e
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-ghost btn-xs"
                                  onClick={() => onAdjustStock(product, "out")}
                                  disabled={busy === `stock-${product._id}` || !product.isActive}
                                >
                                  - Sortie
                                </button>
                              </div>
                            </div>
                          </td>
                          <td>
                            <span className={`badge ${product.isActive ? "badge-success" : "badge-muted"}`}>
                              {product.isActive ? "Actif" : "DÃ©sactivÃ©"}
                            </span>
                          </td>
                          <td>
                            <div className="table-actions table-actions-stack">
                              <button type="button" className="btn btn-secondary btn-sm" onClick={() => onEditProduct(product)}>
                                Modifier
                              </button>
                              <button
                                type="button"
                                className={`btn btn-sm ${product.isActive ? "btn-danger-soft" : "btn-ghost"}`}
                                onClick={() => onToggleProduct(product)}
                                disabled={busy === `product-toggle-${product._id}`}
                              >
                                {busy === `product-toggle-${product._id}` ? "..." : product.isActive ? "DÃ©sactiver" : "RÃ©activer"}
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
              <p className="panel-note">
                Astuce : utilise “+ Entrée / - Sortie” pour un ajustement de stock atomique (API <code>/stock</code>). Le bouton “Modifier” enregistre les champs du formulaire (stock en valeur absolue).
              </p>
            </section>

            <section className="card-surface panel">
              <div className="panel-head">
                <div>
                  <p className="panel-kicker">Commandes</p>
                  <h2>Commandes ({orders.length})</h2>
                </div>
              </div>

              <div className="table-wrap">
                <table className="data-table orders-table">
                  <thead>
                    <tr>
                      <th>Client</th>
                      <th>Articles</th>
                      <th>Total</th>
                      <th>Statut</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.length === 0 ? (
                      <tr>
                        <td colSpan="5" className="empty-cell">Aucune commande.</td>
                      </tr>
                    ) : (
                      orders.map((order) => (
                        <tr key={order._id}>
                          <td>
                            <div className="table-main">{order.customerName}</div>
                            <div className="table-sub">{order.phone}</div>
                            <div className="table-sub">{order.address}</div>
                          </td>
                          <td>
                            <div className="order-items-mini">
                              {(order.items || []).map((item, idx) => (
                                <div key={`${order._id}-${idx}`} className="table-sub">
                                  {item.name} x{item.quantity}
                                </div>
                              ))}
                            </div>
                          </td>
                          <td>{formatPriceFCFA(order.totalAmount)}</td>
                          <td>
                            <select
                              className="input input-compact status-select"
                              value={order.status}
                              onChange={(e) => onOrderStatusChange(order._id, e.target.value)}
                              disabled={busy === `order-${order._id}`}
                            >
                              {ORDER_STATUSES.map((status) => (
                                <option key={status} value={status}>{status}</option>
                              ))}
                            </select>
                          </td>
                          <td>{new Date(order.createdAt).toLocaleString("fr-FR")}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}



