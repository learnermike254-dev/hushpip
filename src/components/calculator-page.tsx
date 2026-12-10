import { useState } from "react";
import { Calculator, Wallet } from "lucide-react";
import { loanPayment, pipPosition } from "@/lib/calculators";
import { posts } from "@/lib/content";
import { ArticleCard } from "@/components/editorial";
const money = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);
function NumericInput({
  label,
  value,
  onChange,
  min = 0,
  step = "any",
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
  min?: number;
  step?: string;
}) {
  return (
    <label className="input-label">
      {label}
      <input
        type="number"
        min={min}
        step={step}
        value={Number.isNaN(value) ? "" : value}
        onChange={(e) => onChange(e.target.value === "" ? NaN : Number(e.target.value))}
      />
    </label>
  );
}
export function CalculatorPage({ kind }: { kind: "loan" | "pip" }) {
  const [principal, setPrincipal] = useState(250000),
    [rate, setRate] = useState(6.5),
    [years, setYears] = useState(30),
    [account, setAccount] = useState(10000),
    [risk, setRisk] = useState(1),
    [stop, setStop] = useState(20),
    [pair, setPair] = useState("EUR/USD"),
    [quoteRate, setQuoteRate] = useState(150);
  const loan = loanPayment(principal, rate, years),
    pip = pipPosition(account, risk, stop, pair, pair.endsWith("JPY") ? quoteRate : 1);
  const isLoan = kind === "loan";
  const related = posts.filter((p) => p.category === (isLoan ? "Investing" : "Forex")).slice(0, 2);
  return (
    <div className="container">
      <header className="page-heading">
        <span className="tag text-primary">A LITTLE CLARITY, CALCULATED</span>
        <h1>{isLoan ? "Loan & Mortgage Calculator" : "Pip & Position-Size Calculator"}</h1>
        <p>
          {isLoan
            ? "See the monthly payment, total interest, and true cost of borrowing."
            : "Build a position around your risk limit—not the other way around."}
        </p>
      </header>
      <section className="calc-layout">
        <div className="calc-form">
          <h2 className="font-display text-lg flex gap-2 items-center mb-7">
            {isLoan ? <Wallet className="text-primary" /> : <Calculator className="text-primary" />}
            {isLoan ? "Your loan details" : "Your trade setup"}
          </h2>
          {isLoan ? (
            <>
              <NumericInput label="Loan amount (USD)" value={principal} onChange={setPrincipal} />
              <NumericInput label="Annual interest rate (%)" value={rate} onChange={setRate} />
              <NumericInput
                label="Loan term (years)"
                value={years}
                onChange={setYears}
                min={1}
                step="1"
              />
            </>
          ) : (
            <>
              <NumericInput label="Account balance (USD)" value={account} onChange={setAccount} />
              <NumericInput label="Risk per trade (%)" value={risk} onChange={setRisk} />
              <NumericInput label="Stop-loss distance (pips)" value={stop} onChange={setStop} />
              <label className="input-label">
                Currency pair
                <select value={pair} onChange={(e) => setPair(e.target.value)}>
                  <option>EUR/USD</option>
                  <option>GBP/USD</option>
                  <option>AUD/USD</option>
                  <option>USD/JPY</option>
                </select>
              </label>
              {pair.endsWith("JPY") && (
                <NumericInput
                  label="JPY per 1 USD (current rate)"
                  value={quoteRate}
                  onChange={setQuoteRate}
                />
              )}
            </>
          )}
          <p className="text-[10px] text-muted-foreground leading-relaxed">
            {isLoan
              ? "Estimate assumes a fixed rate and monthly payments. Taxes, insurance, and lender fees are excluded."
              : "Standard lot = 100,000 base units. Account currency is USD. Results exclude spreads, commissions, and slippage."}
          </p>
        </div>
        <div className="calc-result" aria-live="polite">
          {isLoan ? (
            loan ? (
              <>
                <span className="tag text-muted-foreground">ESTIMATED MONTHLY PAYMENT</span>
                <div className="result-value">{money(loan.monthly)}</div>
                <div className="result-line">
                  <span>Principal</span>
                  <strong>{money(principal)}</strong>
                </div>
                <div className="result-line">
                  <span>Total interest</span>
                  <strong>{money(loan.interest)}</strong>
                </div>
                <div className="result-line">
                  <span>Total repayment</span>
                  <strong>{money(loan.total)}</strong>
                </div>
                <div className="result-line">
                  <span>Number of payments</span>
                  <strong>{years * 12}</strong>
                </div>
                <div className="mt-7">
                  <span className="text-xs text-muted-foreground">Principal vs. interest</span>
                  <div
                    className="h-5 flex rounded-sm overflow-hidden mt-3"
                    role="img"
                    aria-label={`${((principal / loan.total) * 100).toFixed(1)} percent principal, ${((loan.interest / loan.total) * 100).toFixed(1)} percent interest`}
                  >
                    <svg width="100%" height="20" preserveAspectRatio="none" viewBox="0 0 100 20">
                      <rect
                        width={(principal / loan.total) * 100}
                        height="20"
                        className="fill-primary"
                      />
                      <rect
                        x={(principal / loan.total) * 100}
                        width={(loan.interest / loan.total) * 100}
                        height="20"
                        className="fill-pi"
                      />
                    </svg>
                  </div>
                  <div className="flex justify-between text-[10px] mt-2">
                    <span className="text-primary">Principal</span>
                    <span className="text-pi">Interest</span>
                  </div>
                </div>
              </>
            ) : (
              <p className="text-negative">
                Enter a positive loan amount and term, with a nonnegative rate.
              </p>
            )
          ) : pip ? (
            <>
              <span className="tag text-muted-foreground">POSITION SIZE · STANDARD LOTS</span>
              <div className="result-value">
                {pip.lots.toFixed(3)} <span className="text-xl">lots</span>
              </div>
              <div className="result-line">
                <span>Maximum planned risk</span>
                <strong>{money(pip.risk)}</strong>
              </div>
              <div className="result-line">
                <span>Pip value / standard lot</span>
                <strong>{money(pip.pipValue)}</strong>
              </div>
              <div className="result-line">
                <span>Pip value / your position</span>
                <strong>{money(pip.pipValue * pip.lots)}</strong>
              </div>
              <div className="result-line">
                <span>Stop-loss distance</span>
                <strong>{stop} pips</strong>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed mt-6">
                Round down to your broker’s supported lot increment to stay within your planned cash
                risk. A stop-loss order does not guarantee its execution price.
              </p>
            </>
          ) : (
            <p className="text-negative">
              Enter positive values and a risk percentage of no more than 100%.
            </p>
          )}
        </div>
      </section>
      <section className="prose mt-12 max-w-3xl">
        <h2>
          {isLoan
            ? "Understand the cost, not just the payment."
            : "Why position size comes before the trade."}
        </h2>
        <p>
          {isLoan
            ? "A fixed-rate amortizing loan spreads principal and interest over the repayment term. Early payments generally contain more interest; later payments reduce more principal. The calculator applies the standard monthly amortization formula, using the annual rate divided by twelve and the number of years multiplied by twelve. At zero interest, the payment is simply principal divided by the number of payments."
            : "The amount at risk is your account balance multiplied by your chosen risk percentage. Divide that cash risk by the stop-loss distance and the pip value per standard lot to estimate position size. A wider stop means a smaller position when the cash-risk limit stays the same."}
        </p>
        <p>
          {isLoan
            ? "A lower monthly payment can hide a higher total borrowing cost when the repayment period is extended. Compare fees and APR with the lender, and account separately for insurance and taxes. For variable-rate loans, rerun this estimate using plausible future rates."
            : "For USD-quoted pairs, one pip on a standard lot is $10. For USD/JPY, the pip value is 1,000 JPY converted to USD at the rate you enter. Prices and conversion rates change, so confirm your calculation with your broker before submitting an order."}
        </p>
        <p>These calculations are educational estimates, not personalized financial advice.</p>
      </section>
      <section className="mt-10">
        <h2 className="section-title mb-5">A little more perspective.</h2>
        <div className="articles-grid max-w-4xl">
          {related.map((p) => (
            <ArticleCard key={p.id} post={p} />
          ))}
        </div>
      </section>
    </div>
  );
}
