import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";

import { Newsletter } from "@/components/editorial";
import { siteConfig } from "@/site.config";

// The publisher asked that subscribing lead readers to the Telegram channel,
// so the primary call to action must open that channel and nothing else.
describe("Subscribe call to action", () => {
  it("sends the subscribe button to the publisher's Telegram channel", () => {
    render(<Newsletter />);
    const link = screen.getByRole("link", { name: /subscribe on telegram/i });
    expect(link.getAttribute("href")).toBe(siteConfig.socials.telegram);
    expect(link).toHaveAttribute("target", "_blank");
  });

  it("keeps the public feed available as the secondary route", () => {
    render(<Newsletter />);
    const feed = screen.getByRole("link", { name: /read the feed/i });
    expect(feed.getAttribute("href")).toBe("/rss.xml");
    expect(feed).not.toHaveAttribute("target");
  });
});
