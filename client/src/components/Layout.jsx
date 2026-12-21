import { NavLink } from "react-router-dom";
import { useCart } from "../context/CartContext.jsx";

const navLinkClass = ({ isActive }) => `nav-link${isActive ? " active" : ""}`;

export default function Layout({ children }) {
  const { totalItems } = useCart();

  return (
    <div className="app-shell">
      <header className="site-header">
        <div className="container header-inner">
          <NavLink to="/" className="brand" aria-label="Accueil Electronik 3.0">
            <span className="brand-mark">E3</span>
            <span className="brand-text">
              <strong>Electronik</strong>
              <small>3.0 Boutique Tech</small>
            </span>
          </NavLink>

          <nav className="main-nav" aria-label="Navigation principale">
            <NavLink to="/" end className={navLinkClass}>
              Catalogue
            </NavLink>
            <NavLink to="/cart" className={navLinkClass}>
              Panier{totalItems > 0 ? <span className="cart-count">{totalItems}</span> : null}
            </NavLink>
            <NavLink to="/admin" className={navLinkClass}>
              Admin
            </NavLink>
          </nav>

          <div className="header-note">
            <span className="dot-live" aria-hidden="true"></span>
            <span>Qualité & fiabilité</span>
          </div>
        </div>
      </header>

      <main className="site-main">{children}</main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <div>
            <p className="footer-brand">Electronik 3.0</p>
            <p className="footer-text">
              Votre boutique électronique pour smartphones, ordinateurs, audio et accessoires.
            </p>
          </div>
          <div className="footer-meta">
            <p><strong>Adresse :</strong> Dakar, Grand Yoff</p>
            <p><strong>Tél :</strong> 77 125 21 12</p>
            <p>Paiement à la livraison</p>
            <p>© {new Date().getFullYear()} Electronik 3.0</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
