import { useState } from "react";
import { BriefberryLogo } from "./BriefberryLogo.jsx";
import Text3DFlip from "@/components/ui/text-3d-flip";

const NAV_LINKS = [
  { label: "Product", href: "#product" },
  { label: "Solutions", href: "#solutions" },
  { label: "Customers", href: "#customers" },
  { label: "Resources", href: "#resources" },
  { label: "Pricing", href: "#pricing" },
];

export function Navbar({ onNavigate }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleRoute = (path) => (e) => {
    e.preventDefault();
    setMobileOpen(false);
    onNavigate(path);
  };

  return (
    <header className="sticky top-0 z-40 w-full">
      {/* Subtle optical blur band with near-zero white tint so cubes show through softly blurred */}
      <div
        aria-hidden="true"
        className="nav-glass-mask pointer-events-none absolute inset-x-0 top-0 h-[96px] bg-nav-glass backdrop-blur-nav"
      />
      <div className="relative mx-auto flex max-w-container items-center justify-between px-5 py-5 sm:px-gutter lg:py-[20px]">
        {/* Brand logo */}
        <a
          href="/"
          onClick={handleRoute("/")}
          className="rounded-control focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
          aria-label="Briefberry home"
        >
          <BriefberryLogo />
        </a>

        {/* Desktop navigation links */}
        <nav
          aria-label="Primary"
          className="hidden items-center gap-8 lg:flex"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.label}
              href={link.href}
              className="text-ui text-primary transition-colors hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 rounded"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Desktop actions */}
        <div className="hidden items-center gap-[10px] lg:flex">
          <a
            href="/login"
            onClick={handleRoute("/login")}
            className="px-3 py-2 text-ui text-primary transition-colors hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 rounded"
          >
            Log in
          </a>

          <a
            href="#demo"
            onClick={(e) => {
              e.preventDefault();
              onNavigate("/signup");
            }}
            className="border border-white/60 bg-white/15 px-5 py-3 text-ui leading-none text-primary transition-colors hover:border-strong hover:bg-white/45 hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
          >
            Book a demo
          </a>

          <a
            href="/signup"
            onClick={handleRoute("/signup")}
            className="group inline-flex items-center gap-3 border border-white/80 bg-white/85 py-1 pl-1 pr-[18px] text-ui leading-none text-primary transition-colors hover:border-strong hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
          >
            <span className="inline-flex h-9 w-9 items-center justify-center bg-brand text-on-brand transition-colors group-hover:bg-brand-hover">
              <svg
                width="16"
                height="16"
                viewBox="0 0 16 16"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
              >
                <path
                  d="M3.5 8H12.5M12.5 8L8.5 4M12.5 8L8.5 12"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <Text3DFlip
              as="span"
              rotateDirection="top"
              staggerDuration={0.03}
              className="inline-flex leading-none"
              textClassName="text-primary"
              flipTextClassName="text-brand"
            >
              Start free
            </Text3DFlip>
          </a>
        </div>

        {/* Mobile menu toggle */}
        <button
          type="button"
          onClick={() => setMobileOpen((open) => !open)}
          aria-expanded={mobileOpen}
          aria-label="Toggle navigation menu"
          className="inline-flex h-10 w-10 items-center justify-center rounded-control border border-default bg-white/70 text-primary transition-colors hover:border-strong hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 lg:hidden"
        >
          {mobileOpen ? (
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <path d="M5 5L15 15M15 5L5 15" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          ) : (
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <path d="M3 6H17M3 10H17M3 14H17" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          )}
        </button>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="mx-4 mb-4 rounded-card border border-default bg-surface/95 p-5 shadow-card backdrop-blur-nav lg:hidden">
          <nav aria-label="Mobile" className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => (
              <a
                key={link.label}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-control px-3 py-2.5 text-ui text-primary transition-colors hover:bg-brand-soft hover:text-brand"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="mt-4 flex flex-col gap-2.5 border-t border-default pt-4">
            <a
              href="/login"
              onClick={handleRoute("/login")}
              className="rounded-button px-4 py-2.5 text-center text-ui text-primary transition-colors hover:bg-brand-soft hover:text-brand"
            >
              Log in
            </a>
            <a
              href="/signup"
              onClick={handleRoute("/signup")}
              className="rounded-button border border-default bg-white px-4 py-3 text-center text-ui text-primary transition-colors hover:border-strong"
            >
              Book a demo
            </a>
            <a
              href="/signup"
              onClick={handleRoute("/signup")}
              className="inline-flex items-center justify-center gap-2 rounded-button bg-surface-dark px-5 py-3 text-ui text-on-dark transition-colors hover:bg-ink-hover"
            >
              <span>Start free</span>
              <span aria-hidden="true">→</span>
            </a>
          </div>
        </div>
      )}
    </header>
  );
}

export default Navbar;
