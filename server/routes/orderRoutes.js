import express from "express";
import mongoose from "mongoose";
import Order from "../models/Order.js";
import Product from "../models/Product.js";
import { requireAdmin, requireAuth } from "../middlewares/auth.js";

const router = express.Router();

const VALID_STATUSES = ["en_attente", "confirmee", "livree", "annulee"];
const VALID_PAYMENT_METHODS = ["cash_on_delivery", "wave", "orange_money"];
const VALID_PAYMENT_STATUSES = ["en_attente", "paye", "echoue", "rembourse"];

function normalizeItems(items) {
  const map = new Map();
  for (const item of items) {
    const id = String(item.productId || "");
    const qty = Number(item.quantity);
    if (!mongoose.isValidObjectId(id) || !Number.isInteger(qty) || qty < 1) {
      return { error: "Chaque article doit avoir un productId valide et une quantité entière >= 1" };
    }
    map.set(id, (map.get(id) || 0) + qty);
  }
  return {
    items: Array.from(map.entries()).map(([productId, quantity]) => ({ productId, quantity }))
  };
}

function generateOrderNumber() {
  const date = new Date();
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  const rand = Math.random().toString(36).toUpperCase().slice(2, 8);
  return `ELK-${y}${m}${d}-${rand}`;
}

function sanitizePhone(phone) {
  return String(phone || "").replace(/\s+/g, " ").trim();
}

function toPublicOrder(order) {
  return {
    orderNumber: order.orderNumber,
    status: order.status,
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    totalAmount: order.totalAmount,
    customerName: order.customerName,
    phone: order.phone,
    address: order.address,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
    items: (order.items || []).map((item) => ({
      name: item.name,
      reference: item.reference,
      price: item.price,
      quantity: item.quantity,
      lineTotal: item.lineTotal
    }))
  };
}

// POST /api/orders - créer une commande (public, sans compte)
router.post("/", async (req, res) => {
  const session = await mongoose.startSession();
  try {
    const { customerName, phone, address, note, items, paymentMethod } = req.body || {};

    if (!customerName || !String(customerName).trim()) {
      return res.status(400).json({ message: "Le nom du client est requis" });
    }
    if (!phone || !String(phone).trim()) {
      return res.status(400).json({ message: "Le téléphone est requis" });
    }
    if (!address || !String(address).trim()) {
      return res.status(400).json({ message: "L'adresse est requise" });
    }
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: "La commande doit contenir au moins un produit" });
    }

    const selectedPaymentMethod = VALID_PAYMENT_METHODS.includes(paymentMethod)
      ? paymentMethod
      : "cash_on_delivery";

    const normalized = normalizeItems(items);
    if (normalized.error) {
      return res.status(400).json({ message: normalized.error });
    }

    let createdOrder = null;

    await session.withTransaction(async () => {
      const productIds = normalized.items.map((i) => i.productId);
      const products = await Product.find({
        _id: { $in: productIds },
        isActive: true
      }).session(session);

      const productsById = new Map(products.map((p) => [String(p._id), p]));

      for (const item of normalized.items) {
        const product = productsById.get(item.productId);
        if (!product) {
          const err = new Error(`Produit introuvable ou indisponible (${item.productId})`);
          err.statusCode = 400;
          throw err;
        }
        if (product.stock < item.quantity) {
          const err = new Error(`Stock insuffisant pour "${product.name}" (disponible: ${product.stock})`);
          err.statusCode = 400;
          throw err;
        }
      }

      for (const item of normalized.items) {
        const updated = await Product.findOneAndUpdate(
          { _id: item.productId, isActive: true, stock: { $gte: item.quantity } },
          { $inc: { stock: -item.quantity } },
          { session, returnDocument: "after" }
        );

        if (!updated) {
          const err = new Error("Stock insuffisant pendant la validation de la commande. Veuillez réessayer.");
          err.statusCode = 409;
          throw err;
        }
      }

      const orderItems = normalized.items.map((item) => {
        const product = productsById.get(item.productId);
        return {
          product: product._id,
          name: product.name,
          reference: product.reference || "",
          price: product.price,
          quantity: item.quantity,
          lineTotal: product.price * item.quantity
        };
      });

      const totalAmount = orderItems.reduce((sum, item) => sum + item.lineTotal, 0);

      const [order] = await Order.create([
        {
          orderNumber: generateOrderNumber(),
          customerName: String(customerName).trim(),
          phone: sanitizePhone(phone),
          address: String(address).trim(),
          note: String(note || "").trim(),
          items: orderItems,
          totalAmount,
          paymentMethod: selectedPaymentMethod,
          paymentStatus: "en_attente",
          status: "en_attente"
        }
      ], { session });

      createdOrder = order;
    });

    return res.status(201).json({
      message: "Commande créée avec succès",
      order: createdOrder,
      tracking: {
        orderNumber: createdOrder.orderNumber,
        phone: createdOrder.phone
      }
    });
  } catch (error) {
    if (error?.statusCode) {
      return res.status(error.statusCode).json({ message: error.message });
    }
    if (error?.code === 11000) {
      return res.status(409).json({ message: "Conflit lors de la génération du numéro de commande. Réessayez." });
    }
    if (error.name === "ValidationError") {
      return res.status(400).json({ message: "Données de commande invalides", error: error.message });
    }
    return res.status(500).json({
      message: "Erreur lors de la création de la commande",
      error: error.message
    });
  } finally {
    session.endSession();
  }
});

