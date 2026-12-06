import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  AlertTriangle,
  ArrowRightLeft,
  BadgeCheck,
  Copy,
  Download,
  Flag,
  HelpCircle,
  Link2,
  ListChecks,
  Mail,
  MessageCircleQuestion,
  MessagesSquare,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  BUCKETS,
  DELIVERABLES_TITLE,
  QUESTIONS_TITLE,
  RISKS_TITLE,
  briefToMarkdown,
  cleanBrief,
  findQuote,
  moveItem,
  questionsToText,
  type Brief,
  type Bucket,
} from "@/lib/brief-schema";
import { cn } from "@/lib/utils";

type Tone = "success" | "warning" | "danger" | "brand";

export const TONES: Record<Tone, { card: string; chip: string; dot: string }> = {
  success: { card: "border-success/40", chip: "bg-success-soft text-success", dot: "bg-success" },
  warning: { card: "border-warning/40", chip: "bg-warning-soft text-warning", dot: "bg-warning" },
  danger: { card: "border-destructive/35", chip: "bg-danger-soft text-destructive", dot: "bg-destructive" },
  brand: { card: "border-border", chip: "bg-secondary text-secondary-foreground", dot: "bg-primary/60" },
};

const replaceAt = <T,>(arr: T[], i: number, value: T) => arr.map((x, j) => (j === i ? value : x));
const removeAt = <T,>(arr: T[], i: number) => arr.filter((_, j) => j !== i);

const FIELD = "min-w-0 rounded-md border border-transparent px-1.5 py-0.5 [grid-area:1/1]";

/** Text that reads like plain text and becomes a field when clicked; it grows with what is typed. */
export function InlineText({
  value,
  onChange,
  label,
  placeholder,
  className,
  autoFocus,
}: {
  value: string;
  onChange: (value: string) => void;
  label: string;
  placeholder?: string;
  className?: string;
  autoFocus?: boolean;
}) {
  return (
    <div className={cn("grid min-w-0", className)}>
      <span aria-hidden className={cn(FIELD, "invisible break-words whitespace-pre-wrap")}>
        {(value || placeholder || "") + " "}
      </span>
      <textarea
        aria-label={label}
        value={value}
        rows={1}
        placeholder={placeholder}
        autoFocus={autoFocus}
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          FIELD,
          "w-full resize-none overflow-hidden bg-transparent outline-hidden transition-colors placeholder:font-normal placeholder:text-muted-foreground/70 placeholder:not-italic hover:border-input focus:border-ring focus:bg-background",
        )}
      />
    </div>
  );
}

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

function AddButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <Button type="button" variant="ghost" size="sm" className="mt-2 text-muted-foreground" onClick={onClick}>
      <Plus /> {label}
    </Button>
  );
}

function DeleteButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <Button type="button" variant="ghost" size="icon" className="size-7" aria-label={label} onClick={onClick}>
      <Trash2 className="text-muted-foreground" />
    </Button>
  );
}

