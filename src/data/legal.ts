import { siteConfig } from "@/site.config";

export const legalContent = {
  about: {
    title: "A quieter perspective on money.",
    description: "Meet HushPip: thoughtful financial education, without the hype.",
    eyebrow: "ABOUT HUSHPIP",
    content: `## Quiet signals. Smarter money.
HushPip is a financial education publication built around a simple idea: more information is not always more insight. We explain the mechanisms behind currency markets, digital assets, mining, investing, and everyday money decisions so readers can ask better questions.

## What you will find here
Our coverage spans Forex, Crypto, Pi Network, Monero Mining, Investing, and Budgeting & Apps. Each article starts with an executive summary and makes room for uncertainty. Our calculators turn a few clear assumptions into estimates you can inspect and change.

## Our editorial approach
We distinguish facts from interpretation, link to primary references where possible, and avoid promises of returns. Market prices require a reliable source and a timestamp; illustrative prices are labeled as snapshots, not live quotes. Sentiment labels describe the article’s educational perspective, not a recommendation to buy or sell.

## This edition
The current site contains ten educational sample articles and illustrative market snapshots. The articles demonstrate our intended format and do not claim to be breaking news or verified reporting on current prices. Before publishing a live edition, the publisher should review the articles, sources, author details, and dates.

## Independence and responsibility
Advertising and affiliate relationships must be disclosed. No paid partner placements are active in this sample edition. HushPip does not execute trades, hold customer funds, or provide individual investment recommendations. Read our financial disclaimer before using the material to support a decision.

## Corrections
We welcome questions about clarity, attribution, and accuracy. Our Contact page lists the publisher’s public address, ${siteConfig.contactEmail}. Do not send wallet passphrases, account passwords, or other sensitive financial information.`,
  },
  privacy: {
    title: "Privacy policy",
    description: "How HushPip handles visitor data, local preferences, and third-party services.",
    eyebrow: "THE FINE PRINT",
    content: `## Scope
This policy describes the current HushPip site. The publisher should review it whenever new services are enabled. This sample edition does not have accounts, payments, a contact-submission system, or an email mailing-list database. Reading an article or using a calculator does not send the figures entered to a HushPip server.

## Visitor analytics
Page visits, time on page, page speed, errors, and clicks are recorded for every visitor. No consent banner is currently installed. Lovable’s analytics uses no cookies, stores nothing on your device, does not keep IP addresses, and does not identify visitors.

It records the pages visited, where visitors came from, their country, browser, operating system and device type, how long they stay, how fast pages load, errors, and clicks on links and buttons. Detailed data is kept for 90 days and daily summaries for a year. This site does not send additional custom analytics events.

Lovable collects this data for us. [Lovable’s privacy policy](https://lovable.dev/privacy) explains how it handles it.

## Preferences and offline caching
Your light or dark appearance choice is stored in your browser’s local storage until you clear it. If a Telegram invitation is enabled, its dismissal is saved in session storage for the current browser session. These are interface preferences, not advertising identifiers.

On a published site, our own service worker may cache same-origin pages for offline use. The browser manages this cache; you can clear it in your site settings. Calculator values and article searches are held in the current page’s memory and are not saved by HushPip.

## Fonts and images
Fonts load from Google Fonts. Your browser contacts Google to request font files, which exposes ordinary request information such as your IP address and browser details to that service. [Google’s privacy policy](https://policies.google.com/privacy) describes its practices. Images are served through Lovable’s asset hosting infrastructure. Hosting providers process network requests needed to deliver the site.

## External links and sharing
When you open a partner resource or share a story through X, Telegram, WhatsApp, or LinkedIn, your browser contacts that service. Its own privacy policy applies. HushPip does not receive your social login details. Copying a story link uses your browser’s clipboard permission and does not transmit the clipboard contents to us.

## Advertising and newsletter services
No advertising publisher or email newsletter service is currently configured. Advertisement spaces are reserved but do not load an advertising network. Subscribing via RSS retrieves a public feed and does not give HushPip your email address. Subscribing on Telegram opens the publisher's public Telegram channel and is handled by Telegram; HushPip receives no email address or phone number from that action. Newsletter requests sent to ${siteConfig.contactEmail} are answered by hand; this edition keeps no automated mailing list. Any later advertising, email collection, or embedded media must be documented here before activation, including the recipients and any consent controls.

## Contact and your choices
You can clear site storage, use your browser’s privacy controls, or decline to follow external links. Our Contact page lists ${siteConfig.contactEmail} for questions, corrections, and newsletter requests. Privacy requirements vary by location; this document describes current functionality rather than guaranteeing legal compliance.`,
  },
  terms: {
    title: "Terms of use",
    description: "The conditions for reading HushPip and using its educational tools.",
    eyebrow: "THE FINE PRINT",
    content: `## Using HushPip
By using HushPip, you agree to these terms to the extent permitted by applicable law. If you do not agree, discontinue use. These terms cover the educational articles, calculations, and links available on the site.

## Educational material only
HushPip does not provide individualized financial, investment, tax, or legal advice. Content and sentiment labels are general educational material. Nothing here is an offer to buy or sell a security, currency, digital asset, or financial service. You remain responsible for your own decisions.

## Accuracy and availability
We aim for clarity but cannot guarantee that content is complete, current, or error-free. Sample articles and illustrative price snapshots are not live market reports. Information may be changed or removed. External services, prices, and rules may change without notice.

## Calculators
Results depend on the values you enter and the assumptions stated beside the calculator. They exclude items such as fees, slippage, taxes, insurance, or changing interest rates unless expressly included. Confirm important calculations with your lender, broker, or qualified adviser before acting.

## Acceptable use
Do not attempt to disrupt the site, bypass access controls, introduce malicious code, impersonate the publisher, or reproduce material in a misleading way. Public links and reasonable quotations with attribution are welcome. Republishing full articles or branding requires permission from the rights holder, except where law allows otherwise.

## Third-party resources
Links are provided for context. We do not control external websites or guarantee their security, accuracy, products, or availability. A resource link does not imply a commercial relationship or an endorsement. Read the provider’s terms before using its service.

## Liability and your rights
To the extent permitted by law, HushPip is not responsible for losses arising from reliance on educational content, calculation estimates, interruptions, or external services. Nothing in these terms excludes liability or consumer rights that cannot legally be excluded.

## Changes and contact
We may revise these terms as the publication develops. Review this page when using new features. Publisher contact: ${siteConfig.contactEmail}. These sample terms do not identify a legal operator or governing jurisdiction; the publisher must add and review those details before commercial launch.`,
  },
  disclaimer: {
    title: "Financial disclaimer",
    description:
      "HushPip provides general education, not personalized financial advice or guaranteed returns.",
    eyebrow: "RISK & RESPONSIBILITY",
    content: `## Not financial advice
HushPip’s articles, summaries, sentiment labels, market snapshots, and calculators are for general educational and informational purposes. They are not personalized investment, trading, tax, legal, or financial advice. We do not know your financial situation, needs, objectives, or tolerance for risk.

## No recommendation or guarantee
A Bullish, Bearish, or Neutral badge summarizes an editorial perspective; it is not a trading signal or an instruction to buy, sell, or hold. No statement guarantees a price move, return, mining profit, or loan approval. Past performance and illustrative examples do not predict future results.

## Market and product risk
Forex and leveraged products can produce rapid losses. Digital assets may be volatile, illiquid, vulnerable to technology failures, or subject to changing regulation. Mining can be unprofitable after electricity, equipment, pool fees, and network difficulty are considered. Some investments may lose their entire value.

A stop-loss order does not guarantee an execution price. Providers and venues may suspend withdrawals or fail. Verify the regulatory status, fees, custody arrangements, and protections applicable to any service you consider.

## Illustrative information
This edition’s market strip contains fixed sample values, not a real-time data feed. Sample articles demonstrate the site’s format and are not a substitute for current primary-source reporting. Check a reliable, current source before making a decision.

## Calculation limits
The pip calculator assumes a USD account and standard forex lot conventions. The loan calculator assumes fixed-rate monthly amortization. Estimates exclude costs expressly listed alongside each tool. Changing conditions and provider-specific rules may cause actual outcomes to differ.

## Get advice when needed
Seek an appropriately qualified independent professional for advice specific to your circumstances. Never trade or invest money needed for essential expenses. You make, and remain responsible for, your own financial decisions.`,
  },
  "affiliate-disclosure": {
    title: "Affiliate disclosure",
    description:
      "How HushPip distinguishes paid placements, affiliate links, and editorial resources.",
    eyebrow: "TRANSPARENCY",
    content: `## Clear connections
HushPip may support its publishing through clearly labeled advertising or affiliate relationships. An affiliate link can earn the publisher a commission when a reader signs up for or purchases a provider’s service. The existence and terms of any commission must be disclosed near the relevant recommendation.

## This sample edition
No paid partner placements or commission-bearing affiliate links are currently configured. The homepage cards link to educational resources about broker verification, digital-asset risk, and wallet security. They do not imply a sponsorship or a commercial agreement with the organizations named on those pages.

## When affiliate links are added
Paid partner cards should be labeled as such, describe the relationship clearly, and link with a sponsored designation. Any claim that a link changes—or does not change—a reader’s price must be supported by the partner’s actual terms. Read those terms before completing a transaction.

## Editorial independence
A commercial relationship should not hide material risks, determine unsupported rankings, or turn a paid placement into an apparently independent recommendation. Educational coverage should distinguish evidence, interpretation, and promotion. Our calculators should not change their results based on an affiliate arrangement.

## Advertising
Reserved advertisement spaces are labeled “Advertisement” and kept between content sections. No ad network is active until a verified publisher ID and slot IDs are supplied. Enabling advertising may require updates to our Privacy policy and consent controls.

## Your decision
You are free to use a provider’s direct website or compare alternatives. External providers are responsible for their own fees, products, and service terms. A link is not a guarantee of suitability, financial return, regulatory protection, or security. Questions about a future commercial placement can be directed to ${siteConfig.contactEmail}.`,
  },
};
