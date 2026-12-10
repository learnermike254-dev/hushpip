import ReactMarkdown from "react-markdown";
import { legalContent } from "@/data/legal";
export function LegalPage({ kind }: { kind: keyof typeof legalContent }) {
  const p = legalContent[kind];
  return (
    <article className="read-layout">
      <span className="tag text-primary">{p.eyebrow}</span>
      <h1>{p.title}</h1>
      <p className="text-muted-foreground text-base leading-relaxed mb-8">{p.description}</p>
      <div className="prose">
        <ReactMarkdown>{p.content}</ReactMarkdown>
      </div>
    </article>
  );
}
