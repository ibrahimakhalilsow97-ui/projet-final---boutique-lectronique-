
import express from "express";
import mongoose from "mongoose";

// Importer le modèle Product
import Product from "../models/Product.js";

// Importer le modèle Category
import Category from "../models/Category.js";

// Importer les middlewares d'authentification
import { requireAdmin, requireAuth } from "../middlewares/auth.js";

// Créer un routeur Express
const router = express.Router();

const parseBoolean = (value) => {
    if (value === "true") return true;
    if (value === "false") return false;
    return undefined;
};

const parseNumber = (value) => {
    if (value === undefined || value === "") return undefined;
    const number = Number(value);
    return Number.isFinite(number) ? number : NaN;
};


// GET : récupérer tous les produits (actifs par défaut)
router.get("/", async (req, res) => {
    try {
        const includeInactive = req.query.includeInactive === "true";
        const filter = includeInactive ? {} : { isActive: true };

        if (req.query.category) {
            if (!mongoose.isValidObjectId(req.query.category)) {
                return res.status(400).json({
                    message: "Identifiant de catégorie invalide"
                });
            }
            filter.category = req.query.category;
        }

        const inStock = parseBoolean(req.query.inStock);
        if (inStock === true) {
            filter.stock = { ...(filter.stock || {}), $gt: 0 };
        } else if (inStock === false) {
            filter.stock = { ...(filter.stock || {}), $lte: 0 };
        }

        const minPrice = parseNumber(req.query.minPrice);
        const maxPrice = parseNumber(req.query.maxPrice);

        if (Number.isNaN(minPrice) || Number.isNaN(maxPrice)) {
            return res.status(400).json({
                message: "Les filtres de prix doivent être des nombres valides"
            });
        }

        if (minPrice !== undefined || maxPrice !== undefined) {
            filter.price = {};
            if (minPrice !== undefined) filter.price.$gte = minPrice;
            if (maxPrice !== undefined) filter.price.$lte = maxPrice;
        }

        if (req.query.search && String(req.query.search).trim() !== "") {
            const search = String(req.query.search).trim();
            filter.$or = [
                { name: { $regex: search, $options: "i" } },
                { description: { $regex: search, $options: "i" } },
                { reference: { $regex: search, $options: "i" } }
            ];
        }

        const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
        const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);
        const skip = (page - 1) * limit;

        const [products, total] = await Promise.all([
            Product.find(filter)
                .populate("category")
                .sort({ createdAt: -1, _id: -1 })
                .skip(skip)
                .limit(limit),
            Product.countDocuments(filter)
        ]);

        res.status(200).json({
            message: "Liste des produits récupérée avec succès",
            products,
            pagination: {
                total,
                page,
                limit,
                pages: Math.ceil(total / limit) || 1
            }
        });

    } catch (error) {
        res.status(500).json({
            message: "Erreur lors de la récupération des produits",
            error: error.message
        });
    }
});


// GET : récupérer un produit par son identifiant
router.get("/:id", async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                message: "Identifiant du produit invalide"
            });
        }

        const product = await Product.findById(req.params.id)
            .populate("category");

        if (!product) {
            return res.status(404).json({
                message: "Produit introuvable"
            });
        }

        res.status(200).json({
            message: "Produit récupéré avec succès",
            product
        });

    } catch (error) {
        res.status(500).json({
            message: "Erreur lors de la récupération du produit",
            error: error.message
        });
    }
});


// PATCH : modifier les informations d'un produit (référence immuable)
router.patch("/:id", requireAuth, requireAdmin, async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                message: "Identifiant du produit invalide"
            });
        }

        // Champs modifiables (la référence et la catégorie sont immuables)
        const { name, description, price, stock, image, isActive } = req.body;
        const updates = {};

        if (name !== undefined) updates.name = name;
        if (description !== undefined) updates.description = description;
        if (price !== undefined) updates.price = price;
        if (stock !== undefined) updates.stock = stock;
        if (image !== undefined) updates.image = image;
        if (isActive !== undefined) updates.isActive = isActive;

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                message: "Aucune donnée valide à modifier"
            });
        }

        // Modifier le produit
        const updatedProduct = await Product.findByIdAndUpdate(
            req.params.id,
            { $set: updates },
            {
                returnDocument: "after",
                runValidators: true
            }
        ).populate("category");

        if (!updatedProduct) {
            return res.status(404).json({
                message: "Produit introuvable"
            });
        }

        res.status(200).json({
            message: "Produit modifié avec succès",
            product: updatedProduct
        });

    } catch (error) {
        if (error.name === "CastError" || error.name === "ValidationError") {
            return res.status(400).json({
                message: "Données de modification invalides",
                error: error.message
            });
        }

        res.status(500).json({
            message: "Erreur lors de la modification du produit",
            error: error.message
        });
    }
});


