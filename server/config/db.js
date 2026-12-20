

    
    import mongoose from "mongoose";

    // Fonction pour connecter notre backend à MongoDB
    const connectDB = async () => {
    try {
        // Établir la connexion à MongoDB
        await mongoose.connect(process.env.MONGODB_URI);

        // Afficher un message si la connexion réussit
        console.log("Connexion à MongoDB réussie !");
    } catch (error) {
        // Afficher l'erreur si la connexion échoue
        console.error("Erreur de connexion MongoDB :", error.message);

        // Arrêter le serveur si la base de données est inaccessible
        process.exit(1);
    }
    };

    // Exporter la fonction pour l'utiliser dans server.js
    export default connectDB;
