import { Navigate, Route, Routes } from "react-router-dom";
import AdminRouteGuard from "../components/admin/AdminRouteGuard.jsx";
import AdminLayout from "../components/layout/AdminLayout.jsx";
import PublicLayout from "../components/layout/PublicLayout.jsx";
import HomePage from "../pages/public/HomePage.jsx";
import CatalogPage from "../pages/public/CatalogPage.jsx";
import ProductDetailPage from "../pages/public/ProductDetailPage.jsx";
import CartPage from "../pages/public/CartPage.jsx";
import CheckoutPage from "../pages/public/CheckoutPage.jsx";
import OrderTrackingPage from "../pages/public/OrderTrackingPage.jsx";
import AdminLoginPage from "../pages/admin/AdminLoginPage.jsx";
import AdminDashboardPage from "../pages/admin/AdminDashboardPage.jsx";
import AdminProductsPage from "../pages/admin/AdminProductsPage.jsx";
import AdminCategoriesPage from "../pages/admin/AdminCategoriesPage.jsx";
import AdminOrdersPage from "../pages/admin/AdminOrdersPage.jsx";
import AdminPaymentsPage from "../pages/admin/AdminPaymentsPage.jsx";
import AdminPromotionsPage from "../pages/admin/AdminPromotionsPage.jsx";
import AdminUsersPage from "../pages/admin/AdminUsersPage.jsx";
import AdminReportsPage from "../pages/admin/AdminReportsPage.jsx";

export default function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/catalogue" element={<CatalogPage />} />
        <Route path="/produits/:id" element={<ProductDetailPage />} />
        <Route path="/panier" element={<CartPage />} />
        <Route path="/commande" element={<CheckoutPage />} />
        <Route path="/suivi-commande" element={<OrderTrackingPage />} />
        <Route path="/admin/connexion" element={<AdminLoginPage />} />
      </Route>

      <Route path="/admin" element={<AdminRouteGuard />}>
        <Route element={<AdminLayout />}>
          <Route index element={<AdminDashboardPage />} />
          <Route path="produits" element={<AdminProductsPage />} />
          <Route path="categories" element={<AdminCategoriesPage />} />
          <Route path="commandes" element={<AdminOrdersPage />} />
          <Route path="paiements" element={<AdminPaymentsPage />} />
          <Route path="promotions" element={<AdminPromotionsPage />} />
          <Route path="utilisateurs" element={<AdminUsersPage />} />
          <Route path="rapports" element={<AdminReportsPage />} />
        </Route>
      </Route>

      <Route path="/products/:id" element={<Navigate to="/catalogue" replace />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
