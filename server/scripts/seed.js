import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { randomBytes } from "crypto";
import Category from "../models/Category.js";
import Product from "../models/Product.js";

const args = new Set(process.argv.slice(2));
const shouldReset = args.has("--reset");
const adminPassword = process.env.SEED_ADMIN_PASSWORD || "admin";
const adminEmail = (process.env.ADMIN_EMAIL || "ibrahimakhalilsow97@gmail.com").trim().toLowerCase();

const categoriesSeed = [
  { name: "Smartphones", prefix: "PHONE" },
  { name: "Ordinateurs", prefix: "LAP" },
  { name: "Audio", prefix: "AUD" },
  { name: "Accessoires", prefix: "ACC" }
];

const productsSeed = [
  {
    name: "Samsung Galaxy A15",
    categoryPrefix: "PHONE",
    description: "Smartphone fiable avec écran lumineux, grande autonomie et performances fluides pour le quotidien.",
    price: 145000,
    stock: 12,
    image: "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=1200&q=80"
  },
  {
    name: "iPhone 13",
    categoryPrefix: "PHONE",
    description: "iPhone performant avec excellente qualité photo, fluidité iOS et finition premium.",
    price: 420000,
    stock: 6,
    image: "https://images.unsplash.com/photo-1592750475338-74b7b21085ab?auto=format&fit=crop&w=1200&q=80"
  },
  {
    name: "HP Pavilion 15",
    categoryPrefix: "LAP",
    description: "Ordinateur portable polyvalent pour études, bureautique et multimédia avec écran 15 pouces.",
    price: 485000,
    stock: 8,
    image: "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=1200&q=80"
  },
  {
    name: "MacBook Air M1",
    categoryPrefix: "LAP",
    description: "Ultrabook léger et rapide, idéal pour la productivité, la création et la mobilité.",
    price: 690000,
    stock: 4,
    image: "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=1200&q=80"
  },
  {
    name: "Casque Bluetooth JBL",
    categoryPrefix: "AUD",
    description: "Casque sans fil confortable avec son puissant et basses profondes pour la musique au quotidien.",
    price: 45000,
    stock: 15,
    image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=1200&q=80"
  },
  {
    name: "Écouteurs Sans Fil AirSound",
    categoryPrefix: "AUD",
    description: "Écouteurs compacts avec connexion rapide, bon rendu vocal et boîtier de charge pratique.",
    price: 30000,
    stock: 20,
    image: "https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=1200&q=80"
  },
  {
    name: "Souris Sans Fil Logitech",
    categoryPrefix: "ACC",
    description: "Souris ergonomique sans fil, précise et confortable pour le bureau comme pour la maison.",
    price: 15000,
    stock: 25,
    image: "https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?auto=format&fit=crop&w=1200&q=80"
  },
  {
    name: "Clavier USB Compact",
    categoryPrefix: "ACC",
    description: "Clavier compact et réactif, idéal pour un poste de travail propre et efficace.",
    price: 18000,
    stock: 18,
    image: "https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=1200&q=80"
  },
  {
    name: "Montre Connectée FitPro",
    categoryPrefix: "ACC",
    description: "Montre connectée pour suivre l'activité quotidienne avec notifications et design moderne.",
    price: 35000,
    stock: 10,
    image: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1200&q=80"
  },
  {
    name: "Chargeur Rapide USB-C 25W",
    categoryPrefix: "ACC",
    description: "Chargeur rapide compatible USB-C pour smartphone et accessoires, format compact.",
    price: 12000,
    stock: 30,
    image: "https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=1200&q=80"
  }
];

async function upsertCategory(seed) {
  const existing = await Category.findOne({ prefix: seed.prefix });
  if (existing) {
    existing.name = seed.name;
    existing.prefix = seed.prefix;
    existing.isActive = true;
    await existing.save();
    return { category: existing, created: false };
  }

  const category = await Category.create({
    name: seed.name,
    prefix: seed.prefix,
    isActive: true,
    lastReferenceNumber: 0
  });

  return { category, created: true };
}

async function upsertProduct(seed, category) {
  const existing = await Product.findOne({ name: seed.name, category: category._id });

  if (existing) {
    existing.description = seed.description;
    existing.price = seed.price;
    existing.stock = seed.stock;
    existing.image = seed.image;
    existing.isActive = true;
    await existing.save();
    return { product: existing, created: false };
  }

  const updatedCategory = await Category.findOneAndUpdate(
    { _id: category._id, isActive: true },
    { $inc: { lastReferenceNumber: 1 } },
    { returnDocument: "after" }
  );

  const reference = `${updatedCategory.prefix}-${String(updatedCategory.lastReferenceNumber).padStart(3, "0")}`;

  const product = await Product.create({
    name: seed.name,
    reference,
    description: seed.description,
    price: seed.price,
    category: category._id,
    stock: seed.stock,
    image: seed.image,
    isActive: true
  });

  return { product, created: true };
}

async function main() {
  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI manquant dans le fichier .env");
  }

  await mongoose.connect(process.env.MONGODB_URI);
  console.log("Connexion MongoDB OK (seed)");

  if (shouldReset) {
    await Product.deleteMany({});
    await Category.deleteMany({});
    console.log("Reset effectué: produits et catégories supprimés");
  }

  const categoryMap = new Map();
  let categoriesCreated = 0;
  let productsCreated = 0;
  let productsUpdated = 0;

  for (const seed of categoriesSeed) {
    const { category, created } = await upsertCategory(seed);
    categoryMap.set(seed.prefix, category);
    if (created) categoriesCreated += 1;
  }

  for (const seed of productsSeed) {
    const category = categoryMap.get(seed.categoryPrefix);
    if (!category) throw new Error(`Catégorie introuvable pour le préfixe ${seed.categoryPrefix}`);
    const { created } = await upsertProduct(seed, category);
    if (created) productsCreated += 1;
    else productsUpdated += 1;
  }

  const adminPasswordHash = await bcrypt.hash(adminPassword, 10);

  console.log("");
  console.log("Seed terminé avec succès.");
  console.log(`Catégories créées: ${categoriesCreated}`);
  console.log(`Produits créés: ${productsCreated}`);
  console.log(`Produits mis à jour: ${productsUpdated}`);
  console.log("");
  console.log("Compte admin (config actuelle attendue):");
  console.log(`ADMIN_EMAIL=${adminEmail}`);
  console.log(`ADMIN_PASSWORD_HASH=${adminPasswordHash}`);
  console.log(`(Mot de passe seed utilisé pour le hash: ${adminPassword})`);
}

main()
  .catch((error) => {
    console.error("Erreur seed:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect().catch(() => {});
  });
