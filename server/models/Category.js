
import mongoose from "mongoose";

// Définir la structure et les règles de validation d'une catégorie
const categorySchema = new mongoose.Schema({

    // Nom de la catégorie
    name: {
        type: String,
        required: true,
        unique: true,
        trim: true
    },

    // Préfixe utilisé pour générer les références des produits
    prefix: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        uppercase: true,
        minlength: 2,
        maxlength: 5
    },

    // Numéro de la dernière référence générée dans cette catégorie
    lastReferenceNumber: {
        type: Number,
        default: 0,
        min: 0
    },

    // Permet d'activer ou de désactiver une catégorie (soft-delete)
    isActive: {
        type: Boolean,
        default: true
    }

}, { timestamps: true });

// Créer le modèle Category
const Category = mongoose.model("Category", categorySchema);

// Exporter le modèle pour l'utiliser dans les autres fichiers
export default Category;
