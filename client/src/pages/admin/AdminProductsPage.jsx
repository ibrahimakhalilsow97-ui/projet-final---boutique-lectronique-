import { useEffect, useMemo, useState } from "react";
import StatusMessage from "../../components/ui/StatusMessage.jsx";
import { categoryService } from "../../services/categoryService.js";
import { productService } from "../../services/productService.js";
import { formatPriceFCFA } from "../../utils/format.js";

const emptyProductForm = {
  name: "",
  description: "",
  price: "",
  categoryId: "",
  reference: "",
  stock: "0",
  image: ""
};

export default function AdminProductsPage() {
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [feedback, setFeedback] = useState({ type: "", message: "" });
  const [productForm, setProductForm] = useState(emptyProductForm);
  const [editingProductId, setEditingProductId] = useState(null);
  const [stockDrafts, setStockDrafts] = useState({});

  const activeCategories = useMemo(() => categories.filter((c) => c.isActive), [categories]);

  const loadData = async ({ silent = false } = {}) => {
    try {
      if (!silent) setLoading(true);
      const [categoriesRes, productsRes] = await Promise.all([
        categoryService.getCategories({ includeInactive: "true" }),
        productService.getProducts({ includeInactive: "true", limit: 100 })
      ]);
      setCategories(categoriesRes.categories || []);
      setProducts(productsRes.products || []);
    } catch (error) {
      setFeedback({ type: "error", message: error.message || "Erreur de chargement des produits." });
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const resetProductForm = () => {
    setEditingProductId(null);
    setProductForm(emptyProductForm);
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
        await productService.updateProduct(editingProductId, payload);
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
        await productService.createProduct(payload);
        setFeedback({ type: "success", message: "Produit crÃ©Ã© avec succÃ¨s." });
      }
      resetProductForm();
      await loadData({ silent: true });
    } catch (error) {
      setFeedback({ type: "error", message: error.message || "Erreur lors de l'enregistrement du produit." });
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
        await productService.deleteProduct(product._id);
        setFeedback({ type: "success", message: "Produit dÃ©sactivÃ© (soft-delete)." });
      } else {
        await productService.updateProduct(product._id, { isActive: true });
        setFeedback({ type: "success", message: "Produit rÃ©activÃ©." });
      }
      await loadData({ silent: true });
    } catch (error) {
      setFeedback({ type: "error", message: error.message || "Action impossible sur le produit." });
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
      await productService.adjustProductStock(product._id, delta);
      setFeedback({ type: "success", message: `Stock ${direction === "in" ? "augmenté" : "diminué"} de ${amount} pour ${product.name}.` });
      setStockDrafts((prev) => ({ ...prev, [product._id]: "1" }));
      await loadData({ silent: true });
    } catch (error) {
      setFeedback({ type: "error", message: error.message || "Erreur lors de l'ajustement du stock." });
    } finally {
      setBusy("");
    }
  };

  return (
    <div className="page-block">
      <div className="section-head">
        <div>
          <p className="eyebrow">Administration</p>
          <h1>Produits & stock</h1>
          <p className="section-subtitle">CrÃ©er, modifier, dÃ©sactiver les produits et ajuster le stock (rÃ©fÃ©rence immuable).</p>
        </div>
      </div>

      {feedback.message ? <StatusMessage type={feedback.type || "info"} message={feedback.message} /> : null}

      <div className="admin-grid">
        <section className="card-surface panel">
          <div className="panel-head">
            <div>
              <p className="panel-kicker">Produit</p>
              <h2>{editingProductId ? "Modifier un produit" : "Ajouter un produit"}</h2>
            </div>
            {editingProductId ? <button type="button" className="btn btn-ghost btn-sm" onClick={resetProductForm}>Annuler</button> : null}
          </div>

          <form className="form-stack" onSubmit={onProductSubmit}>
            <div className="form-grid">
              <label className="field">
                <span>Nom du produit</span>
                <input className="input" value={productForm.name} onChange={(e) => setProductForm((p) => ({ ...p, name: e.target.value }))} placeholder="Ex: Samsung Galaxy A15" required />
              </label>
              <label className="field">
                <span>CatÃ©gorie {editingProductId ? "(immuable)" : ""}</span>
                <select className="input" value={productForm.categoryId} onChange={(e) => setProductForm((p) => ({ ...p, categoryId: e.target.value }))} disabled={Boolean(editingProductId)} required={!editingProductId}>
                  <option value="">{editingProductId ? "CatÃ©gorie existante conservÃ©e" : "SÃ©lectionner une catÃ©gorie"}</option>
                  {activeCategories.map((category) => (
                    <option key={category._id} value={category._id}>{category.name} ({category.prefix})</option>
                  ))}
                </select>
              </label>
            </div>

            <label className="field">
              <span>Description</span>
              <textarea className="input textarea" value={productForm.description} onChange={(e) => setProductForm((p) => ({ ...p, description: e.target.value }))} rows={4} required />
            </label>

            <div className="form-grid">
              <label className="field">
                <span>Prix (FCFA)</span>
                <input className="input" type="number" min="0" step="1" value={productForm.price} onChange={(e) => setProductForm((p) => ({ ...p, price: e.target.value }))} required />
              </label>
              <label className="field">
                <span>Stock</span>
                <input className="input" type="number" min="0" step="1" value={productForm.stock} onChange={(e) => setProductForm((p) => ({ ...p, stock: e.target.value }))} required />
              </label>
            </div>

            <div className="form-grid">
              <label className="field">
                <span>RÃ©fÃ©rence {editingProductId ? "(immuable)" : "(optionnelle, auto si vide)"}</span>
                <input className="input" value={productForm.reference} onChange={(e) => setProductForm((p) => ({ ...p, reference: e.target.value.toUpperCase() }))} placeholder="Ex: PHONE-001" disabled={Boolean(editingProductId)} />
              </label>
              <label className="field">
                <span>Image (URL)</span>
                <input className="input" type="url" value={productForm.image} onChange={(e) => setProductForm((p) => ({ ...p, image: e.target.value }))} placeholder="https://..." />
              </label>
            </div>

            <button type="submit" className="btn btn-primary" disabled={busy === "product-save"}>
              {busy === "product-save" ? "Enregistrement..." : editingProductId ? "Mettre Ã  jour le produit" : "CrÃ©er le produit"}
            </button>
          </form>
        </section>

        <section className="card-surface panel">
          <div className="panel-head">
            <div>
              <p className="panel-kicker">AperÃ§u</p>
              <h2>RÃ©sumÃ© stock</h2>
            </div>
          </div>
          <div className="stats-grid" style={{ gridTemplateColumns: "repeat(2, minmax(0,1fr))" }}>
            <div className="stat-card card-surface" style={{ boxShadow: "none" }}><p className="stat-label">Produits</p><p className="stat-value">{products.length}</p></div>
            <div className="stat-card card-surface" style={{ boxShadow: "none" }}><p className="stat-label">Actifs</p><p className="stat-value">{products.filter((p) => p.isActive).length}</p></div>
            <div className="stat-card card-surface" style={{ boxShadow: "none" }}><p className="stat-label">Ruptures</p><p className="stat-value">{products.filter((p) => p.isActive && (p.stock ?? 0) <= 0).length}</p></div>
            <div className="stat-card card-surface" style={{ boxShadow: "none" }}><p className="stat-label">Stock faible</p><p className="stat-value">{products.filter((p) => p.isActive && (p.stock ?? 0) > 0 && (p.stock ?? 0) <= 5).length}</p></div>
          </div>
          <p className="panel-note">Utilisez <code>+ EntrÃ©e / - Sortie</code> pour un ajustement atomique. Le champ stock du formulaire enregistre une valeur absolue.</p>
        </section>
      </div>

      {loading ? (
        <div className="loading-state"><div className="spinner" aria-hidden="true" /><p>Chargement des produits...</p></div>
      ) : (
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
                  <tr><td colSpan="6" className="empty-cell">Aucun produit.</td></tr>
                ) : products.map((product) => (
                  <tr key={product._id}>
                    <td>
                      <div className="product-cell">
                        <div className="product-cell-thumb">{product.image ? <img src={product.image} alt={product.name} /> : <span>ðŸ“¦</span>}</div>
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
                          <input className="input input-compact" type="number" min="1" step="1" value={stockDrafts[product._id] ?? "1"} onChange={(e) => setStockDrafts((prev) => ({ ...prev, [product._id]: e.target.value }))} aria-label={`QuantitÃ© ajustement stock ${product.name}`} />
                          <button type="button" className="btn btn-ghost btn-xs" onClick={() => onAdjustStock(product, "in")} disabled={busy === `stock-${product._id}` || !product.isActive}>+ EntrÃ©e</button>
                          <button type="button" className="btn btn-ghost btn-xs" onClick={() => onAdjustStock(product, "out")} disabled={busy === `stock-${product._id}` || !product.isActive}>- Sortie</button>
                        </div>
                      </div>
                    </td>
                    <td><span className={`badge ${product.isActive ? "badge-success" : "badge-muted"}`}>{product.isActive ? "Actif" : "DÃ©sactivÃ©"}</span></td>
                    <td>
                      <div className="table-actions table-actions-stack">
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => onEditProduct(product)}>Modifier</button>
                        <button type="button" className={`btn btn-sm ${product.isActive ? "btn-danger-soft" : "btn-ghost"}`} onClick={() => onToggleProduct(product)} disabled={busy === `product-toggle-${product._id}`}>
                          {busy === `product-toggle-${product._id}` ? "..." : product.isActive ? "DÃ©sactiver" : "RÃ©activer"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}

