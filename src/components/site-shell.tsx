import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Search, Sun, Moon, ArrowUpRight, Menu, X, ChevronDown, Send, Rss } from "lucide-react";
import { Button } from "@/components/ui/button";
import { categories, filterPosts } from "@/lib/content";
import { siteConfig } from "@/site.config";
import logo from "@/assets/hushpip-logo.png.asset.json";
import { CategoryTag } from "@/components/editorial";
export function Brand() {
  return (
    <Link to="/" className="logo" aria-label="HushPip home">
      <img src={logo.url} alt="" />
      <span>
        hush<em>pip</em>
        <span className="pip ml-1 align-middle" />
      </span>
    </Link>
  );
}
export function SiteShell({ children }: { children: React.ReactNode }) {
  const [light, setLight] = useState(false),
    [mobile, setMobile] = useState(false),
    [search, setSearch] = useState(false),
    [query, setQuery] = useState(""),
    [invite, setInvite] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const saved = localStorage.getItem("hushpip-theme") === "light";
    setLight(saved);
    document.documentElement.classList.toggle("light", saved);
    if (siteConfig.socials.telegram && !sessionStorage.getItem("hushpip-invite")) setInvite(true);
  }, []);
  useEffect(() => {
    if (search) input.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSearch(false);
        setMobile(false);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [search]);
  function toggleTheme() {
    setLight(!light);
    document.documentElement.classList.toggle("light", !light);
    localStorage.setItem("hushpip-theme", !light ? "light" : "dark");
  }
  return (
    <>
      <a className="sr-only focus:not-sr-only" href="#main">
        Skip to content
      </a>
      <header>
        <div className="container site-header">
          <Brand />
          <nav className="nav-links" aria-label="Main navigation">
            <Link to="/" activeOptions={{ exact: true }}>
              Home
            </Link>
            {categories.map((c) => (
              <Link key={c.slug} to="/category/$slug" params={{ slug: c.slug }}>
                {c.name}
              </Link>
            ))}
            <Link to="/tools/pip-calculator" className="inline-flex gap-1 items-center">
              Tools <ChevronDown size={11} />
            </Link>
          </nav>
          <div className="nav-tools">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Search articles"
              title="Search articles"
              onClick={() => setSearch(true)}
            >
              <Search />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label={light ? "Switch to dark theme" : "Switch to light theme"}
              title={light ? "Dark theme" : "Light theme"}
              onClick={toggleTheme}
            >
              {light ? <Moon /> : <Sun />}
            </Button>
            <Button asChild size="sm" className="subscribe-nav">
              {siteConfig.socials.telegram ? (
                <a href={siteConfig.socials.telegram} target="_blank" rel="noopener noreferrer">
                  Subscribe <Send size={13} />
                </a>
              ) : (
                <a href="/rss.xml">
                  Subscribe <ArrowUpRight size={13} />
                </a>
              )}
            </Button>
            <Button
              className="mobile-toggle"
              variant="ghost"
              size="icon"
              aria-label="Toggle navigation"
              aria-expanded={mobile}
              onClick={() => setMobile(!mobile)}
            >
              {mobile ? <X /> : <Menu />}
            </Button>
          </div>
        </div>
        <nav
          aria-label="Mobile navigation"
          className={`mobile-nav ${mobile ? "open" : ""}`}
          onClick={() => setMobile(false)}
        >
          <Link to="/">Home</Link>
          {categories.map((c) => (
            <Link to="/category/$slug" params={{ slug: c.slug }} key={c.slug}>
              {c.name}
            </Link>
          ))}
          <Link to="/tools/pip-calculator">Pip Calculator</Link>
          <Link to="/tools/loan-calculator">Loan Calculator</Link>
          <Link to="/tools/explainer">AI Explainer</Link>
        </nav>
      </header>
      <main id="main">{children}</main>
      <Footer />
      {search && (
        <div className="search-overlay" role="dialog" aria-modal="true" aria-label="Search HushPip">
          <div className="search-panel">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-display">Find your next signal.</h2>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Close search"
                onClick={() => {
                  setSearch(false);
                  setQuery("");
                }}
              >
                <X />
              </Button>
            </div>
            <input
              ref={input}
              className="search-input"
              aria-label="Search articles by title or topic"
              placeholder="Search markets, topics, or stories…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {filterPosts("all", "all", query).map((p) => (
              <Link
                key={p.id}
                to="/post/$slug"
                params={{ slug: p.slug }}
                onClick={() => setSearch(false)}
                className="search-result"
              >
                <CategoryTag post={p} />
                <h3>{p.title}</h3>
              </Link>
            ))}
            {!filterPosts("all", "all", query).length && (
              <p className="empty-state">No stories found. Try another topic.</p>
            )}
          </div>
        </div>
      )}
      {invite && (
        <aside className="fixed bottom-5 right-5 z-40 bg-card border border-border rounded-md p-5 max-w-xs shadow-sm">
          <div className="flex justify-between items-center gap-6">
            <p className="font-display">The quiet signal, on Telegram.</p>
            <Button
              size="icon"
              variant="ghost"
              aria-label="Dismiss Telegram invitation"
              onClick={() => {
                sessionStorage.setItem("hushpip-invite", "dismissed");
                setInvite(false);
              }}
            >
              <X />
            </Button>
          </div>
          <Button asChild className="mt-3">
            <a href={siteConfig.socials.telegram} target="_blank" rel="noopener noreferrer">
              <Send /> Join HushPip
            </a>
          </Button>
        </aside>
      )}
    </>
  );
}
function Footer() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-top">
          <div>
            <Brand />
            <p>
              Quiet signals. Smarter money.
              <br />
              Independent perspectives on markets and the money decisions that matter.
            </p>
            <a href="/rss.xml" className="inline-flex items-center gap-2 text-primary mt-4 text-xs">
              <Rss size={13} /> Follow the feed
            </a>
            <div className="flex flex-wrap gap-4 mt-4">
              {Object.entries(siteConfig.socials)
                .filter(([, url]) => url)
                .map(([channel, url]) => (
                  <a
                    key={channel}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-muted-foreground inline-flex items-center gap-1"
                  >
                    {{
                      telegram: "Telegram",
                      youtube: "YouTube",
                      tiktok: "TikTok",
                      instagram: "Instagram",
                      x: "X",
                    }[channel] ?? channel}
                    <ArrowUpRight size={12} />
                  </a>
                ))}
            </div>
          </div>
          <div className="footer-group">
            <h3>Explore</h3>
            {categories.map((c) => (
              <Link key={c.slug} to="/category/$slug" params={{ slug: c.slug }}>
                {c.name}
              </Link>
            ))}
          </div>
          <div className="footer-group">
            <h3>HushPip</h3>
            <Link to="/about">About us</Link>
            <Link to="/contact">Contact</Link>
            <Link to="/tools/pip-calculator">Pip calculator</Link>
            <Link to="/tools/loan-calculator">Loan calculator</Link>
            <Link to="/tools/explainer">AI explainer</Link>
          </div>
          <div className="footer-group">
            <h3>The fine print</h3>
            <Link to="/privacy">Privacy policy</Link>
            <Link to="/terms">Terms of use</Link>
            <Link to="/disclaimer">Financial disclaimer</Link>
            <Link to="/affiliate-disclosure">Affiliate disclosure</Link>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© 2026 HushPip. A little less noise.</span>
          <span>
            Educational sample edition · Market snapshots are not live · Not financial advice.
          </span>
        </div>
      </div>
    </footer>
  );
}
