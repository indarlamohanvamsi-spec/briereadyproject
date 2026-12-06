import { useState, type ReactNode } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Pencil, Plus, Save, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { BriefActions, BriefView, TONES } from "@/components/brief-view";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  BUCKETS,
  DELIVERABLES_TITLE,
  QUESTIONS_TITLE,
  cleanBrief,
  type Brief,
  type SavedBrief,
} from "@/lib/brief-schema";
import { updateBriefFn } from "@/lib/briefs.functions";
import { cn } from "@/lib/utils";

const replaceAt = <T,>(arr: T[], i: number, value: T) => arr.map((x, j) => (j === i ? value : x));
const removeAt = <T,>(arr: T[], i: number) => arr.filter((_, j) => j !== i);

function Group({
  title,
  hint,
  tone,
  children,
}: {
  title: string;
  hint?: string;
  tone?: keyof typeof TONES;
  children: ReactNode;
}) {
  const t = TONES[tone ?? "brand"];
  return (
    <section
      role="group"
      aria-label={title}
      className={cn("min-w-0 overflow-hidden rounded-2xl border-2 bg-card shadow-soft", t.card)}
    >
      <div className={cn("px-5 py-3", t.chip)}>
        <h3 className="text-base font-semibold">{title}</h3>
      </div>
      <div className="p-5">
        {hint ? <p className="mb-3 text-xs text-muted-foreground">{hint}</p> : null}
        <div className="space-y-3">{children}</div>
      </div>
    </section>
  );
}

function AddButton({ onClick }: { onClick: () => void }) {
  return (
    <Button type="button" variant="outline" size="sm" onClick={onClick}>
      <Plus /> Add item
    </Button>
  );
}

function RemoveButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <Button type="button" variant="ghost" size="icon" aria-label={label} onClick={onClick}>
      <Trash2 className="text-muted-foreground" />
    </Button>
  );
}

function TextList({
  title,
  hint,
  tone,
  items,
  onChange,
}: {
  title: string;
  hint?: string;
  tone?: keyof typeof TONES;
  items: string[];
  onChange: (items: string[]) => void;
}) {
  return (
    <Group title={title} {...(hint ? { hint } : {})} {...(tone ? { tone } : {})}>
      {items.map((item, i) => (
        <div key={i} className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-1">
          <Textarea
            aria-label={`${title} ${i + 1}`}
            value={item}
            rows={2}
            onChange={(e) => onChange(replaceAt(items, i, e.target.value))}
          />
          <RemoveButton label={`Remove ${title} ${i + 1}`} onClick={() => onChange(removeAt(items, i))} />
        </div>
      ))}
      <AddButton onClick={() => onChange([...items, ""])} />
    </Group>
  );
}

type Pair = { a: string; b: string };

function PairList({
  title,
  hint,
  tone,
  aLabel,
  bLabel,
  rows,
  onEdit,
  onRemove,
  onAdd,
}: {
  title: string;
  hint?: string;
  tone?: keyof typeof TONES;
  aLabel: string;
  bLabel: string;
  rows: Pair[];
  onEdit: (i: number, row: Pair) => void;
  onRemove: (i: number) => void;
  onAdd: () => void;
}) {
  return (
    <Group title={title} {...(hint ? { hint } : {})} {...(tone ? { tone } : {})}>
      {rows.map((row, i) => (
        <div
          key={i}
          className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-1 rounded-xl border border-border bg-background p-3"
        >
          <div className="min-w-0 space-y-2">
            <Input
              aria-label={`${title} ${i + 1} ${aLabel}`}
              placeholder={aLabel}
              value={row.a}
              onChange={(e) => onEdit(i, { ...row, a: e.target.value })}
            />
            <Textarea
              aria-label={`${title} ${i + 1} ${bLabel}`}
              placeholder={bLabel}
              value={row.b}
              rows={2}
              onChange={(e) => onEdit(i, { ...row, b: e.target.value })}
            />
          </div>
          <RemoveButton label={`Remove ${title} ${i + 1}`} onClick={() => onRemove(i)} />
        </div>
      ))}
      <AddButton onClick={onAdd} />
    </Group>
  );
}

