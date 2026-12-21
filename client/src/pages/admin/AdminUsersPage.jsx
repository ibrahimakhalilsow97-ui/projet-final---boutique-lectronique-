import { useEffect, useState } from "react";
import StatusMessage from "../../components/ui/StatusMessage.jsx";
import { adminUserService } from "../../services/adminUserService.js";
import { formatDateTime } from "../../utils/format.js";

const emptyForm = { name: "", email: "", password: "", role: "manager", permissions: [], isActive: true };

export default function AdminUsersPage() {
  const [users, setUsers] = useState([]);
  const [permissions, setPermissions] = useState([]);
  const [roleDefaults, setRoleDefaults] = useState({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [feedback, setFeedback] = useState({ type: "", message: "" });
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);

  const load = async ({ silent = false } = {}) => {
    try {
      if (!silent) setLoading(true);
      const [usersRes, permRes] = await Promise.all([
        adminUserService.getUsers(),
        adminUserService.getPermissions()
      ]);
      setUsers(usersRes.users || []);
      setPermissions(permRes.permissions || []);
      setRoleDefaults(permRes.roleDefaults || {});
    } catch (error) {
      setFeedback({ type: "error", message: error.message || "Impossible de charger les utilisateurs." });
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const reset = () => { setEditingId(null); setForm(emptyForm); };

  const onRoleChange = (role) => {
    setForm((p) => ({ ...p, role, permissions: roleDefaults[role] || p.permissions }));
  };

  const togglePermission = (perm) => {
    setForm((p) => ({
      ...p,
      permissions: p.permissions.includes(perm) ? p.permissions.filter((x) => x !== perm) : [...p.permissions, perm]
    }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setBusy("save");
    setFeedback({ type: "", message: "" });
    try {
      const payload = { ...form };
      if (editingId && !payload.password) delete payload.password;
      if (editingId) {
        await adminUserService.updateUser(editingId, payload);
        setFeedback({ type: "success", message: "Utilisateur mis à jour." });
      } else {
        await adminUserService.createUser(payload);
        setFeedback({ type: "success", message: "Utilisateur admin créé." });
      }
      reset();
      await load({ silent: true });
    } catch (error) {
      setFeedback({ type: "error", message: error.message || "Erreur lors de l'enregistrement." });
    } finally {
      setBusy("");
    }
  };

  const onEdit = (user) => {
    setEditingId(user.id);
    setForm({
      name: user.name || "",
      email: user.email || "",
      password: "",
      role: user.role || "manager",
      permissions: user.permissions || [],
      isActive: user.isActive !== false
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const onToggle = async (user) => {
    setBusy(`toggle-${user.id}`);
    setFeedback({ type: "", message: "" });
    try {
      if (user.isActive) await adminUserService.disableUser(user.id);
      else await adminUserService.updateUser(user.id, { isActive: true });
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
          <h1>Utilisateurs & permissions</h1>
          <p className="section-subtitle">Gestion des comptes admin (rôles et permissions). Le compte admin configuré dans l'environnement reste utilisable comme accès bootstrap.</p>
        </div>
      </div>

      {feedback.message ? <StatusMessage type={feedback.type || "info"} message={feedback.message} /> : null}

      <div className="admin-grid">
        <section className="card-surface panel">
          <div className="panel-head">
            <div><p className="panel-kicker">Compte admin</p><h2>{editingId ? "Modifier un utilisateur" : "Créer un utilisateur"}</h2></div>
            {editingId ? <button type="button" className="btn btn-ghost btn-sm" onClick={reset}>Annuler</button> : null}
          </div>

          <form className="form-stack" onSubmit={onSubmit}>
            <label className="field"><span>Nom</span><input className="input" value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} required /></label>
            <label className="field"><span>Email</span><input className="input" type="email" value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} required /></label>
            <label className="field"><span>{editingId ? "Nouveau mot de passe (laisser vide pour conserver)" : "Mot de passe"}</span><input className="input" type="password" value={form.password} onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))} required={!editingId} minLength={editingId ? undefined : 6} /></label>
            <div className="form-grid">
              <label className="field"><span>Rôle</span>
                <select className="input" value={form.role} onChange={(e) => onRoleChange(e.target.value)}>
                  <option value="super_admin">Super admin</option>
                  <option value="manager">Manager</option>
                  <option value="support">Support</option>
                </select>
              </label>
              <label className="field"><span>Statut</span>
                <select className="input" value={form.isActive ? "true" : "false"} onChange={(e) => setForm((p) => ({ ...p, isActive: e.target.value === "true" }))}>
                  <option value="true">Actif</option>
                  <option value="false">Désactivé</option>
                </select>
              </label>
            </div>

            <div className="field">
              <span>Permissions</span>
              <div className="permissions-grid">
                {permissions.map((perm) => (
                  <label key={perm} className="permission-item">
                    <input type="checkbox" checked={form.permissions.includes(perm)} onChange={() => togglePermission(perm)} />
                    <span>{perm}</span>
                  </label>
                ))}
              </div>
            </div>

            <button className="btn btn-primary" type="submit" disabled={busy === "save"}>{busy === "save" ? "Enregistrement..." : (editingId ? "Mettre à jour" : "Créer l'utilisateur")}</button>
          </form>
        </section>

        <section className="card-surface panel">
          <div className="panel-head"><div><p className="panel-kicker">Liste</p><h2>Utilisateurs ({users.length})</h2></div></div>
          {loading ? <div className="loading-state"><div className="spinner" aria-hidden="true" /><p>Chargement...</p></div> : (
            <div className="table-wrap">
              <table className="data-table">
                <thead><tr><th>Utilisateur</th><th>Rôle</th><th>Permissions</th><th>Statut</th><th>Actions</th></tr></thead>
                <tbody>
                  {users.length === 0 ? <tr><td colSpan="5" className="empty-cell">Aucun utilisateur admin en base (le compte env bootstrap peut toujours se connecter).</td></tr> : users.map((user) => (
                    <tr key={user.id}>
                      <td>
                        <div className="table-main">{user.name}</div>
                        <div className="table-sub">{user.email}</div>
                        <div className="table-sub">Créé: {formatDateTime(user.createdAt)}</div>
                      </td>
                      <td><span className="mono-pill">{user.role}</span></td>
                      <td><div className="table-sub">{(user.permissions || []).join(", ") || "—"}</div></td>
                      <td><span className={`badge ${user.isActive ? "badge-success" : "badge-muted"}`}>{user.isActive ? "Actif" : "Désactivé"}</span></td>
                      <td>
                        <div className="table-actions">
                          <button type="button" className="btn btn-secondary btn-sm" onClick={() => onEdit(user)}>Modifier</button>
                          <button type="button" className={`btn btn-sm ${user.isActive ? "btn-danger-soft" : "btn-ghost"}`} onClick={() => onToggle(user)} disabled={busy === `toggle-${user.id}`}>
                            {user.isActive ? "Désactiver" : "Réactiver"}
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
