import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { rateLimit } from "express-rate-limit";

const router = express.Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: "Trop de tentatives de connexion. Réessayez plus tard."
  }
});

router.post("/login", loginLimiter, async (req, res) => {
  try {
    const { email, password } = req.body || {};

    if (!email || !password) {
      return res.status(400).json({
        message: "Email et mot de passe requis"
      });
    }

    const adminEmail = process.env.ADMIN_EMAIL;
    const adminPasswordHash = process.env.ADMIN_PASSWORD_HASH;
    const jwtSecret = process.env.JWT_SECRET;

    if (!adminEmail || !adminPasswordHash || !jwtSecret) {
      return res.status(500).json({
        message: "Configuration d'authentification incomplète sur le serveur"
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const expectedEmail = String(adminEmail).trim().toLowerCase();

    if (normalizedEmail !== expectedEmail) {
      return res.status(401).json({
        message: "Identifiants invalides"
      });
    }

    const passwordMatch = await bcrypt.compare(String(password), adminPasswordHash);
    if (!passwordMatch) {
      return res.status(401).json({
        message: "Identifiants invalides"
      });
    }

    const token = jwt.sign(
      { email: expectedEmail, role: "admin" },
      jwtSecret,
      { expiresIn: process.env.JWT_EXPIRES_IN || "1d" }
    );

    return res.status(200).json({
      message: "Connexion réussie",
      token,
      user: {
        email: expectedEmail,
        role: "admin"
      }
    });
  } catch (error) {
    return res.status(500).json({
      message: "Erreur lors de la connexion",
      error: error.message
    });
  }
});

router.get("/me", async (req, res) => {
  const authHeader = req.headers.authorization || "";
  const [scheme, token] = authHeader.split(" ");

  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({ message: "Authentification requise" });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    return res.status(200).json({
      user: {
        email: payload.email,
        role: payload.role
      }
    });
  } catch (error) {
    return res.status(401).json({ message: "Token invalide ou expiré" });
  }
});

export default router;