function MoveMenu({ label, from, onMove }: { label: string; from: Bucket; onMove: (to: Bucket) => void }) {
  const targets = (Object.keys(BUCKETS) as Bucket[]).filter((b) => b !== from);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button type="button" variant="ghost" size="icon" className="size-7" aria-label={label}>
          <ArrowRightLeft className="text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>Move to</DropdownMenuLabel>
        {targets.map((to) => (
          <DropdownMenuItem key={to} onSelect={() => onMove(to)}>
            {BUCKETS[to]}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

const BUCKET_UI: Record<
  Bucket,
  { tone: Tone; icon: ReactNode; hint: string; empty: string; detail: string; detailHint: string }
> = {
  confirmed: {
    tone: "success",
    icon: <BadgeCheck />,
    hint: "Things the client clearly stated, with their exact words.",
    empty: "Nothing was stated clearly enough to count as confirmed.",
    detail: "quote",
    detailHint: "Paste the client's exact words",
  },
  unclear: {
    tone: "warning",
    icon: <HelpCircle />,
    hint: "Mentioned, but vague or contradictory.",
    empty: "Nothing unclear was found.",
    detail: "note",
    detailHint: "Why is it unclear?",
  },
  missing: {
    tone: "danger",
    icon: <AlertTriangle />,
    hint: "Important things the client did not mention.",
    empty: "Nothing important is missing.",
    detail: "note",
    detailHint: "Why does it matter?",
  },
};

function BucketSection({
  bucket,
  brief,
  source,
  onChange,
  active,
  onActive,
  focusKey,
  onFocusKey,
}: {
  bucket: Bucket;
  brief: Brief;
  source: string;
  onChange: (brief: Brief) => void;
  active: number | null;
  onActive: (index: number | null) => void;
  focusKey: string | null;
  onFocusKey: (key: string) => void;
}) {
  const ui = BUCKET_UI[bucket];
  const title = BUCKETS[bucket];
  const rows =
    bucket === "confirmed"
      ? brief.confirmed.map((c) => ({ item: c.item, detail: c.quote }))
      : brief[bucket].map((n) => ({ item: n.item, detail: n.reason }));

  function edit(i: number, patch: { item?: string; detail?: string }) {
    const row = rows[i];
    if (!row) return;
    const next = { ...row, ...patch };
    if (bucket === "confirmed") {
      onChange({ ...brief, confirmed: replaceAt(brief.confirmed, i, { item: next.item, quote: next.detail }) });
    } else {
      onChange({ ...brief, [bucket]: replaceAt(brief[bucket], i, { item: next.item, reason: next.detail }) });
    }
  }

  function add() {
    onFocusKey(`${bucket}:${rows.length}`);
    if (bucket === "confirmed") onChange({ ...brief, confirmed: [...brief.confirmed, { item: "", quote: "" }] });
    else onChange({ ...brief, [bucket]: [...brief[bucket], { item: "", reason: "" }] });
  }

  const hover = bucket === "confirmed";

  return (
    <Section title={title} hint={ui.hint} icon={ui.icon} tone={ui.tone} count={rows.length}>
      {rows.length ? (
        <ul className="-mx-2 space-y-1">
          {rows.map((row, i) => {
            const quoteMissing = hover && row.detail.trim() !== "" && !findQuote(source, row.detail);
            return (
              <li
                key={i}
                {...(hover
                  ? {
                      onMouseEnter: () => onActive(i),
                      onMouseLeave: () => onActive(null),
                      onFocus: () => onActive(i),
                      onBlur: () => onActive(null),
                    }
                  : {})}
                className={cn(
                  "grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-1.5 rounded-lg py-1.5 pr-1 pl-2 transition-colors",
                  hover && active === i && "bg-success-soft",
                )}
              >
                <span className={cn("mt-2.5 size-1.5 shrink-0 rounded-full", TONES[ui.tone].dot)} />
                <div className="min-w-0">
                  <InlineText
                    label={`${title} ${i + 1}`}
                    placeholder="Describe the item"
                    className="font-medium"
                    value={row.item}
                    autoFocus={focusKey === `${bucket}:${i}`}
                    onChange={(item) => edit(i, { item })}
                  />
                  <InlineText
                    label={`${title} ${i + 1} ${ui.detail}`}
                    placeholder={ui.detailHint}
                    className={cn(
                      "text-muted-foreground",
                      hover && "mt-0.5 ml-1.5 border-l-2 border-success/50 italic",
                    )}
                    value={row.detail}
                    onChange={(detail) => edit(i, { detail })}
                  />
                  {quoteMissing ? (
                    <p className="mt-1 ml-1.5 text-xs font-medium text-warning">
                      These words are not in the client's message.
                    </p>
                  ) : null}
                </div>
                <div className="flex shrink-0">
                  <MoveMenu
                    label={`Move ${title} ${i + 1}`}
                    from={bucket}
                    onMove={(to) => onChange(moveItem(brief, bucket, i, to))}
                  />
                  <DeleteButton
                    label={`Delete ${title} ${i + 1}`}
                    onClick={() => onChange({ ...brief, [bucket]: removeAt<unknown>(brief[bucket], i) })}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-muted-foreground">{ui.empty}</p>
      )}
      <AddButton label="Add item" onClick={add} />
    </Section>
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
  const markdown = () => briefToMarkdown(cleanBrief(brief), idea);

  async function copyText(value: string, message: string) {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(message);
    } catch {
      toast.error("Copying isn't available in this browser. Use Download instead.");
    }
  }

  function copyQuestions() {
    const text = questionsToText(brief);
    if (!text) {
      toast.error("There are no client questions to copy yet.");
      return;
    }
    void copyText(text, "Client questions copied");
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
      <Button variant="brand" onClick={() => copyText(markdown(), "Brief copied")}>
        <Copy /> Copy brief
      </Button>
      <Button variant="outline" onClick={download}>
        <Download /> Download as Markdown
      </Button>
      <Button variant="outline" onClick={copyQuestions}>
        <MessagesSquare /> Copy client questions
      </Button>
      {shareUrl ? (
        <Button variant="outline" onClick={() => copyText(shareUrl, "Link copied")}>
          <Link2 /> Copy link
        </Button>
      ) : null}
    </div>
  );
}

type Mark = { start: number; end: number; kind: "risk" | "risk-active" | "quote" };

const MARK_STYLES: Record<Mark["kind"], string> = {
  risk: "bg-transparent text-inherit underline decoration-warning decoration-wavy decoration-1 underline-offset-4",
  "risk-active": "rounded bg-warning-soft px-0.5 font-semibold text-warning ring-2 ring-warning/50",
  quote: "rounded bg-success-soft px-0.5 font-semibold text-success ring-2 ring-success/50",
};
const MARK_RANK: Record<Mark["kind"], number> = { risk: 0, "risk-active": 1, quote: 2 };

/** Cuts the text into pieces so overlapping marks never nest; the strongest mark wins each piece. */
function pieces(source: string, marks: Mark[]) {
  const cuts = [...new Set([0, source.length, ...marks.flatMap((m) => [m.start, m.end])])].sort((x, y) => x - y);
  return cuts.slice(0, -1).map((start, i) => {
    const end = cuts[i + 1] ?? source.length;
    const kind = marks
      .filter((m) => m.start <= start && m.end >= end)
      .sort((x, y) => MARK_RANK[y.kind] - MARK_RANK[x.kind])[0]?.kind;
    return { start, end, kind };
  });
}

function SourceText({
  source,
  quote,
  risks,
  activeRisk,
}: {
  source: string;
  quote: string | null;
  risks: string[];
  activeRisk: number | null;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const marks: Mark[] = [];
  risks.forEach((phrase, i) => {
    const range = findQuote(source, phrase);
    if (range) marks.push({ ...range, kind: i === activeRisk ? "risk-active" : "risk" });
  });
  const quoteRange = quote ? findQuote(source, quote) : null;
  if (quoteRange) marks.push({ ...quoteRange, kind: "quote" });
  const focus = quoteRange ?? marks.find((m) => m.kind === "risk-active") ?? null;

  useEffect(() => {
    const box = boxRef.current;
    const mark = box?.querySelector<HTMLElement>("[data-active]");
    if (!box || !mark) return;
    // Scroll only inside the box, so the page does not jump under the pointer.
    box.scrollTop = mark.offsetTop - box.clientHeight / 2;
  }, [focus?.start, focus?.end]);

  return (
    <div
      ref={boxRef}
      data-testid="client-request"
      className="relative max-h-56 overflow-y-auto rounded-xl border border-dashed border-input bg-surface p-4 whitespace-pre-wrap"
    >
      {pieces(source, marks).map((p) =>
        p.kind ? (
          <mark
            key={p.start}
            data-kind={p.kind}
            {...(p.kind === "risk" ? {} : { "data-active": "" })}
            className={MARK_STYLES[p.kind]}
          >
            {source.slice(p.start, p.end)}
          </mark>
        ) : (
          source.slice(p.start, p.end)
        ),
      )}
    </div>
  );
}

/** The brief itself: every item can be edited, deleted, added or moved right where it is shown. */
export function BriefView({
  brief,
  source,
  onChange,
}: {
  brief: Brief;
  source: string;
  onChange: (brief: Brief) => void;
}) {
  const [active, setActive] = useState<number | null>(null);
  const [focusKey, setFocusKey] = useState<string | null>(null);
  const [activeRisk, setActiveRisk] = useState<number | null>(null);
  const done = brief.deliverables.filter((d) => d.done).length;
  const activeQuote = active === null ? null : (brief.confirmed[active]?.quote ?? null);
  const buckets = Object.keys(BUCKETS) as Bucket[];

  return (
    <div className="space-y-5">
      <Section
        title="Original client request"
        hint="Risky wording is underlined. Point at a Confirmed item or a risk flag to see the client's exact words highlighted."
        icon={<Mail />}
        tone="brand"
      >
        <SourceText
          source={source}
          quote={activeQuote}
          risks={brief.riskFlags.map((r) => r.phrase)}
          activeRisk={activeRisk}
        />
      </Section>
      <div className="grid gap-5 lg:grid-cols-3">
        {buckets.map((bucket) => (
          <BucketSection
            key={bucket}
            bucket={bucket}
            brief={brief}
            source={source}
            onChange={onChange}
            active={active}
            onActive={setActive}
            focusKey={focusKey}
            onFocusKey={setFocusKey}
          />
        ))}
      </div>

      <Section
        title={RISKS_TITLE}
        hint="Vague or unmeasurable wording in the request. Pin each one down before you quote."
        icon={<Flag />}
        tone="warning"
        count={brief.riskFlags.length}
      >
        {brief.riskFlags.length ? (
          <ul className="-mx-2 grid gap-x-4 gap-y-1 md:grid-cols-2">
            {brief.riskFlags.map((r, i) => (
              <li
                key={i}
                onMouseEnter={() => setActiveRisk(i)}
                onMouseLeave={() => setActiveRisk(null)}
                onFocus={() => setActiveRisk(i)}
                onBlur={() => setActiveRisk(null)}
                className={cn(
                  "grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-1.5 rounded-lg py-1.5 pr-1 pl-2 transition-colors",
                  activeRisk === i && "bg-warning-soft",
                )}
              >
                <Flag className="mt-1.5 size-3.5 shrink-0 text-warning" />
                <div className="min-w-0">
                  <InlineText
                    label={`${RISKS_TITLE} ${i + 1}`}
                    placeholder="The vague words"
                    className="font-semibold text-warning"
                    value={r.phrase}
                    autoFocus={focusKey === `riskFlags:${i}`}
                    onChange={(phrase) =>
                      onChange({ ...brief, riskFlags: replaceAt(brief.riskFlags, i, { ...r, phrase }) })
                    }
                  />
                  <InlineText
                    label={`${RISKS_TITLE} ${i + 1} reason`}
                    placeholder="Why is it risky?"
                    className="text-muted-foreground"
                    value={r.why}
                    onChange={(why) =>
                      onChange({ ...brief, riskFlags: replaceAt(brief.riskFlags, i, { ...r, why }) })
                    }
                  />
                </div>
                <DeleteButton
                  label={`Delete ${RISKS_TITLE} ${i + 1}`}
                  onClick={() => onChange({ ...brief, riskFlags: removeAt(brief.riskFlags, i) })}
                />
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted-foreground">No vague or unmeasurable wording was flagged.</p>
        )}
        <AddButton
          label="Add risk flag"
          onClick={() => {
            setFocusKey(`riskFlags:${brief.riskFlags.length}`);
            onChange({ ...brief, riskFlags: [...brief.riskFlags, { phrase: "", why: "" }] });
          }}
        />
      </Section>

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
            <ul className="-mx-1 space-y-1">
              {brief.deliverables.map((d, i) => (
                <li key={i} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-1.5 pl-1">
                  <Checkbox
                    className="mt-1"
                    aria-label={`${DELIVERABLES_TITLE} ${i + 1} done`}
                    checked={d.done}
                    onCheckedChange={(checked) =>
                      onChange({
                        ...brief,
                        deliverables: replaceAt(brief.deliverables, i, { ...d, done: checked === true }),
                      })
                    }
                  />
                  <InlineText
                    label={`${DELIVERABLES_TITLE} ${i + 1}`}
                    placeholder="Describe the deliverable"
                    className={cn(d.done && "text-muted-foreground line-through")}
                    value={d.text}
                    autoFocus={focusKey === `deliverables:${i}`}
                    onChange={(text) =>
                      onChange({ ...brief, deliverables: replaceAt(brief.deliverables, i, { ...d, text }) })
                    }
                  />
                  <DeleteButton
                    label={`Delete ${DELIVERABLES_TITLE} ${i + 1}`}
                    onClick={() => onChange({ ...brief, deliverables: removeAt(brief.deliverables, i) })}
                  />
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted-foreground">No deliverables listed.</p>
          )}
          <AddButton
            label="Add deliverable"
            onClick={() => {
              setFocusKey(`deliverables:${brief.deliverables.length}`);
              onChange({ ...brief, deliverables: [...brief.deliverables, { text: "", done: false }] });
            }}
          />
        </Section>
        <Section
          title={QUESTIONS_TITLE}
          hint="Send these before you quote or start."
          icon={<MessageCircleQuestion />}
          tone="brand"
          count={brief.questions.length}
        >
          {brief.questions.length ? (
            <ol className="-mx-1 space-y-1">
              {brief.questions.map((q, i) => (
                <li key={i} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-1.5 pl-1">
                  <span className="mt-0.5 w-5 text-right font-semibold text-primary">{i + 1}.</span>
                  <InlineText
                    label={`${QUESTIONS_TITLE} ${i + 1}`}
                    placeholder="Write the question"
                    value={q}
                    autoFocus={focusKey === `questions:${i}`}
                    onChange={(value) => onChange({ ...brief, questions: replaceAt(brief.questions, i, value) })}
                  />
                  <DeleteButton
                    label={`Delete ${QUESTIONS_TITLE} ${i + 1}`}
                    onClick={() => onChange({ ...brief, questions: removeAt(brief.questions, i) })}
                  />
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-muted-foreground">No open questions.</p>
          )}
          <AddButton
            label="Add question"
            onClick={() => {
              setFocusKey(`questions:${brief.questions.length}`);
              onChange({ ...brief, questions: [...brief.questions, ""] });
            }}
          />
        </Section>
      </div>
    </div>
  );
}
