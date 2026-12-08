/**
 * Best-effort country detection from free-text locations ("Berlin", "Hamburg, Germany",
 * "USA Only"). Returns ISO 3166-1 alpha-2 or null. Regions like "Europe" or "Worldwide" → null.
 */
const COUNTRY_KEYWORDS: ReadonlyArray<readonly [string, readonly string[]]> = [
  ['DE', ['germany', 'deutschland', 'berlin', 'munich', 'münchen', 'hamburg', 'frankfurt', 'cologne', 'köln', 'stuttgart', 'düsseldorf', 'dusseldorf', 'leipzig', 'dresden', 'hannover', 'nürnberg', 'nuremberg', 'bremen', 'essen', 'dortmund', 'bonn', 'karlsruhe', 'mannheim']],
  ['AT', ['austria', 'österreich', 'vienna', 'wien', 'graz', 'linz', 'salzburg']],
  ['CH', ['switzerland', 'schweiz', 'zurich', 'zürich', 'geneva', 'basel', 'bern']],
  ['NL', ['netherlands', 'amsterdam', 'rotterdam', 'utrecht', 'eindhoven']],
  ['GB', ['united kingdom', 'uk', 'england', 'london', 'manchester', 'edinburgh']],
  ['IE', ['ireland', 'dublin']],
  ['FR', ['france', 'paris', 'lyon']],
  ['ES', ['spain', 'madrid', 'barcelona']],
  ['PT', ['portugal', 'lisbon', 'lisboa', 'porto']],
  ['PL', ['poland', 'warsaw', 'kraków', 'krakow', 'wroclaw']],
  ['TR', ['turkey', 'türkiye', 'turkiye', 'istanbul', 'ankara', 'izmir']],
  ['US', ['united states', 'usa', 'us only', 'u.s.']],
  ['CA', ['canada', 'toronto', 'vancouver']],
];

export function detectCountry(location: string): string | null {
  const text = ` ${location.toLowerCase()} `;
  for (const [code, keywords] of COUNTRY_KEYWORDS) {
    if (keywords.some((k) => new RegExp(`(^|[^a-zà-ÿ])${k.replace(/\./g, '\\.')}($|[^a-zà-ÿ])`).test(text))) return code;
  }
  return null;
}
