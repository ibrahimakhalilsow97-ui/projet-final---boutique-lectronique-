
 // Charger les variables du fichier .env
import "dotenv/config";

import express from "express";

// Importer la fonction de connexion MongoDB
import connectDB from "./config/db.js";

// Importer les routes des produits
import productRoutes from "./routes/productRoutes.js";

// Importer les routes des catégories
import categoryRoutes from "./routes/categoryRoutes.js";

// Créer l'application Express
const app = express();

// Définir le port du serveur
const PORT = process.env.PORT || 5000;

// Middleware CORS simple (sans dépendance externe)
app.use((req, res, next) => {
    const origin = process.env.CORS_ORIGIN || "*";

    res.header("Access-Control-Allow-Origin", origin);
    res.header("Access-Control-Allow-Methods", "GET,POST,PATCH,DELETE,OPTIONS");
    res.header("Access-Control-Allow-Headers", "Content-Type, Authorization");

    if (req.method === "OPTIONS") {
        return res.sendStatus(204);
    }

    next();
});

// Permettre au serveur de lire les données JSON
app.use(express.json());

// Route d'accueil du serveur
app.get("/", (req, res) => {
    res.send("Bienvenue sur la boutique Electronik 3.0 !");
});

// Route de vérification technique du backend
app.get("/api/health", (req, res) => {
    res.status(200).json({
        status: "OK",
        message: "Le backend Electronik 3.0 fonctionne correctement"
    });
});

// Connecter les routes des produits à l'API
app.use("/api/products", productRoutes);

// Connecter les routes des catégories à l'API
app.use("/api/categories", categoryRoutes);

// Gérer les routes inconnues
app.use((req, res) => {
    res.status(404).json({
        message: "Route introuvable"
    });
});

// Gestionnaire global des erreurs
app.use((error, req, res, next) => {
    console.error("Erreur serveur :", error);

    if (res.headersSent) {
        return next(error);
    }

    if (error?.type === "entity.parse.failed") {
        return res.status(400).json({
            message: "JSON invalide dans le corps de la requête"
        });
    }

    res.status(500).json({
        message: "Erreur interne du serveur"
    });
});

// Démarrer le serveur après la connexion à MongoDB
const startServer = async () => {
    try {
        // Établir d'abord la connexion à MongoDB
        await connectDB();

        // Démarrer ensuite le serveur Express
        app.listen(PORT, () => {
            console.log(`Serveur Electronik 3.0 lancé sur le port ${PORT}`);
        });

    } catch (error) {
        console.error("Erreur au démarrage du serveur :", error.message);
        process.exit(1);
    }
};

// Lancer le démarrage du serveur
startServer();
