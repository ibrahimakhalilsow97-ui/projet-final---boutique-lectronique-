
// Middleware obsolète conservé temporairement pour compatibilité.
// L'authentification réelle utilise maintenant JWT (middlewares/auth.js).
const checkAccess = (req, res, next) => {
  return res.status(401).json({
    message: "Authentification requise"
  });
};

export default checkAccess;
