
import mongoose from "mongoose";

// Définir la structure et les règles de validation d'un produit
const productSchema = new mongoose.Schema({

    // Nom du produit
    name: {
        type: String,
        required: true,
        trim: true,
        minlength: 2
    },

    // Référence commerciale unique du produit (immuable après création)
    reference: {
        type: String,
        unique: true,
        trim: true,
        uppercase: true,
        sparse: true,
        immutable: true
    },

    // Description du produit
    description: {
        type: String,
        required: true,
        trim: true
    },

    // Prix en FCFA
    price: {
        type: Number,
        required: true,
        min: 0
    },

    // Relier le produit à une catégorie MongoDB
    category: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Category",
        required: true,
        immutable: true
    },

    // Quantité disponible
    stock: {
        type: Number,
        required: true,
        default: 0,
        min: 0
    },

    // Image du produit (URL)
    image: {
        type: String,
        default: "",
        trim: true
    },

    // Permet de désactiver un produit sans le supprimer (soft-delete)
    isActive: {
        type: Boolean,
        default: true
    }

}, { timestamps: true });

// Créer le modèle Product à partir du schéma
const Product = mongoose.model("Product", productSchema);

// Rendre le modèle accessible aux autres fichiers
export default Product;
