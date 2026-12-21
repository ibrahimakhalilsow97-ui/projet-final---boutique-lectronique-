import { createContext, useContext, useEffect, useMemo, useState } from "react";

const CartContext = createContext(null);
const CART_KEY = "electronik_cart_v1";

function loadCart() {
  try {
    const raw = localStorage.getItem(CART_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item) => item && item.productId && Number(item.quantity) > 0)
      .map((item) => ({
        productId: String(item.productId),
        name: String(item.name || "Produit"),
        price: Number(item.price || 0),
        image: item.image || "",
        reference: item.reference || "",
        stock: Number(item.stock ?? 0),
        quantity: Math.max(1, Math.floor(Number(item.quantity || 1)))
      }));
  } catch {
    return [];
  }
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(loadCart);

  useEffect(() => {
    localStorage.setItem(CART_KEY, JSON.stringify(items));
  }, [items]);

  const addItem = (product, qty = 1) => {
    const quantity = Math.max(1, Math.floor(Number(qty || 1)));
    setItems((prev) => {
      const idx = prev.findIndex((i) => i.productId === product._id);
      if (idx === -1) {
        return [
          ...prev,
          {
            productId: product._id,
            name: product.name,
            price: Number(product.price || 0),
            image: product.image || "",
            reference: product.reference || "",
            stock: Number(product.stock ?? 0),
            quantity
          }
        ];
      }
      const next = [...prev];
      const current = next[idx];
      const max = Number(product.stock ?? current.stock ?? 0);
      const newQty = Math.min(current.quantity + quantity, max > 0 ? max : current.quantity + quantity);
      next[idx] = { ...current, quantity: newQty, stock: max || current.stock, price: Number(product.price ?? current.price) };
      return next;
    });
  };

  const updateQuantity = (productId, quantity) => {
    const qty = Math.floor(Number(quantity));
    setItems((prev) => {
      if (!Number.isFinite(qty) || qty <= 0) return prev.filter((i) => i.productId !== productId);
      return prev.map((i) => {
        if (i.productId !== productId) return i;
        const max = Number(i.stock || 0);
        return { ...i, quantity: max > 0 ? Math.min(qty, max) : qty };
      });
    });
  };

  const removeItem = (productId) => {
    setItems((prev) => prev.filter((i) => i.productId !== productId));
  };

  const clearCart = () => setItems([]);

  const totalItems = useMemo(() => items.reduce((sum, item) => sum + item.quantity, 0), [items]);
  const totalAmount = useMemo(() => items.reduce((sum, item) => sum + item.quantity * Number(item.price || 0), 0), [items]);

  const value = {
    items,
    addItem,
    updateQuantity,
    removeItem,
    clearCart,
    totalItems,
    totalAmount
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart doit être utilisé dans CartProvider");
  return ctx;
}
