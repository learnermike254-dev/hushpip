import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/components/legal-page";
import { legalContent } from "@/data/legal";
import { pageHead } from "@/lib/seo";
export const Route = createFileRoute("/affiliate-disclosure")({
  component: () => <LegalPage kind="affiliate-disclosure" />,
  head: () =>
    pageHead(
      legalContent["affiliate-disclosure"].title,
      legalContent["affiliate-disclosure"].description,
      "/affiliate-disclosure",
    ),
});