// GET /api/orders/track?orderNumber=...&phone=... - suivi public
router.get("/track", async (req, res) => {
  try {
    const orderNumber = String(req.query.orderNumber || "").trim().toUpperCase();
    const phone = sanitizePhone(req.query.phone);

    if (!orderNumber || !phone) {
      return res.status(400).json({ message: "Le numéro de commande et le téléphone sont requis" });
    }

    const order = await Order.findOne({ orderNumber }).sort({ createdAt: -1 });
    if (!order) {
      return res.status(404).json({ message: "Commande introuvable" });
    }

    const storedPhone = sanitizePhone(order.phone);
    if (storedPhone !== phone) {
      return res.status(404).json({ message: "Commande introuvable" });
    }

    return res.status(200).json({
      message: "Commande trouvée",
      order: toPublicOrder(order)
    });
  } catch (error) {
    return res.status(500).json({ message: "Erreur lors du suivi de commande", error: error.message });
  }
});

// GET /api/orders - liste commandes (admin)
router.get("/", requireAuth, requireAdmin, async (req, res) => {
  try {
    const filter = {};
    if (req.query.status && VALID_STATUSES.includes(req.query.status)) {
      filter.status = req.query.status;
    }
    if (req.query.paymentStatus && VALID_PAYMENT_STATUSES.includes(req.query.paymentStatus)) {
      filter.paymentStatus = req.query.paymentStatus;
    }

    const orders = await Order.find(filter).sort({ createdAt: -1 }).limit(200);
    return res.status(200).json({
      message: "Liste des commandes récupérée",
      count: orders.length,
      orders
    });
  } catch (error) {
    return res.status(500).json({
      message: "Erreur lors de la récupération des commandes",
      error: error.message
    });
  }
});

// GET /api/orders/:id - détail commande (admin)
router.get("/:id", requireAuth, requireAdmin, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Identifiant de commande invalide" });
    }
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: "Commande introuvable" });
    }
    return res.status(200).json({ message: "Commande récupérée", order });
  } catch (error) {
    return res.status(500).json({ message: "Erreur serveur", error: error.message });
  }
});

// PATCH /api/orders/:id/status - changer statut commande (admin)
router.patch("/:id/status", requireAuth, requireAdmin, async (req, res) => {
  const session = await mongoose.startSession();
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Identifiant de commande invalide" });
    }

    const { status } = req.body || {};
    if (!VALID_STATUSES.includes(status)) {
      return res.status(400).json({
        message: "Statut invalide",
        validStatuses: VALID_STATUSES
      });
    }

    let updatedOrder = null;

    await session.withTransaction(async () => {
      const order = await Order.findById(req.params.id).session(session);
      if (!order) {
        const err = new Error("Commande introuvable");
        err.statusCode = 404;
        throw err;
      }

      if (order.status === status) {
        updatedOrder = order;
        return;
      }

      // Annulation: remettre le stock
      if (status === "annulee" && order.status !== "annulee") {
        for (const item of order.items) {
          await Product.findByIdAndUpdate(
            item.product,
            { $inc: { stock: item.quantity } },
            { session }
          );
        }
        if (order.paymentStatus === "paye") {
          order.paymentStatus = "rembourse";
        }
      }

      // Réactivation d'une commande annulée: re-décrémenter le stock
      if (order.status === "annulee" && status !== "annulee") {
        for (const item of order.items) {
          const updated = await Product.findOneAndUpdate(
            { _id: item.product, isActive: true, stock: { $gte: item.quantity } },
            { $inc: { stock: -item.quantity } },
            { session, returnDocument: "after" }
          );
          if (!updated) {
            const err = new Error(`Stock insuffisant pour réactiver la commande (produit: ${item.name})`);
            err.statusCode = 400;
            throw err;
          }
        }
        if (order.paymentStatus === "rembourse") {
          order.paymentStatus = "en_attente";
        }
      }

      order.status = status;
      if (status === "livree" && order.paymentMethod === "cash_on_delivery" && order.paymentStatus === "en_attente") {
        order.paymentStatus = "paye";
      }
      await order.save({ session });
      updatedOrder = order;
    });

    return res.status(200).json({
      message: "Statut de commande mis à jour",
      order: updatedOrder
    });
  } catch (error) {
    if (error?.statusCode) {
      return res.status(error.statusCode).json({ message: error.message });
    }
    return res.status(500).json({
      message: "Erreur lors de la mise à jour du statut",
      error: error.message
    });
  } finally {
    session.endSession();
  }
});

// PATCH /api/orders/:id/payment - changer statut paiement (admin)
router.patch("/:id/payment", requireAuth, requireAdmin, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Identifiant de commande invalide" });
    }

    const { paymentStatus } = req.body || {};
    if (!VALID_PAYMENT_STATUSES.includes(paymentStatus)) {
      return res.status(400).json({
        message: "Statut de paiement invalide",
        validStatuses: VALID_PAYMENT_STATUSES
      });
    }

    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: "Commande introuvable" });
    }

    order.paymentStatus = paymentStatus;
    await order.save();

    return res.status(200).json({
      message: "Statut de paiement mis à jour",
      order
    });
  } catch (error) {
    return res.status(500).json({
      message: "Erreur lors de la mise à jour du paiement",
      error: error.message
    });
  }
});

export default router;
