import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/components/legal-page";
import { legalContent } from "@/data/legal";
import { pageHead } from "@/lib/seo";
export const Route = createFileRoute("/terms")({
  component: () => <LegalPage kind="terms" />,
  head: () => pageHead(legalContent["terms"].title, legalContent["terms"].description, "/terms"),
});
