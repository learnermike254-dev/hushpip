import { createFileRoute } from "@tanstack/react-router";
import { CalculatorPage } from "@/components/calculator-page";
import { pageHead } from "@/lib/seo";
export const Route = createFileRoute("/tools/pip-calculator")({
  component: () => <CalculatorPage kind="pip" />,
  head: () =>
    pageHead(
      "Pip & Position-Size Calculator",
      "Calculate forex lot size, pip value, and cash risk from your USD account balance, risk percentage, and stop-loss distance.",
      "/tools/pip-calculator",
    ),
});
