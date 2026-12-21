import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";

export default function AdminRouteGuard() {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="page">
        <div className="container page-block">
          <div className="loading-state">
            <div className="spinner" aria-hidden="true" />
            <p>Vérification de la session admin...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/admin/connexion" replace state={{ from: location }} />;
  }

  return <Outlet />;
}
