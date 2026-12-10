import { createFileRoute, notFound } from "@tanstack/react-router";
import { useState } from "react";
import { categories, filterPosts } from "@/lib/content";
import { pageHead } from "@/lib/seo";
import { ArticleCard, Newsletter, ToolLinks } from "@/components/editorial";
export const Route = createFileRoute("/category/$slug")({
  loader: ({ params }) => {
    const category = categories.find((c) => c.slug === params.slug);
    if (!category) throw notFound();
    return category;
  },
  head: ({ loaderData, params }) =>
    pageHead(
      loaderData?.name ?? "Category unavailable",
      loaderData?.description ?? "This category is unavailable.",
      `/category/${params.slug}`,
    ),
  component: CategoryPage,
});
function CategoryPage() {
  const category = Route.useLoaderData();
  const [sentiment, setSentiment] = useState("all");
  const rows = filterPosts(category.slug, sentiment);
  return (
    <div className="container">
      <header className="page-heading">
        <span className={`tag category-${category.slug}`}>THE HUSHPIP PERSPECTIVE</span>
        <h1>{category.name}</h1>
        <p>{category.description}</p>
      </header>
      <div className="content-layout">
        <section>
          <div className="section-head mt-0">
            <span className="text-muted-foreground text-xs">{rows.length} stories</span>
            <select
              aria-label="Filter category by sentiment"
              value={sentiment}
              onChange={(e) => setSentiment(e.target.value)}
              className="bg-background text-muted-foreground text-xs"
            >
              <option value="all">All sentiment</option>
              <option>Bullish</option>
              <option>Bearish</option>
              <option>Neutral</option>
            </select>
          </div>
          <div className="articles-grid">
            {rows.map((p) => (
              <ArticleCard post={p} key={p.id} />
            ))}
          </div>
          {!rows.length && <p className="empty-state">No stories match this sentiment.</p>}
        </section>
        <aside>
          <Newsletter />
          <ToolLinks />
        </aside>
      </div>
    </div>
  );
}
