import jwt from "jsonwebtoken";

export const requireAuth = (req, res, next) => {
  const authHeader = req.headers.authorization || "";
  const [scheme, token] = authHeader.split(" ");

  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({
      message: "Authentification requise"
    });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = payload;
    next();
  } catch (error) {
    return res.status(401).json({
      message: "Token invalide ou expiré"
    });
  }
};

export const requireAdmin = (req, res, next) => {
  const adminRoles = ["admin", "super_admin", "manager", "support"];
  if (!req.user || !adminRoles.includes(req.user.role)) {
    return res.status(403).json({
      message: "Accès administrateur requis"
    });
  }

  next();
};
