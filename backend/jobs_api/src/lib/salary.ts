/**
 * Parses free-text salaries ("$80k - $100k", "€60,000 per year", "40-50 USD/hour") into a
 * structured range. Unparseable text → null (the app then shows nothing, never a wrong number).
 */
export interface Salary {
  min: number | null;
  max: number | null;
  currency: string | null; // ISO 4217
  period: 'year' | 'month' | 'hour' | null;
}

const CURRENCIES: ReadonlyArray<readonly [RegExp, string]> = [
  [/\$|usd/i, 'USD'],
  [/€|eur/i, 'EUR'],
  [/£|gbp/i, 'GBP'],
  [/chf/i, 'CHF'],
  [/cad/i, 'CAD'],
];

export function parseSalary(text: string | null): Salary | null {
  if (!text) return null;
  const amounts = [...text.matchAll(/(\d[\d,.]*)\s*(k)?/gi)]
    .map(([, num, k]) => {
      const value = Number.parseFloat(num!.replace(/,/g, ''));
      return k ? value * 1000 : value;
    })
    .filter((n) => Number.isFinite(n) && n > 0);
  if (amounts.length === 0) return null;

  const lower = text.toLowerCase();
  const period = /hour|hr\b|\/h\b/.test(lower)
    ? 'hour'
    : /month|\/mo\b/.test(lower)
      ? 'month'
      : /year|annual|yr\b|p\.a\.|\bk\b/.test(lower) || Math.max(...amounts) >= 10_000
        ? 'year'
        : null;

  return {
    min: Math.min(...amounts),
    max: amounts.length > 1 ? Math.max(...amounts) : null,
    currency: CURRENCIES.find(([re]) => re.test(text))?.[1] ?? null,
    period,
  };
}
