import { describe, it, expect } from "vitest";
import { loanPayment, pipPosition } from "@/lib/calculators";
import { categories, posts, getPost, filterPosts, readingTime } from "@/lib/content";
describe("Standard monthly amortization", () => {
  it("uses M = P*r*(1+r)^n / ((1+r)^n-1)", () => {
    expect(loanPayment(250000, 6.5, 30)?.monthly).toBeCloseTo(1580.17, 2);
  });
  it("handles zero-interest borrowing without division by zero", () => {
    expect(loanPayment(12000, 0, 1)?.monthly).toBe(1000);
  });
  it("rejects nonpositive terms", () => {
    expect(loanPayment(10000, 5, 0)).toBeNull();
  });
});
describe("Pip and position sizing", () => {
  it("risks $100 at 1% of $10,000 and sizes 0.5 lots with a 20-pip USD-quote stop", () => {
    expect(pipPosition(10000, 1, 20, "EUR/USD", 1)).toEqual({ risk: 100, pipValue: 10, lots: 0.5 });
  });
  it("converts JPY pip value into USD", () => {
    expect(pipPosition(10000, 1, 20, "USD/JPY", 150)?.pipValue).toBeCloseTo(6.666667, 5);
  });
  it("rejects a zero pip stop", () => {
    expect(pipPosition(10000, 1, 0, "EUR/USD", 1)).toBeNull();
  });
});
describe("Local publishing rules", () => {
  it("has ten sample posts", () => expect(posts).toHaveLength(10));
  it("populates every configured category", () => {
    for (const c of categories) expect(filterPosts(c.slug, "all").length).toBeGreaterThan(0);
  });
  it("never creates an article for an unknown slug", () =>
    expect(getPost("this-story-does-not-exist")).toBeUndefined());
  it("computes missing reading time at 200 words per minute", () => {
    const p = posts[0];
    if (!p) throw new Error("Sample missing");
    expect(readingTime({ ...p, content: Array(401).fill("word").join(" ") })).toBe(3);
  });
  it("filters category and sentiment simultaneously", () => {
    expect(filterPosts("crypto", "Bullish").map((p) => p.slug)).toEqual(["bitcoin-next-chapter"]);
  });
});
