import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, RotateCcw, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { COULD_NOT_VERIFY, TO_BE_CONFIRMED } from "@/lib/brief-schema";
import { SAMPLE_PROMPTS } from "@/lib/samples";
import { cn } from "@/lib/utils";

type Row = { label?: string; tone?: "warning" | "danger"; text: string };

const TABS: { id: string; name: string; intro: string; rows: Row[] }[] = [
  {
    id: "brief",
    name: "Brief",
    intro: "Canteen Saver: a simple web app where the canteen lists leftover meals at a discount near closing time.",
    rows: [
      { text: "Objective: let canteen staff post leftover meals in under a minute." },
      { text: "Objective: let students reserve a discounted meal from their phone." },
      { text: "Must have: leftover meal list, reserve button, pickup code." },
      { text: "Nice to have: daily waste summary for the canteen manager." },
    ],
  },
  {
    id: "check",
    name: "Reality check",
    intro: "What you actually said, what was assumed, and what nobody can back up yet.",
    rows: [
      { text: "Verified: team of 4, 48-hour hackathon, college canteen." },
      { text: "Assumption: the canteen is willing to sell leftovers at a lower price." },
      { label: TO_BE_CONFIRMED, tone: "warning", text: "Whether canteen staff will use the app during the demo." },
      { label: COULD_NOT_VERIFY, tone: "danger", text: "\"It will cut waste by 80%\": no data supports this number." },
    ],
  },
  {
    id: "questions",
    name: "Questions",
    intro: "Answer these and your brief gets sharper.",
    rows: [
      { text: "How much food does the canteen throw away today?" },
      { text: "Who sets the discount: staff or a fixed rule?" },
      { text: "How will students pay: at the counter or in the app?" },
      { text: "What will you show the judges in a 3-minute demo?" },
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
            The vague idea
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
            This preview uses a prepared example. Your own ideas are analysed live.
          </p>
        </div>

        <div className="min-h-80 p-5 sm:p-6">
          {!ran ? (
            <div className="flex h-full min-h-64 flex-col items-center justify-center rounded-2xl border border-dashed border-input bg-surface p-6 text-center">
              <Sparkles className="size-6 text-primary" />
              <p className="mt-3 font-medium">Press “Run demo” to see the brief</p>
              <p className="mt-1 text-sm text-muted-foreground">
                You'll see the plan, the reality check and the open questions.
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
                      {row.label ? (
                        <span
                          className={cn(
                            "mr-2 inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold",
                            row.tone === "danger"
                              ? "bg-danger-soft text-destructive"
                              : "bg-warning-soft text-warning",
                          )}
                        >
                          {row.label}
                        </span>
                      ) : null}
                      {row.text}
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
