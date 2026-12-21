import { NavLink, Outlet, Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";

const linkClass = ({ isActive }) => `admin-nav-link ${isActive ? "active" : ""}`.trim();

export default function AdminLayout() {
  const { user, logout } = useAuth();

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar card-surface">
        <div className="admin-sidebar-top">
          <p className="panel-kicker">Electronik 3.0</p>
          <h2 className="admin-sidebar-title">Espace Admin</h2>
          <p className="admin-sidebar-user">{user?.email}</p>
        </div>

        <nav className="admin-nav" aria-label="Navigation admin">
          <NavLink end to="/admin" className={linkClass}>Tableau de bord</NavLink>
          <NavLink to="/admin/produits" className={linkClass}>Produits</NavLink>
          <NavLink to="/admin/categories" className={linkClass}>Catégories</NavLink>
          <NavLink to="/admin/commandes" className={linkClass}>Commandes</NavLink>
          <NavLink to="/admin/paiements" className={linkClass}>Paiements</NavLink>
          <NavLink to="/admin/promotions" className={linkClass}>Promotions</NavLink>
          <NavLink to="/admin/utilisateurs" className={linkClass}>Utilisateurs</NavLink>
          <NavLink to="/admin/rapports" className={linkClass}>Rapports</NavLink>
        </nav>

        <div className="admin-sidebar-bottom">
          <Link to="/" className="btn btn-ghost btn-block">Voir la boutique</Link>
          <button type="button" className="btn btn-secondary btn-block" onClick={logout}>Se déconnecter</button>
        </div>
      </aside>

      <section className="admin-content">
        <Outlet />
      </section>
    </div>
  );
}
