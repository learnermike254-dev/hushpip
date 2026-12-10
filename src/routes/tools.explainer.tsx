import { createFileRoute } from "@tanstack/react-router";
import { useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import { Sparkles, Square } from "lucide-react";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/tools/explainer")({
  component: ExplainerPage,
  head: () =>
    pageHead(
      "Plain-Language Explainer",
      "Paste a financial article or ask a crypto question and get a clear, jargon-free explanation with key takeaways.",
      "/tools/explainer",
    ),
});

const EXAMPLES = [
  "What is a Bitcoin halving and why do people care?",
  "Explain staking versus mining in simple terms.",
  "What does it mean when the Fed 'cuts rates'?",
];

function ExplainerPage() {
  const [input, setInput] = useState("");
  const [output, setOutput] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  async function explain() {
    if (loading) return;
    setError("");
    setOutput("");
    setLoading(true);
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    try {
      const res = await fetch("/api/explain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: input }),
        signal: ctrl.signal,
      });
      if (!res.ok || !res.body) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setError(data.error ?? "Something went wrong. Please try again in a moment.");
        return;
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let text = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        text += decoder.decode(value, { stream: true });
        setOutput(text);
      }
      if (!text.trim()) setError("No explanation came back. Please try again later.");
    } catch (e) {
      if ((e as Error).name !== "AbortError") setError("Connection lost. Please try again.");
    } finally {
      setLoading(false);
      abortRef.current = null;
    }
  }

  return (
    <main className="container">
      <section className="page-heading">
        <span className="tag category-crypto">
          <Sparkles size={12} /> AI-powered tool
        </span>
        <h1>Plain-Language Explainer</h1>
        <p>
          Paste an article or ask a crypto question. You'll get a clear explanation and the key
          takeaways — educational only, not financial advice.
        </p>
      </section>
      <div className="calc-layout">
        <form
          className="calc-form"
          onSubmit={(e) => {
            e.preventDefault();
            void explain();
          }}
        >
          <label className="input-label">
            Article text or question
            <textarea
              className="explain-input"
              value={input}
              maxLength={12000}
              rows={10}
              placeholder="e.g. What is a stablecoin and can it lose its peg?"
              onChange={(e) => setInput(e.target.value)}
            />
          </label>
          <div className="explain-examples">
            {EXAMPLES.map((q) => (
              <button type="button" key={q} onClick={() => setInput(q)}>
                {q}
              </button>
            ))}
          </div>
          <div className="explain-actions">
            {loading ? (
              <button type="button" className="explain-btn" onClick={() => abortRef.current?.abort()}>
                <Square size={14} /> Stop
              </button>
            ) : (
              <button type="submit" className="explain-btn" disabled={input.trim().length < 3}>
                <Sparkles size={14} /> Explain it
              </button>
            )}
            <small>{input.length.toLocaleString()} / 12,000</small>
          </div>
        </form>
        <section className="calc-result" aria-live="polite">
          {error && <p className="explain-error">{error}</p>}
          {!output && !error && (
            <p className="empty-state">{loading ? "Reading carefully…" : "Your explanation will appear here."}</p>
          )}
          {output && (
            <div className="prose">
              <ReactMarkdown>{output}</ReactMarkdown>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
