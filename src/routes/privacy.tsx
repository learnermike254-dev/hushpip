import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/components/legal-page";
import { legalContent } from "@/data/legal";
import { pageHead } from "@/lib/seo";
export const Route = createFileRoute("/privacy")({
  component: () => <LegalPage kind="privacy" />,
  head: () =>
    pageHead(legalContent["privacy"].title, legalContent["privacy"].description, "/privacy"),
});
