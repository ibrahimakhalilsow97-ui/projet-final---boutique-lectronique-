import { useEffect, useState } from "react";
import StatusMessage from "../../components/ui/StatusMessage.jsx";
import { promotionService } from "../../services/promotionService.js";
import { formatDateTime } from "../../utils/format.js";

const emptyForm = { name: "", type: "percentage", value: "", code: "", startsAt: "", endsAt: "", description: "", isActive: true };

export default function AdminPromotionsPage() {
  const [promotions, setPromotions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [feedback, setFeedback] = useState({ type: "", message: "" });
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);

  const load = async ({ silent = false } = {}) => {
    try {
      if (!silent) setLoading(true);
      const result = await promotionService.getPromotions();
      setPromotions(result.promotions || []);
    } catch (error) {
      setFeedback({ type: "error", message: error.message || "Impossible de charger les promotions." });
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const reset = () => { setEditingId(null); setForm(emptyForm); };

  const onSubmit = async (e) => {
    e.preventDefault();
    setBusy("save");
    setFeedback({ type: "", message: "" });
    try {
      const payload = {
        ...form,
        value: Number(form.value),
        startsAt: form.startsAt || null,
        endsAt: form.endsAt || null
      };
      if (editingId) {
        await promotionService.updatePromotion(editingId, payload);
        setFeedback({ type: "success", message: "Promotion mise à jour." });
      } else {
        await promotionService.createPromotion(payload);
        setFeedback({ type: "success", message: "Promotion créée." });
      }
      reset();
      await load({ silent: true });
    } catch (error) {
      setFeedback({ type: "error", message: error.message || "Erreur lors de l'enregistrement." });
    } finally {
      setBusy("");
    }
  };

  const onEdit = (promo) => {
    setEditingId(promo._id);
    setForm({
      name: promo.name || "",
      type: promo.type || "percentage",
      value: promo.value ?? "",
      code: promo.code || "",
      startsAt: promo.startsAt ? String(promo.startsAt).slice(0, 10) : "",
      endsAt: promo.endsAt ? String(promo.endsAt).slice(0, 10) : "",
      description: promo.description || "",
      isActive: promo.isActive !== false
    });
  };

  const onToggle = async (promo) => {
    setBusy(`toggle-${promo._id}`);
    setFeedback({ type: "", message: "" });
    try {
      if (promo.isActive) await promotionService.disablePromotion(promo._id);
      else await promotionService.updatePromotion(promo._id, { isActive: true });
      await load({ silent: true });
    } catch (error) {
      setFeedback({ type: "error", message: error.message || "Action impossible." });
    } finally {
      setBusy("");
    }
  };

  return (
    <div className="page-block">
      <div className="section-head">
        <div>
          <p className="eyebrow">Administration</p>
          <h1>Promotions</h1>
          <p className="section-subtitle">Créer et gérer des promotions (pourcentage ou montant fixe). Application automatique au checkout: à brancher ensuite si souhaité.</p>
        </div>
      </div>
      {feedback.message ? <StatusMessage type={feedback.type || "info"} message={feedback.message} /> : null}
      <div className="admin-grid">
        <section className="card-surface panel">
          <div className="panel-head">
            <div><p className="panel-kicker">Promotion</p><h2>{editingId ? "Modifier une promotion" : "Créer une promotion"}</h2></div>
            {editingId ? <button className="btn btn-ghost btn-sm" type="button" onClick={reset}>Annuler</button> : null}
          </div>
          <form className="form-stack" onSubmit={onSubmit}>
            <label className="field"><span>Nom</span><input className="input" value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} required /></label>
            <div className="form-grid">
              <label className="field"><span>Type</span>
                <select className="input" value={form.type} onChange={(e) => setForm((p) => ({ ...p, type: e.target.value }))}>
                  <option value="percentage">Pourcentage (%)</option>
                  <option value="fixed">Montant fixe (FCFA)</option>
                </select>
              </label>
              <label className="field"><span>Valeur</span><input className="input" type="number" min="0" step="1" value={form.value} onChange={(e) => setForm((p) => ({ ...p, value: e.target.value }))} required /></label>
            </div>
            <div className="form-grid">
              <label className="field"><span>Code (optionnel)</span><input className="input" value={form.code} onChange={(e) => setForm((p) => ({ ...p, code: e.target.value.toUpperCase() }))} placeholder="PROMO10" /></label>
              <label className="field"><span>Active</span>
                <select className="input" value={form.isActive ? "true" : "false"} onChange={(e) => setForm((p) => ({ ...p, isActive: e.target.value === "true" }))}>
                  <option value="true">Oui</option>
                  <option value="false">Non</option>
                </select>
              </label>
            </div>
            <div className="form-grid">
              <label className="field"><span>Début</span><input className="input" type="date" value={form.startsAt} onChange={(e) => setForm((p) => ({ ...p, startsAt: e.target.value }))} /></label>
              <label className="field"><span>Fin</span><input className="input" type="date" value={form.endsAt} onChange={(e) => setForm((p) => ({ ...p, endsAt: e.target.value }))} /></label>
            </div>
            <label className="field"><span>Description</span><textarea className="input textarea" rows={3} value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} /></label>
            <button className="btn btn-primary" type="submit" disabled={busy === "save"}>{busy === "save" ? "Enregistrement..." : (editingId ? "Mettre à jour" : "Créer la promotion")}</button>
          </form>
        </section>

        <section className="card-surface panel">
          <div className="panel-head"><div><p className="panel-kicker">Liste</p><h2>Promotions ({promotions.length})</h2></div></div>
          {loading ? <div className="loading-state"><div className="spinner" aria-hidden="true" /><p>Chargement...</p></div> : (
            <div className="table-wrap">
              <table className="data-table">
                <thead><tr><th>Nom</th><th>Valeur</th><th>Code</th><th>Période</th><th>Statut</th><th>Actions</th></tr></thead>
                <tbody>
                  {promotions.length === 0 ? <tr><td colSpan="6" className="empty-cell">Aucune promotion.</td></tr> : promotions.map((promo) => (
                    <tr key={promo._id}>
                      <td><div className="table-main">{promo.name}</div><div className="table-sub">{promo.description || "—"}</div></td>
                      <td>{promo.type === "percentage" ? `${promo.value}%` : `${promo.value} FCFA`}</td>
                      <td>{promo.code || "—"}</td>
                      <td><div className="table-sub">{promo.startsAt ? formatDateTime(promo.startsAt) : "—"}</div><div className="table-sub">{promo.endsAt ? formatDateTime(promo.endsAt) : "—"}</div></td>
                      <td><span className={`badge ${promo.isActive ? "badge-success" : "badge-muted"}`}>{promo.isActive ? "Active" : "Inactive"}</span></td>
                      <td>
                        <div className="table-actions">
                          <button type="button" className="btn btn-secondary btn-sm" onClick={() => onEdit(promo)}>Modifier</button>
                          <button type="button" className={`btn btn-sm ${promo.isActive ? "btn-danger-soft" : "btn-ghost"}`} onClick={() => onToggle(promo)} disabled={busy === `toggle-${promo._id}`}>
                            {promo.isActive ? "Désactiver" : "Réactiver"}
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








