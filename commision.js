// ================================================================
// commission.js — AlphajiriServices commission calculator
// ================================================================

/**
 * Calculate commission and provider net amount
 * Tiers:
 *   Under KSh 2,000      → 15%
 *   KSh 2,000–10,000     → 10%
 *   KSh 10,000–50,000    → 8%
 *   Over KSh 50,000      → 5%
 */
export function calculateCommission(amount) {
  const amt = Number(amount);
  let rate;

  if      (amt < 2000)  rate = 0.15;
  else if (amt < 10000) rate = 0.10;
  else if (amt < 50000) rate = 0.08;
  else                  rate = 0.05;

  const commission   = Math.round(amt * rate);
  const providerNet  = amt - commission;

  return { amount: amt, commission, providerNet, rate: rate * 100 };
}