import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";

export function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2.5" aria-label="BriefReady home">
      <span className="bg-brand-gradient flex size-8 items-center justify-center rounded-lg shadow-soft">
        <svg viewBox="0 0 32 32" className="size-8" aria-hidden="true">
          <path d="M10 9h8.5L22 12.5V23H10z" className="fill-primary-foreground" />
          <path
            d="M13 15h6M13 18.5h6"
            className="stroke-primary"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      </span>
      <span className="font-display text-lg font-semibold tracking-tight">BriefReady</span>
    </Link>
  );
}

export function SiteHeader() {
  const linkClass =
    "rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground";
  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Logo />
        <nav className="flex items-center gap-1" aria-label="Main">
          <Link to="/" hash="demo" className={`${linkClass} hidden sm:inline-flex`}>
            Demo
          </Link>
          <Link to="/" hash="samples" className={`${linkClass} hidden sm:inline-flex`}>
            Samples
          </Link>
          <Link
            to="/app"
            className={`${linkClass} hidden sm:inline-flex`}
            activeProps={{ className: "text-foreground" }}
          >
            Workspace
          </Link>
          <Button asChild variant="brand" size="sm" className="ml-2 h-9 px-4 text-sm">
            <Link to="/app">Create a brief</Link>
          </Button>
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-border/70">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:px-6">
        <Logo />
        <p>Clear project briefs from messy client requests.</p>
      </div>
    </footer>
  );
}
