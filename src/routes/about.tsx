import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/components/legal-page";
import { legalContent } from "@/data/legal";
import { pageHead } from "@/lib/seo";
export const Route = createFileRoute("/about")({
  component: () => <LegalPage kind="about" />,
  head: () => pageHead(legalContent["about"].title, legalContent["about"].description, "/about"),
});
