import express from "express";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import AdminUser from "../models/AdminUser.js";
import { requireAdmin, requireAuth } from "../middlewares/auth.js";

const router = express.Router();
const ROLES = ["super_admin", "manager", "support"];
const PERMISSIONS = [
  "dashboard.view",
  "products.manage",
  "categories.manage",
  "orders.manage",
  "payments.manage",
  "promotions.manage",
  "users.manage"
];

const roleDefaults = {
  super_admin: [...PERMISSIONS],
  manager: ["dashboard.view", "products.manage", "categories.manage", "orders.manage", "payments.manage", "promotions.manage"],
  support: ["dashboard.view", "orders.manage"]
};

function sanitize(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    permissions: user.permissions || [],
    isActive: user.isActive,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt
  };
}

router.get("/permissions", requireAuth, requireAdmin, (_req, res) => {
  res.status(200).json({ permissions: PERMISSIONS, roleDefaults });
});

router.get("/", requireAuth, requireAdmin, async (_req, res) => {
  try {
    const users = await AdminUser.find().sort({ createdAt: -1 });
    res.status(200).json({ message: "Liste des utilisateurs admin récupérée", count: users.length, users: users.map(sanitize) });
  } catch (error) {
    res.status(500).json({ message: "Erreur lors de la récupération des utilisateurs", error: error.message });
  }
});

router.post("/", requireAuth, requireAdmin, async (req, res) => {
  try {
    const { name, email, password, role, permissions, isActive } = req.body || {};
    if (!name || !String(name).trim()) return res.status(400).json({ message: "Le nom est requis" });
    if (!email || !String(email).trim()) return res.status(400).json({ message: "L'email est requis" });
    if (!password || String(password).length < 6) return res.status(400).json({ message: "Le mot de passe doit contenir au moins 6 caractères" });
    const nextRole = ROLES.includes(role) ? role : "manager";
    const nextPerms = Array.isArray(permissions) && permissions.length
      ? permissions.filter((p) => PERMISSIONS.includes(p))
      : roleDefaults[nextRole];

    const existing = await AdminUser.findOne({ email: String(email).trim().toLowerCase() });
    if (existing) return res.status(409).json({ message: "Un utilisateur avec cet email existe déjà" });

    const passwordHash = await bcrypt.hash(String(password), 10);
    const user = await AdminUser.create({
      name: String(name).trim(),
      email: String(email).trim().toLowerCase(),
      passwordHash,
      role: nextRole,
      permissions: nextPerms,
      isActive: isActive !== undefined ? Boolean(isActive) : true
    });
    res.status(201).json({ message: "Utilisateur admin créé", user: sanitize(user) });
  } catch (error) {
    res.status(500).json({ message: "Erreur lors de la création de l'utilisateur", error: error.message });
  }
});

router.patch("/:id", requireAuth, requireAdmin, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Identifiant utilisateur invalide" });
    const user = await AdminUser.findById(req.params.id);
    if (!user) return res.status(404).json({ message: "Utilisateur introuvable" });

    const { name, email, password, role, permissions, isActive } = req.body || {};
    if (name !== undefined) user.name = String(name).trim();
    if (email !== undefined) user.email = String(email).trim().toLowerCase();
    if (role !== undefined) {
      if (!ROLES.includes(role)) return res.status(400).json({ message: "Rôle invalide" });
      user.role = role;
      if (permissions === undefined) user.permissions = roleDefaults[role];
    }
    if (permissions !== undefined) {
      if (!Array.isArray(permissions)) return res.status(400).json({ message: "Permissions invalides" });
      user.permissions = permissions.filter((p) => PERMISSIONS.includes(p));
    }
    if (isActive !== undefined) user.isActive = Boolean(isActive);
    if (password !== undefined && String(password).trim()) {
      if (String(password).length < 6) return res.status(400).json({ message: "Le mot de passe doit contenir au moins 6 caractères" });
      user.passwordHash = await bcrypt.hash(String(password), 10);
    }

    if (!user.name) return res.status(400).json({ message: "Le nom est requis" });
    if (!user.email) return res.status(400).json({ message: "L'email est requis" });

    await user.save();
    res.status(200).json({ message: "Utilisateur admin mis à jour", user: sanitize(user) });
  } catch (error) {
    if (error?.code === 11000) return res.status(409).json({ message: "Cet email est déjà utilisé" });
    res.status(500).json({ message: "Erreur lors de la mise à jour de l'utilisateur", error: error.message });
  }
});

router.delete("/:id", requireAuth, requireAdmin, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Identifiant utilisateur invalide" });
    const user = await AdminUser.findById(req.params.id);
    if (!user) return res.status(404).json({ message: "Utilisateur introuvable" });
    if (!user.isActive) return res.status(200).json({ message: "Utilisateur déjà désactivé", user: sanitize(user) });
    user.isActive = false;
    await user.save();
    res.status(200).json({ message: "Utilisateur désactivé", user: sanitize(user) });
  } catch (error) {
    res.status(500).json({ message: "Erreur lors de la désactivation de l'utilisateur", error: error.message });
  }
});

export default router;
