/** Saisie des poids et répétitions, au clavier français. */

/** La virgule vaut le point décimal. Rend null si la saisie n'est pas utilisable. */
export function parseWeight(text: string): number | null {
  const cleaned = text.replace(',', '.').trim();
  if (cleaned === '') return null;
  const n = Number(cleaned);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

export function parseReps(text: string): number | null {
  const cleaned = text.trim();
  if (cleaned === '') return null;
  const n = Number.parseInt(cleaned, 10);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

/** Valeur d'un champ : virgule à l'affichage, vide quand il n'y a rien. */
export const displayValue = (v: number | null): string =>
  v === null ? '' : String(v).replace('.', ',');
