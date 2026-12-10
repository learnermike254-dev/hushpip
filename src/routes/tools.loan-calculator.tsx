import { createFileRoute } from "@tanstack/react-router";
import { CalculatorPage } from "@/components/calculator-page";
import { pageHead } from "@/lib/seo";
export const Route = createFileRoute("/tools/loan-calculator")({
  component: () => <CalculatorPage kind="loan" />,
  head: () =>
    pageHead(
      "Loan & Mortgage Calculator",
      "Estimate monthly loan payments, total interest, and repayment costs with HushPip’s fixed-rate amortization calculator.",
      "/tools/loan-calculator",
    ),
});
