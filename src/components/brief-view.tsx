import type { ReactNode } from "react";
import {
  AlertTriangle,
  BadgeCheck,
  CircleHelp,
  Copy,
  Download,
  HelpCircle,
  Lightbulb,
  Link2,
  ListChecks,
  Target,
  Users,
  Wrench,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  COULD_NOT_VERIFY,
  TO_BE_CONFIRMED,
  briefToMarkdown,
  type Brief,
} from "@/lib/brief-schema";
import { cn } from "@/lib/utils";

function Section({
  title,
  icon,
  children,
  className,
}: {
  title: string;
  icon: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("rounded-2xl border border-border bg-card p-5 shadow-soft sm:p-6", className)}>
      <h3 className="flex items-center gap-2 text-base font-semibold">
        <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground [&_svg]:size-4">
          {icon}
        </span>
        {title}
      </h3>
      <div className="mt-4 text-sm leading-relaxed">{children}</div>
    </section>
  );
}

function Bullets({ items, empty }: { items: string[]; empty: string }) {
  if (!items.length) return <p className="text-muted-foreground">{empty}</p>;
  return (
    <ul className="space-y-2">
      {items.map((item, i) => (
        <li key={i} className="flex gap-2.5">
          <span className="mt-2 size-1.5 shrink-0 rounded-full bg-primary/60" />
          <span className="min-w-0">{item}</span>
        </li>
      ))}
    </ul>
  );
}

function Pill({ tone, children }: { tone: "warning" | "danger" | "success" | "brand"; children: ReactNode }) {
  const tones = {
    warning: "bg-warning-soft text-warning",
    danger: "bg-danger-soft text-destructive",
    success: "bg-success-soft text-success",
    brand: "bg-secondary text-secondary-foreground",
  };
  return (
    <span className={cn("inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-semibold", tones[tone])}>
      {children}
    </span>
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

export function BriefView({ brief }: { brief: Brief }) {
  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
      <div className="space-y-5">
        <Section title="Problem" icon={<Lightbulb />}>
          <p>{brief.problemStatement || "No problem statement was generated."}</p>
        </Section>
        <Section title="Objectives" icon={<Target />}>
          <Bullets items={brief.objectives} empty="No objectives listed." />
        </Section>
        <Section title="Features" icon={<ListChecks />}>
          {brief.features.length ? (
            <ul className="divide-y divide-border">
              {brief.features.map((f, i) => (
                <li key={i} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">{f.name}</span>
                    <Pill tone={f.priority === "Must have" ? "brand" : "success"}>{f.priority}</Pill>
                  </div>
                  <p className="mt-1 text-muted-foreground">{f.description}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted-foreground">No features listed.</p>
          )}
        </Section>
        <Section title="Requirements" icon={<Wrench />}>
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <p className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                What it must do
              </p>
              <Bullets items={brief.functionalRequirements} empty="None listed." />
            </div>
            <div>
              <p className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                What you need to build it
              </p>
              <Bullets items={brief.technicalRequirements} empty="None listed." />
            </div>
          </div>
        </Section>
        <Section title="Implementation steps" icon={<ListChecks />}>
          {brief.implementationSteps.length ? (
            <ol className="space-y-4">
              {brief.implementationSteps.map((s, i) => (
                <li key={i} className="flex gap-3">
                  <span className="bg-brand-gradient flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-primary-foreground">
                    {i + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="font-semibold">{s.title}</p>
                    <p className="text-muted-foreground">{s.detail}</p>
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-muted-foreground">No steps listed.</p>
          )}
        </Section>
      </div>

      <div className="space-y-5">
        <Section title="Target audience" icon={<Users />}>
          <Bullets items={brief.targetAudience} empty="No audience listed." />
        </Section>
        <Section title="Verified information" icon={<BadgeCheck />}>
          <p className="mb-3 text-xs text-muted-foreground">Only what the client stated directly.</p>
          <Bullets items={brief.verifiedInformation} empty="Nothing was stated clearly enough to count as verified." />
        </Section>
        <Section title="Assumptions" icon={<CircleHelp />}>
          <p className="mb-3 text-xs text-muted-foreground">Filled in by BriefReady. Check each one.</p>
          <Bullets items={brief.assumptions} empty="No assumptions were needed." />
        </Section>
        <Section title={TO_BE_CONFIRMED} icon={<HelpCircle />} className="border-warning/30">
          {brief.toBeConfirmed.length ? (
            <ul className="space-y-3">
              {brief.toBeConfirmed.map((t, i) => (
                <li key={i}>
                  <div className="flex flex-wrap items-start gap-2">
                    <Pill tone="warning">{TO_BE_CONFIRMED}</Pill>
                    <span className="min-w-0 font-medium">{t.item}</span>
                  </div>
                  {t.reason ? <p className="mt-1 text-muted-foreground">{t.reason}</p> : null}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted-foreground">Nothing left to confirm.</p>
          )}
        </Section>
        <Section title={COULD_NOT_VERIFY} icon={<AlertTriangle />} className="border-destructive/25">
          {brief.couldNotVerify.length ? (
            <ul className="space-y-3">
              {brief.couldNotVerify.map((c, i) => (
                <li key={i}>
                  <div className="flex flex-wrap items-start gap-2">
                    <Pill tone="danger">{COULD_NOT_VERIFY}</Pill>
                    <span className="min-w-0 font-medium">{c.claim}</span>
                  </div>
                  {c.reason ? <p className="mt-1 text-muted-foreground">{c.reason}</p> : null}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted-foreground">No unsupported claims found.</p>
          )}
        </Section>
        <Section title="Clarification questions" icon={<HelpCircle />}>
          {brief.clarificationQuestions.length ? (
            <ol className="list-decimal space-y-2 pl-5 marker:font-semibold marker:text-primary">
              {brief.clarificationQuestions.map((q, i) => (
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
