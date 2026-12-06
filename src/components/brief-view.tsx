import type { ReactNode } from "react";
import {
  AlertTriangle,
  BadgeCheck,
  Copy,
  Download,
  HelpCircle,
  Link2,
  ListChecks,
  MessageCircleQuestion,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  BUCKETS,
  DELIVERABLES_TITLE,
  QUESTIONS_TITLE,
  briefToMarkdown,
  type Brief,
} from "@/lib/brief-schema";
import { cn } from "@/lib/utils";

type Tone = "success" | "warning" | "danger" | "brand";

export const TONES: Record<Tone, { card: string; chip: string; dot: string }> = {
  success: { card: "border-success/40", chip: "bg-success-soft text-success", dot: "bg-success" },
  warning: { card: "border-warning/40", chip: "bg-warning-soft text-warning", dot: "bg-warning" },
  danger: { card: "border-destructive/35", chip: "bg-danger-soft text-destructive", dot: "bg-destructive" },
  brand: { card: "border-border", chip: "bg-secondary text-secondary-foreground", dot: "bg-primary/60" },
};

function Section({
  title,
  hint,
  icon,
  tone,
  count,
  children,
}: {
  title: string;
  hint: string;
  icon: ReactNode;
  tone: Tone;
  count: number;
  children: ReactNode;
}) {
  const t = TONES[tone];
  return (
    <section
      aria-label={title}
      className={cn("min-w-0 overflow-hidden rounded-2xl border-2 bg-card shadow-soft", t.card)}
    >
      <div className={cn("flex items-center gap-2 px-5 py-3", t.chip)}>
        <span className="flex size-5 shrink-0 items-center justify-center [&_svg]:size-5">{icon}</span>
        <h3 className="min-w-0 flex-1 text-base font-semibold">{title}</h3>
        <span className="rounded-full bg-card px-2 py-0.5 text-xs font-semibold">{count}</span>
      </div>
      <div className="p-5 text-sm leading-relaxed">
        <p className="mb-3 text-xs text-muted-foreground">{hint}</p>
        {children}
      </div>
    </section>
  );
}

function Notes({
  items,
  tone,
  empty,
}: {
  items: { item: string; reason: string }[];
  tone: Tone;
  empty: string;
}) {
  if (!items.length) return <p className="text-muted-foreground">{empty}</p>;
  return (
    <ul className="space-y-3">
      {items.map((n, i) => (
        <li key={i} className="flex gap-2.5">
          <span className={cn("mt-2 size-1.5 shrink-0 rounded-full", TONES[tone].dot)} />
          <div className="min-w-0">
            <p className="font-medium">{n.item}</p>
            {n.reason ? <p className="text-muted-foreground">{n.reason}</p> : null}
          </div>
        </li>
      ))}
    </ul>
  );
}

export function BriefActions({
  brief,
  idea,
  shareUrl,
}: {
  brief: Brief;
  idea?: string;
  shareUrl?: string;
}) {
  const markdown = () => briefToMarkdown(brief, idea);

  async function copyText(value: string, message: string) {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(message);
    } catch {
      toast.error("Copying isn't available in this browser. Use Download instead.");
    }
  }

  function download() {
    const slug =
      brief.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") || "project-brief";
    const url = URL.createObjectURL(new Blob([markdown()], { type: "text/markdown;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${slug}.md`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    toast.success("Brief downloaded");
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="outline" onClick={() => copyText(markdown(), "Brief copied")}>
        <Copy /> Copy brief
      </Button>
      <Button variant="outline" onClick={download}>
        <Download /> Download
      </Button>
      {shareUrl ? (
        <Button variant="outline" onClick={() => copyText(shareUrl, "Link copied")}>
          <Link2 /> Copy link
        </Button>
      ) : null}
    </div>
  );
}

export function BriefView({
  brief,
  onToggleDeliverable,
}: {
  brief: Brief;
  onToggleDeliverable?: (index: number) => void;
}) {
  const done = brief.deliverables.filter((d) => d.done).length;
  return (
    <div className="space-y-5">
      <div className="grid gap-5 lg:grid-cols-3">
        <Section
          title={BUCKETS.confirmed}
          hint="Things the client clearly stated."
          icon={<BadgeCheck />}
          tone="success"
          count={brief.confirmed.length}
        >
          <Notes
            items={brief.confirmed.map((item) => ({ item, reason: "" }))}
            tone="success"
            empty="Nothing was stated clearly enough to count as confirmed."
          />
        </Section>
        <Section
          title={BUCKETS.unclear}
          hint="Mentioned, but vague or contradictory."
          icon={<HelpCircle />}
          tone="warning"
          count={brief.unclear.length}
        >
          <Notes items={brief.unclear} tone="warning" empty="Nothing unclear was found." />
        </Section>
        <Section
          title={BUCKETS.missing}
          hint="Important things the client did not mention."
          icon={<AlertTriangle />}
          tone="danger"
          count={brief.missing.length}
        >
          <Notes items={brief.missing} tone="danger" empty="Nothing important is missing." />
        </Section>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Section
          title={DELIVERABLES_TITLE}
          hint={
            brief.deliverables.length
              ? `${done} of ${brief.deliverables.length} done. Tick items off as you deliver them.`
              : "What you will hand over to the client."
          }
          icon={<ListChecks />}
          tone="brand"
          count={brief.deliverables.length}
        >
          {brief.deliverables.length ? (
            <ul className="space-y-2.5">
              {brief.deliverables.map((d, i) => (
                <li key={i}>
                  <label className="flex cursor-pointer items-start gap-2.5">
                    <Checkbox
                      className="mt-0.5"
                      checked={d.done}
                      disabled={!onToggleDeliverable}
                      onCheckedChange={() => onToggleDeliverable?.(i)}
                    />
                    <span className={cn("min-w-0", d.done && "text-muted-foreground line-through")}>
                      {d.text}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted-foreground">No deliverables listed.</p>
          )}
        </Section>
        <Section
          title={QUESTIONS_TITLE}
          hint="Send these before you quote or start."
          icon={<MessageCircleQuestion />}
          tone="brand"
          count={brief.questions.length}
        >
          {brief.questions.length ? (
            <ol className="list-decimal space-y-2 pl-5 marker:font-semibold marker:text-primary">
              {brief.questions.map((q, i) => (
                <li key={i}>{q}</li>
              ))}
            </ol>
          ) : (
            <p className="text-muted-foreground">No open questions.</p>
          )}
        </Section>
      </div>
    </div>
  );
}
