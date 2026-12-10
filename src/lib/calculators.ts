export function loanPayment(principal: number, annualRate: number, years: number) {
  if (
    !Number.isFinite(principal) ||
    !Number.isFinite(annualRate) ||
    !Number.isFinite(years) ||
    principal <= 0 ||
    annualRate < 0 ||
    years <= 0
  )
    return null;
  const n = years * 12,
    r = annualRate / 100 / 12;
  const monthly = r === 0 ? principal / n : (principal * r) / (1 - Math.pow(1 + r, -n));
  return { monthly, total: monthly * n, interest: monthly * n - principal, principal };
}
export function pipPosition(
  account: number,
  riskPercent: number,
  stopPips: number,
  pair: string,
  quoteRate: number,
) {
  if (
    ![account, riskPercent, stopPips, quoteRate].every(Number.isFinite) ||
    account <= 0 ||
    riskPercent <= 0 ||
    riskPercent > 100 ||
    stopPips <= 0 ||
    quoteRate <= 0
  )
    return null;
  const pipSize = pair.endsWith("JPY") ? 0.01 : 0.0001;
  const pipValue = (100000 * pipSize) / quoteRate;
  const risk = (account * riskPercent) / 100;
  return { lots: risk / (stopPips * pipValue), pipValue, risk };
}
