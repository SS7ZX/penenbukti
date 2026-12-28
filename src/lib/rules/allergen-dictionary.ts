const PATTERNS = {
  kacang_tanah: /\b(kacang[ _]tanah|peanuts?)\b/,
  kacang_pohon: /\b(kacang[ _](mede|mete|pohon)|mede|mete|almond|kenari|hazelnuts?|pistachio|walnuts?|cashews?|tree[ _]nuts?)\b/,
  kedelai: /\b(kedelai|soy(a|bean)?|kecap|tahu|tempe)\b/,
  susu: /\b(susu|whey|kasein|casein|mentega|keju|laktosa|lactose|milk|dairy)\b/,
  gluten: /\b(gluten|gandum|terigu|barley|rye|malt|oats?|wheat)\b/,
  wijen: /\b(wijen|sesame|tahini)\b/,
  telur: /\b(telur|albumin|mayo(nnaise)?|eggs?)\b/,
  seafood: /\b(seafood|ikan|udang|kepiting|kerang|krustasea|shellfish|fish)\b/,
} as const;

export type Allergen = keyof typeof PATTERNS;

/** Returns every canonical allergen mentioned in the text. */
export function findAllergens(text: string): Allergen[] {
  // Plant-based names that are not dairy.
  const clean = text.toLowerCase().replace(/\bmentega (kakao|kacang)/g, "$1").replace(/\bsusu (kedelai|almond)/g, "$1");
  return (Object.keys(PATTERNS) as Allergen[]).filter((key) => PATTERNS[key].test(clean));
}
