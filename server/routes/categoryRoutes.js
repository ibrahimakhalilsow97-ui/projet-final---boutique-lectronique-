
import express from "express";
import mongoose from "mongoose";
import Category from "../models/Category.js";
import { requireAdmin, requireAuth } from "../middlewares/auth.js";

const router = express.Router();

// POST : créer une catégorie
router.post("/", requireAuth, requireAdmin, async (req, res) => {
    try {
        const { name, prefix } = req.body;

        const newCategory = new Category({ name, prefix });
        const savedCategory = await newCategory.save();

        res.status(201).json({
            message: "Catégorie créée avec succès",
            category: savedCategory
        });

    } catch (error) {
        if (error.name === "ValidationError") {
            return res.status(400).json({
                message: "Données invalides",
                error: error.message
            });
        }

        if (error.code === 11000) {
            return res.status(409).json({
                message: "Ce nom ou ce préfixe existe déjà"
            });
        }

        res.status(500).json({
            message: "Erreur serveur",
            error: error.message
        });
    }
});

// GET : récupérer toutes les catégories (actives par défaut)
router.get("/", async (req, res) => {
    try {
        const includeInactive = req.query.includeInactive === "true";
        const filter = includeInactive ? {} : { isActive: true };

        const categories = await Category.find(filter).sort({ name: 1 });

        res.status(200).json({
            message: "Liste des catégories récupérée",
            count: categories.length,
            categories
        });

    } catch (error) {
        res.status(500).json({
            message: "Erreur serveur",
            error: error.message
        });
    }
});

// GET : récupérer une catégorie par son identifiant
router.get("/:id", async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                message: "Identifiant de catégorie invalide"
            });
        }

        const category = await Category.findById(req.params.id);

        if (!category) {
            return res.status(404).json({
                message: "Catégorie introuvable"
            });
        }

        res.status(200).json({
            message: "Catégorie récupérée avec succès",
            category
        });

    } catch (error) {
        res.status(500).json({
            message: "Erreur serveur",
            error: error.message
        });
    }
});

// PATCH : modifier une catégorie
router.patch("/:id", requireAuth, requireAdmin, async (req, res) => {
    try {
        const { name, prefix, isActive } = req.body;

        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                message: "Identifiant de catégorie invalide"
            });
        }

        const updates = {};

        if (name !== undefined) updates.name = name;
        if (prefix !== undefined) updates.prefix = prefix;
        if (isActive !== undefined) updates.isActive = isActive;

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                message: "Aucune donnée à modifier"
            });
        }

        const updatedCategory = await Category.findByIdAndUpdate(
            req.params.id,
            { $set: updates },
            {
                returnDocument: "after",
                runValidators: true
            }
        );

        if (!updatedCategory) {
            return res.status(404).json({
                message: "Catégorie introuvable"
            });
        }

        res.status(200).json({
            message: "Catégorie modifiée avec succès",
            category: updatedCategory
        });

    } catch (error) {
        if (error.name === "ValidationError") {
            return res.status(400).json({
                message: "Données invalides",
                error: error.message
            });
        }

        if (error.code === 11000) {
            return res.status(409).json({
                message: "Ce nom ou ce préfixe existe déjà"
            });
        }

        res.status(500).json({
            message: "Erreur serveur",
            error: error.message
        });
    }
});

// DELETE : désactiver une catégorie (soft-delete)
router.delete("/:id", requireAuth, requireAdmin, async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                message: "Identifiant de catégorie invalide"
            });
        }

        const category = await Category.findById(req.params.id);

        if (!category) {
            return res.status(404).json({
                message: "Catégorie introuvable"
            });
        }

        if (!category.isActive) {
            return res.status(200).json({
                message: "Catégorie déjà désactivée",
                category
            });
        }

        category.isActive = false;
        await category.save();

        res.status(200).json({
            message: "Catégorie désactivée avec succès (soft-delete)",
            category
        });

    } catch (error) {
        res.status(500).json({
            message: "Erreur serveur",
            error: error.message
        });
    }
});

export default router;
