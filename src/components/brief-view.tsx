import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  AlertTriangle,
  BadgeCheck,
  Copy,
  Download,
  HelpCircle,
  Link2,
  ListChecks,
  Mail,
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
  findQuote,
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
  count?: number;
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
        {count === undefined ? null : (
          <span className="rounded-full bg-card px-2 py-0.5 text-xs font-semibold">{count}</span>
        )}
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

function SourceText({ source, quote }: { source: string; quote: string | null }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const markRef = useRef<HTMLElement>(null);
  const range = quote ? findQuote(source, quote) : null;

  useEffect(() => {
    const box = boxRef.current;
    const mark = markRef.current;
    if (!box || !mark) return;
    // Scroll only inside the box, so the page does not jump under the pointer.
    box.scrollTop = mark.offsetTop - box.clientHeight / 2;
  }, [range?.start, range?.end]);

  return (
    <div
      ref={boxRef}
      data-testid="client-request"
      className="relative max-h-56 overflow-y-auto rounded-xl border border-dashed border-input bg-surface p-4 whitespace-pre-wrap"
    >
      {range ? (
        <>
          {source.slice(0, range.start)}
          <mark
            ref={markRef}
            className="rounded bg-success-soft px-0.5 font-semibold text-success ring-2 ring-success/50"
          >
            {source.slice(range.start, range.end)}
          </mark>
          {source.slice(range.end)}
        </>
      ) : (
        source
      )}
    </div>
  );
}

export function BriefView({
  brief,
  source,
  onToggleDeliverable,
}: {
  brief: Brief;
  source: string;
  onToggleDeliverable?: (index: number) => void;
}) {
  const [active, setActive] = useState<number | null>(null);
  const done = brief.deliverables.filter((d) => d.done).length;
  const activeQuote = active === null ? null : (brief.confirmed[active]?.quote ?? null);
  return (
    <div className="space-y-5">
      <Section
        title="Original client request"
        hint="Point at a Confirmed item to see the client's exact words highlighted here."
        icon={<Mail />}
        tone="brand"
      >
        <SourceText source={source} quote={activeQuote} />
      </Section>
      <div className="grid gap-5 lg:grid-cols-3">
        <Section
          title={BUCKETS.confirmed}
          hint="Things the client clearly stated, with their exact words."
          icon={<BadgeCheck />}
          tone="success"
          count={brief.confirmed.length}
        >
          {brief.confirmed.length ? (
            <ul className="-mx-2 space-y-1">
              {brief.confirmed.map((c, i) => (
                <li
                  key={i}
                  tabIndex={0}
                  onMouseEnter={() => setActive(i)}
                  onMouseLeave={() => setActive((a) => (a === i ? null : a))}
                  onFocus={() => setActive(i)}
                  onBlur={() => setActive((a) => (a === i ? null : a))}
                  className={cn(
                    "flex gap-2.5 rounded-lg px-2 py-1.5 outline-hidden transition-colors focus-visible:ring-2 focus-visible:ring-success/50",
                    active === i && "bg-success-soft",
                  )}
                >
                  <span className={cn("mt-2 size-1.5 shrink-0 rounded-full", TONES.success.dot)} />
                  <div className="min-w-0">
                    <p className="font-medium">{c.item}</p>
                    {c.quote ? (
                      <blockquote className="mt-1 border-l-2 border-success/50 pl-2 text-muted-foreground italic">
                        “{c.quote}”
                      </blockquote>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted-foreground">Nothing was stated clearly enough to count as confirmed.</p>
          )}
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
