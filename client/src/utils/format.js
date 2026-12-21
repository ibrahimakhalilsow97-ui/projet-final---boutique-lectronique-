export function formatPriceFCFA(value) {
  const number = Number(value || 0);
  return new Intl.NumberFormat("fr-FR").format(number) + " FCFA";
}

export function formatDateTime(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("fr-FR");
}

export function shortId(value = "") {
  if (!value) return "—";
  if (value.length <= 10) return value;
  return `${value.slice(0, 6)}...${value.slice(-4)}`;
}
