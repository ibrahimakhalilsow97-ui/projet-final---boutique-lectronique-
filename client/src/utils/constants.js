export const ORDER_STATUS_LABELS = {
  en_attente: "En attente",
  confirmee: "Confirmée",
  livree: "Livrée",
  annulee: "Annulée"
};

export const PAYMENT_STATUS_LABELS = {
  en_attente: "En attente",
  paye: "Payé",
  echoue: "Échoué",
  rembourse: "Remboursé"
};

export const PAYMENT_METHOD_LABELS = {
  cash_on_delivery: "Paiement à la livraison",
  wave: "Wave",
  orange_money: "Orange Money"
};

export const PAYMENT_METHODS = [
  { value: "cash_on_delivery", label: "Paiement à la livraison", hint: "Payez à la réception de votre commande." },
  { value: "wave", label: "Wave", hint: "Paiement mobile (confirmation manuelle par l'admin pour le moment)." },
  { value: "orange_money", label: "Orange Money", hint: "Paiement mobile (confirmation manuelle par l'admin pour le moment)." }
];