function BriefEditor({ draft, onChange }: { draft: Brief; onChange: (brief: Brief) => void }) {
  const set = (patch: Partial<Brief>) => onChange({ ...draft, ...patch });

  return (
    <div className="space-y-5">
      <Group title="Title and summary">
        <div>
          <Label htmlFor="brief-title">Title</Label>
          <Input
            id="brief-title"
            className="mt-1.5"
            value={draft.title}
            maxLength={160}
            onChange={(e) => set({ title: e.target.value })}
          />
        </div>
        <div>
          <Label htmlFor="brief-summary">Summary</Label>
          <Textarea
            id="brief-summary"
            className="mt-1.5"
            rows={3}
            value={draft.summary}
            onChange={(e) => set({ summary: e.target.value })}
          />
        </div>
      </Group>

      <div className="grid gap-5 lg:grid-cols-3">
        <PairList
          title={BUCKETS.confirmed}
          hint="Things the client clearly stated, with their exact words."
          tone="success"
          aLabel="Item"
          bLabel="Exact quote from the client"
          rows={draft.confirmed.map((c) => ({ a: c.item, b: c.quote }))}
          onEdit={(i, row) => set({ confirmed: replaceAt(draft.confirmed, i, { item: row.a, quote: row.b }) })}
          onRemove={(i) => set({ confirmed: removeAt(draft.confirmed, i) })}
          onAdd={() => set({ confirmed: [...draft.confirmed, { item: "", quote: "" }] })}
        />
        <PairList
          title={BUCKETS.unclear}
          hint="Mentioned, but vague or contradictory."
          tone="warning"
          aLabel="Item"
          bLabel="Why it is unclear"
          rows={draft.unclear.map((u) => ({ a: u.item, b: u.reason }))}
          onEdit={(i, row) => set({ unclear: replaceAt(draft.unclear, i, { item: row.a, reason: row.b }) })}
          onRemove={(i) => set({ unclear: removeAt(draft.unclear, i) })}
          onAdd={() => set({ unclear: [...draft.unclear, { item: "", reason: "" }] })}
        />
        <PairList
          title={BUCKETS.missing}
          hint="Important things the client did not mention."
          tone="danger"
          aLabel="Item"
          bLabel="Why it matters"
          rows={draft.missing.map((m) => ({ a: m.item, b: m.reason }))}
          onEdit={(i, row) => set({ missing: replaceAt(draft.missing, i, { item: row.a, reason: row.b }) })}
          onRemove={(i) => set({ missing: removeAt(draft.missing, i) })}
          onAdd={() => set({ missing: [...draft.missing, { item: "", reason: "" }] })}
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Group title={DELIVERABLES_TITLE} hint="Tick an item when it is delivered.">
          {draft.deliverables.map((d, i) => (
            <div key={i} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2">
              <Checkbox
                aria-label={`${DELIVERABLES_TITLE} ${i + 1} done`}
                checked={d.done}
                onCheckedChange={(checked) =>
                  set({ deliverables: replaceAt(draft.deliverables, i, { ...d, done: checked === true }) })
                }
              />
              <Input
                aria-label={`${DELIVERABLES_TITLE} ${i + 1}`}
                value={d.text}
                onChange={(e) =>
                  set({ deliverables: replaceAt(draft.deliverables, i, { ...d, text: e.target.value }) })
                }
              />
              <RemoveButton
                label={`Remove ${DELIVERABLES_TITLE} ${i + 1}`}
                onClick={() => set({ deliverables: removeAt(draft.deliverables, i) })}
              />
            </div>
          ))}
          <AddButton onClick={() => set({ deliverables: [...draft.deliverables, { text: "", done: false }] })} />
        </Group>
        <TextList
          title={QUESTIONS_TITLE}
          items={draft.questions}
          onChange={(questions) => set({ questions })}
        />
      </div>
    </div>
  );
}

export function EditableBrief({
  saved,
  label,
  heading: Heading,
  shareUrl,
  meta,
  extra,
  onSaved,
}: {
  saved: SavedBrief;
  label: string;
  heading: "h1" | "h2";
  shareUrl?: string;
  meta?: ReactNode;
  extra?: ReactNode;
  onSaved?: (brief: Brief) => void;
}) {
  const [brief, setBrief] = useState(saved.brief);
  const [draft, setDraft] = useState<Brief | null>(null);

  const update = useServerFn(updateBriefFn);
  const mutation = useMutation({
    mutationFn: update,
    onSuccess: (res) => {
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      setBrief(res.brief);
      setDraft(null);
      onSaved?.(res.brief);
      toast.success("Changes saved");
    },
    onError: () => {
      toast.error("Your changes could not be saved. Please try again.");
    },
  });

  const tick = useMutation({
    mutationFn: update,
    onSuccess: (res) => {
      if (res.ok) onSaved?.(res.brief);
      else toast.error("That tick could not be saved. Please try again.");
    },
    onError: () => {
      toast.error("That tick could not be saved. Please try again.");
    },
  });

  function toggleDeliverable(index: number) {
    const next = {
      ...brief,
      deliverables: brief.deliverables.map((d, i) => (i === index ? { ...d, done: !d.done } : d)),
    };
    setBrief(next);
    tick.mutate({ data: { id: saved.id, brief: next } });
  }

  const canSave = draft !== null && draft.title.trim().length > 0 && !mutation.isPending;

  function save() {
    if (!draft || !canSave) return;
    mutation.mutate({ data: { id: saved.id, brief: cleanBrief(draft) } });
  }

  const saveBar = (
    <div className="flex flex-wrap gap-2">
      <Button variant="brand" onClick={save} disabled={!canSave}>
        {mutation.isPending ? <Loader2 className="animate-spin" /> : <Save />} Save changes
      </Button>
      <Button variant="ghost" onClick={() => setDraft(null)} disabled={mutation.isPending}>
        <X /> Cancel
      </Button>
    </div>
  );

  const shown = draft ?? brief;

  return (
    <div>
      <div className="mb-5 rounded-2xl border border-border bg-card p-5 shadow-soft sm:p-7">
        <p className="text-xs font-semibold tracking-wide text-primary uppercase">
          {draft ? "Editing brief" : label}
        </p>
        <Heading
          className={
            Heading === "h1" ? "mt-1 text-3xl font-bold sm:text-4xl" : "mt-1 text-2xl font-bold sm:text-3xl"
          }
        >
          {shown.title || "Untitled brief"}
        </Heading>
        {meta}
        {draft ? null : <p className="mt-3 max-w-3xl text-muted-foreground">{brief.summary}</p>}
        {extra}
        <div className="mt-5">
          {draft ? (
            saveBar
          ) : (
            <div className="flex flex-wrap gap-2">
              <Button variant="brand" onClick={() => setDraft(brief)}>
                <Pencil /> Edit brief
              </Button>
              <BriefActions brief={brief} idea={saved.idea} {...(shareUrl ? { shareUrl } : {})} />
            </div>
          )}
        </div>
      </div>
      {draft ? (
        <>
          <BriefEditor draft={draft} onChange={setDraft} />
          <div className="mt-5 rounded-2xl border border-border bg-card p-4 shadow-soft">{saveBar}</div>
        </>
      ) : (
        <BriefView brief={brief} source={saved.idea} onToggleDeliverable={toggleDeliverable} />
      )}
    </div>
  );
}