// PATCH : ajuster le stock d'un produit de manière atomique (delta positif ou négatif)
router.patch("/:id/stock", requireAuth, requireAdmin, async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                message: "Identifiant du produit invalide"
            });
        }

        const { delta } = req.body;

        if (typeof delta !== "number" || !Number.isFinite(delta) || !Number.isInteger(delta)) {
            return res.status(400).json({
                message: "Le champ 'delta' doit être un entier (positif ou négatif)"
            });
        }

        if (delta === 0) {
            return res.status(400).json({
                message: "Le champ 'delta' ne peut pas être 0"
            });
        }

        const filter = { _id: req.params.id, isActive: true };
        if (delta < 0) {
            // Empêcher le stock négatif lors d'un décrément
            filter.stock = { $gte: Math.abs(delta) };
        }

        const updatedProduct = await Product.findOneAndUpdate(
            filter,
            { $inc: { stock: delta } },
            {
                returnDocument: "after",
                runValidators: true
            }
        ).populate("category");

        if (!updatedProduct) {
            const existingProduct = await Product.findById(req.params.id);
            if (!existingProduct) {
                return res.status(404).json({
                    message: "Produit introuvable"
                });
            }
            if (!existingProduct.isActive) {
                return res.status(400).json({
                    message: "Impossible d'ajuster le stock d'un produit désactivé"
                });
            }
            return res.status(400).json({
                message: "Stock insuffisant pour effectuer ce décrément"
            });
        }

        res.status(200).json({
            message: "Stock ajusté avec succès",
            product: updatedProduct
        });

    } catch (error) {
        if (error.name === "CastError" || error.name === "ValidationError") {
            return res.status(400).json({
                message: "Données de stock invalides",
                error: error.message
            });
        }

        res.status(500).json({
            message: "Erreur lors de l'ajustement du stock",
            error: error.message
        });
    }
});


// DELETE : désactiver un produit (soft-delete)
router.delete("/:id", requireAuth, requireAdmin, async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                message: "Identifiant du produit invalide"
            });
        }

        const product = await Product.findById(req.params.id);

        if (!product) {
            return res.status(404).json({
                message: "Produit introuvable"
            });
        }

        if (!product.isActive) {
            return res.status(200).json({
                message: "Produit déjà désactivé",
                product
            });
        }

        product.isActive = false;
        await product.save();
        await product.populate("category");

        res.status(200).json({
            message: "Produit désactivé avec succès (soft-delete)",
            product
        });

    } catch (error) {
        res.status(500).json({
            message: "Erreur lors de la désactivation du produit",
            error: error.message
        });
    }
});


// POST : enregistrer un nouveau produit
router.post("/", requireAuth, requireAdmin, async (req, res) => {
    try {
        // Récupérer les données envoyées
        const {
            name,
            description,
            price,
            categoryId,
            reference,
            stock,
            image
        } = req.body;

        if (!mongoose.isValidObjectId(categoryId)) {
            return res.status(400).json({
                message: "Identifiant de catégorie invalide"
            });
        }

        // Vérifier que la catégorie existe et qu'elle est active
        const category = await Category.findOne({
            _id: categoryId,
            isActive: true
        });

        if (!category) {
            return res.status(400).json({
                message: "Catégorie inexistante ou inactive"
            });
        }

        let productReference;

        // Vérifier si une référence a été saisie manuellement
        if (reference && String(reference).trim() !== "") {

            // Conserver la référence saisie (normalisée, immuable ensuite)
            productReference = String(reference).trim().toUpperCase();

        } else {

            // Incrémenter le compteur de la catégorie
            const updatedCategory = await Category.findOneAndUpdate(
                {
                    _id: category._id,
                    isActive: true
                },
                {
                    $inc: { lastReferenceNumber: 1 }
                },
                {
                    returnDocument: "after"
                }
            );

            if (!updatedCategory) {
                return res.status(400).json({
                    message: "Catégorie inexistante ou inactive"
                });
            }

            // Générer la référence automatiquement
            const number = String(
                updatedCategory.lastReferenceNumber
            ).padStart(3, "0");

            productReference = `${updatedCategory.prefix}-${number}`;
        }

        // Créer le nouveau produit
        const newProduct = new Product({
            name,
            reference: productReference,
            description,
            price,
            category: category._id,
            stock,
            image
        });

        // Enregistrer le produit dans MongoDB
        const savedProduct = await newProduct.save();
        await savedProduct.populate("category");

        res.status(201).json({
            message: "Produit enregistré avec succès",
            product: savedProduct
        });

    } catch (error) {

        // Gérer les erreurs d'identifiant
        if (error.name === "CastError") {
            return res.status(400).json({
                message: "Identifiant invalide",
                error: error.message
            });
        }

        // Gérer les erreurs de validation
        if (error.name === "ValidationError") {
            return res.status(400).json({
                message: "Données du produit invalides",
                error: error.message
            });
        }

        // Gérer les références déjà utilisées
        if (error.code === 11000) {
            return res.status(409).json({
                message: "Cette référence commerciale existe déjà"
            });
        }

        res.status(500).json({
            message: "Erreur lors de l'enregistrement du produit",
            error: error.message
        });
    }
});


// Exporter le routeur
export default router;
