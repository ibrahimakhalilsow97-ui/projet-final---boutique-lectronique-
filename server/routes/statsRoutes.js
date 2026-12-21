import express from "express";
import Order from "../models/Order.js";
import Product from "../models/Product.js";
import Category from "../models/Category.js";
import Promotion from "../models/Promotion.js";
import AdminUser from "../models/AdminUser.js";
import { requireAdmin, requireAuth } from "../middlewares/auth.js";

const router = express.Router();

router.get("/overview", requireAuth, requireAdmin, async (_req, res) => {
  try {
    const [products, categories, orders, promotions, users] = await Promise.all([
      Product.find().select("name stock price isActive category createdAt").populate("category", "name"),
      Category.find().select("name isActive"),
      Order.find().sort({ createdAt: -1 }).limit(500),
      Promotion.find().select("name isActive type value startsAt endsAt"),
      AdminUser.find().select("name email role isActive createdAt")
    ]);

    const now = new Date();
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      days.push({ key, label: d.toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit" }), revenue: 0, orders: 0 });
    }
    const dayMap = new Map(days.map((d) => [d.key, d]));

    let revenuePaid = 0;
    let pendingOrders = 0;
    const ordersByStatus = {};
    const ordersByPaymentStatus = {};

    for (const o of orders) {
      ordersByStatus[o.status] = (ordersByStatus[o.status] || 0) + 1;
      ordersByPaymentStatus[o.paymentStatus] = (ordersByPaymentStatus[o.paymentStatus] || 0) + 1;
      if (o.status === "en_attente") pendingOrders += 1;
      if (o.paymentStatus === "paye" && o.status !== "annulee") revenuePaid += Number(o.totalAmount || 0);
      const key = new Date(o.createdAt).toISOString().slice(0, 10);
      const bucket = dayMap.get(key);
      if (bucket) {
        bucket.orders += 1;
        if (o.status !== "annulee") bucket.revenue += Number(o.totalAmount || 0);
      }
    }

    const lowStock = products.filter((p) => p.isActive && (p.stock ?? 0) <= 5).sort((a, b) => (a.stock ?? 0) - (b.stock ?? 0)).slice(0, 8);
    const outOfStock = products.filter((p) => p.isActive && (p.stock ?? 0) <= 0).length;

    const byCategory = new Map();
    for (const p of products) {
      const name = p.category?.name || "Sans catégorie";
      const row = byCategory.get(name) || { name, products: 0, stock: 0 };
      row.products += 1;
      row.stock += Number(p.stock || 0);
      byCategory.set(name, row);
    }

    res.status(200).json({
      message: "Statistiques récupérées",
      stats: {
        products: {
          total: products.length,
          active: products.filter((p) => p.isActive).length,
          outOfStock,
          lowStock: lowStock.length
        },
        categories: {
          total: categories.length,
          active: categories.filter((c) => c.isActive).length
        },
        orders: {
          total: orders.length,
          pending: pendingOrders,
          byStatus: ordersByStatus,
          byPaymentStatus: ordersByPaymentStatus,
          revenuePaid
        },
        promotions: {
          total: promotions.length,
          active: promotions.filter((p) => p.isActive).length
        },
        users: {
          total: users.length,
          active: users.filter((u) => u.isActive).length
        }
      },
      charts: {
        last7Days: days,
        stockByCategory: Array.from(byCategory.values()).sort((a, b) => b.products - a.products).slice(0, 8)
      },
      lowStockProducts: lowStock.map((p) => ({
        _id: p._id,
        name: p.name,
        stock: p.stock,
        price: p.price,
        category: p.category?.name || "—"
      })),
      recentOrders: orders.slice(0, 8)
    });
  } catch (error) {
    res.status(500).json({ message: "Erreur lors du calcul des statistiques", error: error.message });
  }
});

export default router;
