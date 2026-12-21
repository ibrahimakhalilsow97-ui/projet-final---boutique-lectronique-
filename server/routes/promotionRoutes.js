import express from "express";
import mongoose from "mongoose";
import Promotion from "../models/Promotion.js";
import { requireAdmin, requireAuth } from "../middlewares/auth.js";

const router = express.Router();
const VALID_TYPES = ["percentage", "fixed"];

router.get("/", requireAuth, requireAdmin, async (req, res) => {
  try {
    const filter = {};
    if (req.query.active === "true") filter.isActive = true;
    if (req.query.active === "false") filter.isActive = false;
    const promotions = await Promotion.find(filter).sort({ createdAt: -1 });
    return res.status(200).json({ message: "Liste des promotions récupérée", count: promotions.length, promotions });
  } catch (error) {
    return res.status(500).json({ message: "Erreur lors de la récupération des promotions", error: error.message });
  }
});

router.post("/", requireAuth, requireAdmin, async (req, res) => {
  try {
    const { name, type, value, code, startsAt, endsAt, isActive, description } = req.body || {};
    if (!name || !String(name).trim()) return res.status(400).json({ message: "Le nom de la promotion est requis" });
    const promoType = VALID_TYPES.includes(type) ? type : "percentage";
    const numericValue = Number(value);
    if (!Number.isFinite(numericValue) || numericValue < 0) return res.status(400).json({ message: "La valeur de promotion est invalide" });
    if (promoType === "percentage" && numericValue > 100) return res.status(400).json({ message: "Le pourcentage ne peut pas dépasser 100" });

    const promotion = await Promotion.create({
      name: String(name).trim(),
      type: promoType,
      value: numericValue,
      code: String(code || "").trim().toUpperCase(),
      startsAt: startsAt ? new Date(startsAt) : null,
      endsAt: endsAt ? new Date(endsAt) : null,
      isActive: isActive !== undefined ? Boolean(isActive) : true,
      description: String(description || "").trim()
    });

    return res.status(201).json({ message: "Promotion créée avec succès", promotion });
  } catch (error) {
    return res.status(500).json({ message: "Erreur lors de la création de la promotion", error: error.message });
  }
});

router.patch("/:id", requireAuth, requireAdmin, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Identifiant de promotion invalide" });
    const allowed = ["name", "type", "value", "code", "startsAt", "endsAt", "isActive", "description"];
    const updates = {};
    for (const key of allowed) {
      if (req.body?.[key] !== undefined) updates[key] = req.body[key];
    }
    if (Object.keys(updates).length === 0) return res.status(400).json({ message: "Aucun champ valide fourni" });

    if (updates.name !== undefined) {
      if (!String(updates.name).trim()) return res.status(400).json({ message: "Le nom est invalide" });
      updates.name = String(updates.name).trim();
    }
    if (updates.type !== undefined) {
      if (!VALID_TYPES.includes(updates.type)) return res.status(400).json({ message: "Type de promotion invalide" });
    }
    if (updates.value !== undefined) {
      const n = Number(updates.value);
      if (!Number.isFinite(n) || n < 0) return res.status(400).json({ message: "Valeur invalide" });
      updates.value = n;
    }
    if ((updates.type || undefined) === "percentage" && updates.value > 100) {
      return res.status(400).json({ message: "Le pourcentage ne peut pas dépasser 100" });
    }
    if (updates.code !== undefined) updates.code = String(updates.code || "").trim().toUpperCase();
    if (updates.description !== undefined) updates.description = String(updates.description || "").trim();
    if (updates.startsAt !== undefined) updates.startsAt = updates.startsAt ? new Date(updates.startsAt) : null;
    if (updates.endsAt !== undefined) updates.endsAt = updates.endsAt ? new Date(updates.endsAt) : null;
    if (updates.isActive !== undefined) updates.isActive = Boolean(updates.isActive);

    const promotion = await Promotion.findById(req.params.id);
    if (!promotion) return res.status(404).json({ message: "Promotion introuvable" });
    const nextType = updates.type ?? promotion.type;
    const nextValue = updates.value ?? promotion.value;
    if (nextType === "percentage" && Number(nextValue) > 100) {
      return res.status(400).json({ message: "Le pourcentage ne peut pas dépasser 100" });
    }

    Object.assign(promotion, updates);
    await promotion.save();
    return res.status(200).json({ message: "Promotion mise à jour", promotion });
  } catch (error) {
    return res.status(500).json({ message: "Erreur lors de la mise à jour de la promotion", error: error.message });
  }
});

router.delete("/:id", requireAuth, requireAdmin, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Identifiant de promotion invalide" });
    const promotion = await Promotion.findById(req.params.id);
    if (!promotion) return res.status(404).json({ message: "Promotion introuvable" });
    if (!promotion.isActive) return res.status(200).json({ message: "Promotion déjà désactivée", promotion });
    promotion.isActive = false;
    await promotion.save();
    return res.status(200).json({ message: "Promotion désactivée", promotion });
  } catch (error) {
    return res.status(500).json({ message: "Erreur lors de la désactivation de la promotion", error: error.message });
  }
});

export default router;
