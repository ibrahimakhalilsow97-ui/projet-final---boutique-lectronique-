
    // Middleware de vérification d'accès
    const checkAccess = (req, res, next) => {

    // Simulation : l'accès est autorisé
    const accessGranted = true;

    // Si l'accès est refusé
    if (!accessGranted) {
        return res.status(403).json({
        message: "Accès interdit"
        });
    }

    // Si l'accès est autorisé, continuer
    next();
    };

    // Exporter le middleware
    export default checkAccess;
