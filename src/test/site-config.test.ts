import { describe, expect, it } from "vitest";

import { siteConfig } from "@/site.config";

// The publisher supplied these exact values; the site renders them as the only
// contact route and the only social channel, so a change here is a real change
// to where readers can reach the desk.
describe("Publication settings", () => {
  it("publishes the contact address the publisher supplied", () => {
    expect(siteConfig.contactEmail).toBe("hushpipsupports@gmail.com");
  });

  it("links the Telegram channel by absolute URL", () => {
    expect(siteConfig.socials.telegram).toBe("https://t.me/hushpipprobot");
  });
});
