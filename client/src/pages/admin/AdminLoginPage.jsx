import { useEffect, useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import StatusMessage from "../../components/ui/StatusMessage.jsx";
import { useAuth } from "../../context/AuthContext.jsx";

export default function AdminLoginPage() {
  const { login, isAuthenticated, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: "ibrahimakhalilsow97@gmail.com", password: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setError("");
  }, [form.email, form.password]);

  if (!loading && isAuthenticated) {
    return <Navigate to="/admin" replace />;
  }

  const onSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await login({ email: form.email.trim(), password: form.password });
      const to = location.state?.from?.pathname || "/admin";
      navigate(to, { replace: true });
    } catch (err) {
      setError(err.message || "Connexion impossible.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="page">
      <div className="container page-block" style={{ maxWidth: 760 }}>
        <div className="section-head">
          <div>
            <p className="eyebrow">Administration</p>
            <h1>Connexion administrateur</h1>
            <p className="section-subtitle">Accédez au tableau de bord pour gérer la boutique.</p>
          </div>
        </div>

        <section className="card-surface panel" style={{ maxWidth: 560 }}>
          {error ? <StatusMessage type="error" message={error} /> : null}
          <form className="form-stack" onSubmit={onSubmit}>
            <label className="field">
              <span>Email</span>
              <input className="input" type="email" value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} required />
            </label>
            <label className="field">
              <span>Mot de passe</span>
              <input className="input" type="password" value={form.password} onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))} required />
            </label>
            <button className="btn btn-primary" type="submit" disabled={busy || loading}>
              {busy ? "Connexion..." : "Se connecter"}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
