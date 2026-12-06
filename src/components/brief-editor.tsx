import { useState, type ReactNode } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Pencil, Plus, Save, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { BriefActions, BriefView } from "@/components/brief-view";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  COULD_NOT_VERIFY,
  PRIORITIES,
  TO_BE_CONFIRMED,
  cleanBrief,
  type Brief,
  type SavedBrief,
} from "@/lib/brief-schema";
import { updateBriefFn } from "@/lib/briefs.functions";

const replaceAt = <T,>(arr: T[], i: number, value: T) => arr.map((x, j) => (j === i ? value : x));
const removeAt = <T,>(arr: T[], i: number) => arr.filter((_, j) => j !== i);

function Group({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section
      role="group"
      aria-label={title}
      className="min-w-0 rounded-2xl border border-border bg-card p-5 shadow-soft sm:p-6"
    >
      <h3 className="text-base font-semibold">{title}</h3>
      {hint ? <p className="mt-1 text-xs text-muted-foreground">{hint}</p> : null}
      <div className="mt-4 space-y-3">{children}</div>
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
  items,
  onChange,
}: {
  title: string;
  hint?: string;
  items: string[];
  onChange: (items: string[]) => void;
}) {
  return (
    <Group title={title} {...(hint ? { hint } : {})}>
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
  aLabel,
  bLabel,
  rows,
  onEdit,
  onRemove,
  onAdd,
  extra,
}: {
  title: string;
  hint?: string;
  aLabel: string;
  bLabel: string;
  rows: Pair[];
  onEdit: (i: number, row: Pair) => void;
  onRemove: (i: number) => void;
  onAdd: () => void;
  extra?: (i: number) => ReactNode;
}) {
  return (
    <Group title={title} {...(hint ? { hint } : {})}>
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
            {extra ? extra(i) : null}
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
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
      <div className="min-w-0 space-y-5">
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
          <div>
            <Label htmlFor="brief-problem">Problem</Label>
            <Textarea
              id="brief-problem"
              className="mt-1.5"
              rows={3}
              value={draft.problemStatement}
              onChange={(e) => set({ problemStatement: e.target.value })}
            />
          </div>
        </Group>
        <TextList title="Objectives" items={draft.objectives} onChange={(objectives) => set({ objectives })} />
        <PairList
          title="Features"
          aLabel="Name"
          bLabel="Description"
          rows={draft.features.map((f) => ({ a: f.name, b: f.description }))}
          onEdit={(i, row) => {
            const current = draft.features[i];
            if (!current) return;
            set({ features: replaceAt(draft.features, i, { ...current, name: row.a, description: row.b }) });
          }}
          onRemove={(i) => set({ features: removeAt(draft.features, i) })}
          onAdd={() =>
            set({ features: [...draft.features, { name: "", description: "", priority: "Should have" }] })
          }
          extra={(i) => {
            const current = draft.features[i];
            if (!current) return null;
            return (
              <select
                aria-label={`Features ${i + 1} Priority`}
                value={current.priority}
                onChange={(e) => {
                  const priority = PRIORITIES.find((p) => p === e.target.value);
                  if (priority) set({ features: replaceAt(draft.features, i, { ...current, priority }) });
                }}
                className="h-9 rounded-md border border-input bg-background px-3 text-sm shadow-sm"
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            );
          }}
        />
        <TextList
          title="What it must do"
          items={draft.functionalRequirements}
          onChange={(functionalRequirements) => set({ functionalRequirements })}
        />
        <TextList
          title="What you need to build it"
          items={draft.technicalRequirements}
          onChange={(technicalRequirements) => set({ technicalRequirements })}
        />
        <PairList
          title="Implementation steps"
          aLabel="Step"
          bLabel="Detail"
          rows={draft.implementationSteps.map((s) => ({ a: s.title, b: s.detail }))}
          onEdit={(i, row) =>
            set({ implementationSteps: replaceAt(draft.implementationSteps, i, { title: row.a, detail: row.b }) })
          }
          onRemove={(i) => set({ implementationSteps: removeAt(draft.implementationSteps, i) })}
          onAdd={() => set({ implementationSteps: [...draft.implementationSteps, { title: "", detail: "" }] })}
        />
      </div>

      <div className="min-w-0 space-y-5">
        <TextList
          title="Target audience"
          items={draft.targetAudience}
          onChange={(targetAudience) => set({ targetAudience })}
        />
        <TextList
          title="Verified information"
          hint="Only what the client stated directly."
          items={draft.verifiedInformation}
          onChange={(verifiedInformation) => set({ verifiedInformation })}
        />
        <TextList
          title="Assumptions"
          hint="Move an item to Verified information once the client confirms it."
          items={draft.assumptions}
          onChange={(assumptions) => set({ assumptions })}
        />
        <PairList
          title={TO_BE_CONFIRMED}
          aLabel="Item"
          bLabel="Reason"
          rows={draft.toBeConfirmed.map((t) => ({ a: t.item, b: t.reason }))}
          onEdit={(i, row) =>
            set({ toBeConfirmed: replaceAt(draft.toBeConfirmed, i, { item: row.a, reason: row.b }) })
          }
          onRemove={(i) => set({ toBeConfirmed: removeAt(draft.toBeConfirmed, i) })}
          onAdd={() => set({ toBeConfirmed: [...draft.toBeConfirmed, { item: "", reason: "" }] })}
        />
        <PairList
          title={COULD_NOT_VERIFY}
          aLabel="Claim"
          bLabel="Reason"
          rows={draft.couldNotVerify.map((c) => ({ a: c.claim, b: c.reason }))}
          onEdit={(i, row) =>
            set({ couldNotVerify: replaceAt(draft.couldNotVerify, i, { claim: row.a, reason: row.b }) })
          }
          onRemove={(i) => set({ couldNotVerify: removeAt(draft.couldNotVerify, i) })}
          onAdd={() => set({ couldNotVerify: [...draft.couldNotVerify, { claim: "", reason: "" }] })}
        />
        <TextList
          title="Clarification questions"
          items={draft.clarificationQuestions}
          onChange={(clarificationQuestions) => set({ clarificationQuestions })}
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
        <BriefView brief={brief} />
      )}
    </div>
  );
}
