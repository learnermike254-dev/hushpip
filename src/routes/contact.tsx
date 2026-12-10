import { createFileRoute, Link } from "@tanstack/react-router";
import { Mail, ArrowUpRight } from "lucide-react";
import { pageHead } from "@/lib/seo";
import { siteConfig } from "@/site.config";
import { Button } from "@/components/ui/button";
export const Route = createFileRoute("/contact")({
  component: Contact,
  head: () =>
    pageHead(
      "Contact the editorial desk",
      "Questions, corrections, and publishing inquiries for the HushPip editorial desk.",
      "/contact",
    ),
});
function Contact() {
  return (
    <article className="read-layout">
      <span className="tag text-primary">LET’S KEEP IT CLEAR</span>
      <h1>Contact the editorial desk.</h1>
      <p className="text-muted-foreground leading-relaxed text-base">
        A question about a story? A correction we should consider? We welcome thoughtful feedback.
      </p>
      <div className="executive">
        <Mail className="text-primary mb-4" />
        <h2>Questions & corrections</h2>
        {siteConfig.contactEmail ? (
          <>
            <p className="text-muted-foreground leading-relaxed text-sm mb-5">
              Include the article’s title or URL and the source supporting your correction. Please
              do not send passwords, wallet passphrases, or private financial records.
            </p>
            <Button asChild>
              <a href={`mailto:${siteConfig.contactEmail}`}>
                {siteConfig.contactEmail}
                <ArrowUpRight />
              </a>
            </Button>
          </>
        ) : (
          <p className="text-muted-foreground leading-relaxed text-sm">
            The publisher’s verified contact address has not yet been added to this sample edition.
            No contact submissions are being collected.
          </p>
        )}
      </div>
      <div className="prose">
        <h2>Before you get in touch</h2>
        <p>
          HushPip cannot provide personalized trading recommendations or resolve disputes with
          brokers, lenders, exchanges, or wallet providers. Contact the relevant provider through a
          verified official channel.
        </p>
        <h2>Newsletter requests</h2>
        <p>
          Want the quiet brief by email? Write to{" "}
          <a
            href={`mailto:${siteConfig.contactEmail}?subject=Newsletter%20request`}
            className="text-primary"
          >
            {siteConfig.contactEmail}
          </a>
          . This edition has no automated mailing list, so requests are answered by hand.
        </p>
        <h2>Commercial inquiries</h2>
        <p>
          Any advertising or affiliate arrangement must be clearly disclosed and must not compromise
          the explanation of financial risks. No paid partnerships are active in this edition.
        </p>
      </div>
      <Link to="/about" className="text-primary text-xs mt-7 inline-flex items-center gap-2">
        More about HushPip <ArrowUpRight size={13} />
      </Link>
    </article>
  );
}
