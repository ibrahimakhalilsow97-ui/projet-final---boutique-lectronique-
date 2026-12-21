import { useEffect, useState } from "react";
import StatusMessage from "../../components/ui/StatusMessage.jsx";
import { categoryService } from "../../services/categoryService.js";

const emptyCategoryForm = { name: "", prefix: "" };

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [feedback, setFeedback] = useState({ type: "", message: "" });
  const [categoryForm, setCategoryForm] = useState(emptyCategoryForm);
  const [editingCategoryId, setEditingCategoryId] = useState(null);

  const loadData = async ({ silent = false } = {}) => {
    try {
      if (!silent) setLoading(true);
      const result = await categoryService.getCategories({ includeInactive: "true" });
      setCategories(result.categories || []);
    } catch (error) {
      setFeedback({ type: "error", message: error.message || "Erreur de chargement des catégories." });
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const resetCategoryForm = () => {
    setEditingCategoryId(null);
    setCategoryForm(emptyCategoryForm);
  };

  const onCategorySubmit = async (event) => {
    event.preventDefault();
    setBusy("category-save");
    setFeedback({ type: "", message: "" });
    try {
      const payload = { name: categoryForm.name.trim(), prefix: categoryForm.prefix.trim().toUpperCase() };
      if (editingCategoryId) {
        await categoryService.updateCategory(editingCategoryId, payload);
        setFeedback({ type: "success", message: "Catégorie modifiée avec succès." });
      } else {
        await categoryService.createCategory(payload);
        setFeedback({ type: "success", message: "Catégorie créée avec succès." });
      }
      resetCategoryForm();
      await loadData({ silent: true });
    } catch (error) {
      setFeedback({ type: "error", message: error.message || "Erreur lors de l'enregistrement de la catégorie." });
    } finally {
      setBusy("");
    }
  };

  const onEditCategory = (category) => {
    setEditingCategoryId(category._id);
    setCategoryForm({ name: category.name || "", prefix: category.prefix || "" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const onToggleCategory = async (category) => {
    setBusy(`category-toggle-${category._id}`);
    setFeedback({ type: "", message: "" });
    try {
      if (category.isActive) {
        await categoryService.deleteCategory(category._id);
        setFeedback({ type: "success", message: "Catégorie désactivée (soft-delete)." });
      } else {
        await categoryService.updateCategory(category._id, { isActive: true });
        setFeedback({ type: "success", message: "Catégorie réactivée." });
      }
      await loadData({ silent: true });
    } catch (error) {
      setFeedback({ type: "error", message: error.message || "Action impossible sur la catégorie." });
    } finally {
      setBusy("");
    }
  };

  return (
    <div className="page-block">
      <div className="section-head">
        <div>
          <p className="eyebrow">Administration</p>
          <h1>Catégories</h1>
          <p className="section-subtitle">Gestion des catégories et préfixes de référence (les catégories existantes ne sont pas supprimées physiquement).</p>
        </div>
      </div>

      {feedback.message ? <StatusMessage type={feedback.type || "info"} message={feedback.message} /> : null}

      <div className="admin-grid" style={{ gridTemplateColumns: "minmax(0, 0.8fr) minmax(0, 1.2fr)" }}>
        <section className="card-surface panel">
          <div className="panel-head">
            <div>
              <p className="panel-kicker">Catégorie</p>
              <h2>{editingCategoryId ? "Modifier une catégorie" : "Créer une catégorie"}</h2>
            </div>
            {editingCategoryId ? <button type="button" className="btn btn-ghost btn-sm" onClick={resetCategoryForm}>Annuler</button> : null}
          </div>

          <form className="form-stack" onSubmit={onCategorySubmit}>
            <label className="field">
              <span>Nom</span>
              <input className="input" value={categoryForm.name} onChange={(e) => setCategoryForm((p) => ({ ...p, name: e.target.value }))} placeholder="Ex: Smartphones" required />
            </label>
            <label className="field">
              <span>Préfixe (2-5 caractères)</span>
              <input className="input" value={categoryForm.prefix} onChange={(e) => setCategoryForm((p) => ({ ...p, prefix: e.target.value.toUpperCase() }))} placeholder="Ex: PHONE" minLength={2} maxLength={5} required />
            </label>
            <button type="submit" className="btn btn-primary" disabled={busy === "category-save"}>
              {busy === "category-save" ? "Enregistrement..." : editingCategoryId ? "Mettre à jour la catégorie" : "Créer la catégorie"}
            </button>
          </form>
        </section>

        <section className="card-surface panel">
          <div className="panel-head">
            <div>
              <p className="panel-kicker">Liste</p>
              <h2>Catégories ({categories.length})</h2>
            </div>
          </div>
          {loading ? (
            <div className="loading-state"><div className="spinner" aria-hidden="true" /><p>Chargement...</p></div>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr><th>Nom</th><th>Préfixe</th><th>Dernier n°</th><th>Statut</th><th>Actions</th></tr>
                </thead>
                <tbody>
                  {categories.length === 0 ? <tr><td colSpan="5" className="empty-cell">Aucune catégorie.</td></tr> : categories.map((category) => (
                    <tr key={category._id}>
                      <td>
                        <div className="table-main">{category.name}</div>
                        <div className="table-sub">{category._id}</div>
                      </td>
                      <td><span className="mono-pill">{category.prefix}</span></td>
                      <td>{category.lastReferenceNumber ?? 0}</td>
                      <td><span className={`badge ${category.isActive ? "badge-success" : "badge-muted"}` }>{category.isActive ? "Active" : "Désactivée"}</span></td>
                      <td>
                        <div className="table-actions">
                          <button type="button" className="btn btn-secondary btn-sm" onClick={() => onEditCategory(category)}>Modifier</button>
                          <button type="button" className={`btn btn-sm ${category.isActive ? "btn-danger-soft" : "btn-ghost"}`} onClick={() => onToggleCategory(category)} disabled={busy === `category-toggle-${category._id}`}>
                            {busy === `category-toggle-${category._id}` ? "..." : category.isActive ? "Désactiver" : "Réactiver"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
