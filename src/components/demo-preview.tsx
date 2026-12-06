import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, RotateCcw, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BUCKETS } from "@/lib/brief-schema";
import { SAMPLE_PROMPTS } from "@/lib/samples";
import { cn } from "@/lib/utils";

type Tone = "success" | "warning" | "danger";
type Row = { label?: string; tone?: Tone; check?: boolean; quote?: string; text: string };

const LABEL_TONES: Record<Tone, string> = {
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  danger: "bg-danger-soft text-destructive",
};

const TABS: { id: string; name: string; intro: string; rows: Row[] }[] = [
  {
    id: "brief",
    name: "Sorted",
    intro: "Everything in the client's message, sorted into three buckets.",
    rows: [
      {
        label: BUCKETS.confirmed,
        tone: "success",
        text: "The client runs a bakery and wants a website.",
        quote: "we need a website for our bakery",
      },
      { label: BUCKETS.unclear, tone: "warning", text: "\"Maybe with online orders\": not decided yet." },
      { label: BUCKETS.unclear, tone: "warning", text: "\"Soon\" and \"budget is flexible\": no date or amount." },
      { label: BUCKETS.missing, tone: "danger", text: "Who supplies the photos, menu and logo." },
      { label: BUCKETS.missing, tone: "danger", text: "Who approves the design before launch." },
    ],
  },
  {
    id: "deliverables",
    name: "Deliverables",
    intro: "A checklist of what you'd hand over. Tick items off as you go.",
    rows: [
      { check: true, text: "Home page introducing the bakery" },
      { check: true, text: "Menu page with products" },
      { check: true, text: "Contact page with location and opening hours" },
      { check: true, text: "Online ordering (only if the client confirms)" },
    ],
  },
  {
    id: "questions",
    name: "Questions",
    intro: "Send these back to the client and the brief gets sharper.",
    rows: [
      { text: "When exactly do you need the site live?" },
      { text: "What budget range are you working with?" },
      { text: "Do you want customers to order online, yes or no?" },
      { text: "Do you already have a logo, photos and a menu?" },
    ],
  },
];

export function DemoPreview() {
  const sample = SAMPLE_PROMPTS[0];
  const [ran, setRan] = useState(false);
  const [tab, setTab] = useState("brief");
  const active = TABS.find((t) => t.id === tab) ?? TABS[0];
  if (!sample || !active) return null;

  return (
    <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-glow">
      <div className="flex items-center gap-1.5 border-b border-border bg-surface px-4 py-3">
        <span className="size-2.5 rounded-full bg-primary/40" />
        <span className="size-2.5 rounded-full bg-brand-blue/40" />
        <span className="size-2.5 rounded-full bg-border" />
        <span className="ml-3 text-xs font-medium text-muted-foreground">Demo Preview</span>
      </div>
      <div className="grid gap-0 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <div className="border-b border-border p-5 sm:p-6 md:border-r md:border-b-0">
          <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            The client's message
          </p>
          <p className="mt-3 rounded-xl border border-dashed border-input bg-surface p-4 text-sm leading-relaxed">
            {sample.idea}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {!ran ? (
              <Button variant="brand" onClick={() => setRan(true)}>
                <Sparkles /> Run demo
              </Button>
            ) : (
              <Button
                variant="outline"
                onClick={() => {
                  setRan(false);
                  setTab("brief");
                }}
              >
                <RotateCcw /> Reset demo
              </Button>
            )}
            <Button asChild variant="ghost">
              <Link to="/app" search={{ sample: 0 }}>
                Try it for real <ArrowRight />
              </Link>
            </Button>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            This preview uses a prepared example. Requests you paste are analysed live.
          </p>
        </div>

        <div className="min-h-80 p-5 sm:p-6">
          {!ran ? (
            <div className="flex h-full min-h-64 flex-col items-center justify-center rounded-2xl border border-dashed border-input bg-surface p-6 text-center">
              <Sparkles className="size-6 text-primary" />
              <p className="mt-3 font-medium">Press “Run demo” to see the brief</p>
              <p className="mt-1 text-sm text-muted-foreground">
                You'll see what's confirmed, unclear and missing, plus a checklist and questions.
              </p>
            </div>
          ) : (
            <div>
              <div role="tablist" aria-label="Demo brief sections" className="inline-flex rounded-xl bg-muted p-1">
                {TABS.map((t) => (
                  <button
                    key={t.id}
                    role="tab"
                    type="button"
                    aria-selected={t.id === tab}
                    onClick={() => setTab(t.id)}
                    className={cn(
                      "rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                      t.id === tab
                        ? "bg-card text-foreground shadow-soft"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {t.name}
                  </button>
                ))}
              </div>
              <div role="tabpanel" className="mt-4">
                <p className="text-sm font-medium">{active.intro}</p>
                <ul className="mt-4 space-y-2.5">
                  {active.rows.map((row, i) => (
                    <li key={i} className="rounded-xl border border-border bg-background p-3 text-sm">
                      {row.label && row.tone ? (
                        <span
                          className={cn(
                            "mr-2 inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold",
                            LABEL_TONES[row.tone],
                          )}
                        >
                          {row.label}
                        </span>
                      ) : null}
                      {row.check ? (
                        <span
                          aria-hidden="true"
                          className="mr-2.5 inline-block size-3.5 rounded-sm border border-primary align-[-2px]"
                        />
                      ) : null}
                      {row.text}
                      {row.quote ? (
                        <span className="mt-1.5 block border-l-2 border-success/50 pl-2 text-muted-foreground italic">
                          “{row.quote}”
                        </span>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
