import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/components/legal-page";
import { legalContent } from "@/data/legal";
import { pageHead } from "@/lib/seo";
export const Route = createFileRoute("/disclaimer")({
  component: () => <LegalPage kind="disclaimer" />,
  head: () =>
    pageHead(
      legalContent["disclaimer"].title,
      legalContent["disclaimer"].description,
      "/disclaimer",
    ),
});
