import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Check, Loader2, TriangleAlert } from "lucide-react";
import { BriefActions, BriefView, InlineText } from "@/components/brief-view";
import { EvidenceDashboard } from "@/components/evidence-dashboard";
import { Button } from "@/components/ui/button";
import { cleanBrief, type Brief, type SavedBrief } from "@/lib/brief-schema";
import { reanalyzeBriefFn, updateBriefFn } from "@/lib/briefs.functions";

const SAVE_DELAY_MS = 700;
const UNTITLED = "Untitled brief";

type SaveState = "saved" | "saving" | "error";

/**
 * Saves the latest edit a moment after typing stops. Saves run one at a time and always send the
 * newest brief, so a slow earlier save can never overwrite a later one.
 */
function useAutosave(id: string, onSaved?: (brief: Brief) => void) {
  const update = useServerFn(updateBriefFn);
  const { mutateAsync } = useMutation({ mutationFn: update });
  const [state, setState] = useState<SaveState>("saved");
  const pending = useRef<Brief | null>(null);
  const busy = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const savedRef = useRef(onSaved);
  savedRef.current = onSaved;

  const flush = useCallback(async () => {
    clearTimeout(timer.current);
    const next = pending.current;
    if (busy.current || !next) return;
    pending.current = null;
    busy.current = true;
    try {
      const cleaned = cleanBrief(next);
      const res = await mutateAsync({
        data: { id, brief: { ...cleaned, title: cleaned.title || UNTITLED } },
      });
      if (!res.ok) throw new Error(res.error);
      savedRef.current?.(res.brief);
    } catch {
      pending.current ??= next;
      busy.current = false;
      setState("error");
      return;
    }
    busy.current = false;
    if (pending.current) void flush();
    else setState("saved");
  }, [id, mutateAsync]);

  const queue = useCallback(
    (brief: Brief) => {
      pending.current = brief;
      setState("saving");
      clearTimeout(timer.current);
      timer.current = setTimeout(() => void flush(), SAVE_DELAY_MS);
    },
    [flush],
  );

  // Leaving the page must not drop an edit that is still waiting to be saved.
  useEffect(() => () => void flush(), [flush]);

  return { state, queue, retry: flush };
}

function SaveStatus({ state, onRetry }: { state: SaveState; onRetry: () => void }) {
  if (state === "error") {
    return (
      <p
        role="status"
        className="flex flex-wrap items-center gap-2 text-sm font-medium text-destructive"
      >
        <TriangleAlert className="size-4" /> Your last change could not be saved.
        <Button variant="outline" size="sm" onClick={onRetry}>
          Try again
        </Button>
      </p>
    );
  }
  return (
    <p role="status" className="flex items-center gap-1.5 text-sm text-muted-foreground">
      {state === "saving" ? (
        <>
          <Loader2 className="size-4 animate-spin" /> Saving…
        </>
      ) : (
        <>
          <Check className="size-4 text-success" /> All changes saved
        </>
      )}
    </p>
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
  const { state, queue, retry } = useAutosave(saved.id, onSaved);

  const reanalyze = useServerFn(reanalyzeBriefFn);
  const again = useMutation({
    mutationFn: () => reanalyze({ data: { id: saved.id } }),
    // Loading the saved page shows the new analysis everywhere.
    onSuccess: (res) => {
      if (res.ok) window.location.assign(`/brief/${saved.id}`);
    },
  });
  const againError =
    again.data && !again.data.ok
      ? again.data.error
      : again.error
        ? "Re-analysis failed. Please try again."
        : "";

  function change(next: Brief) {
    setBrief(next);
    queue(next);
  }

  return (
    <div>
      <div className="mb-5 rounded-2xl border border-border bg-card p-5 shadow-soft sm:p-7">
        <p className="text-xs font-semibold tracking-wide text-primary uppercase">{label}</p>
        <Heading
          className={
            Heading === "h1"
              ? "mt-1 text-3xl font-bold sm:text-4xl"
              : "mt-1 text-2xl font-bold sm:text-3xl"
          }
        >
          <InlineText
            label="Brief title"
            placeholder={UNTITLED}
            className="-mx-1.5"
            value={brief.title}
            onChange={(title) => change({ ...brief, title })}
          />
        </Heading>
        {meta}
        <InlineText
          label="Brief summary"
          placeholder="Add a short summary"
          className="mt-3 -mx-1.5 max-w-3xl text-muted-foreground"
          value={brief.summary}
          onChange={(summary) => change({ ...brief, summary })}
        />
        {extra}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
          <BriefActions brief={brief} idea={saved.idea} {...(shareUrl ? { shareUrl } : {})} />
          <SaveStatus state={state} onRetry={() => void retry()} />
          <Button
            variant="outline"
            disabled={again.isPending || state !== "saved"}
            onClick={() => {
              if (
                window.confirm(
                  "Re-analyze the original request? Your edits and ticks will be replaced.",
                )
              )
                again.mutate();
            }}
          >
            {again.isPending ? <Loader2 className="animate-spin" /> : null}
            {again.isPending ? "Re-analyzing…" : "Re-analyze"}
          </Button>
        </div>
        {againError ? (
          <p role="alert" className="mt-2 text-sm text-destructive">
            {againError}
          </p>
        ) : null}
        <p className="mt-3 text-xs text-muted-foreground">
          Click any text to change it. Use the arrows on an item to move it, or the bin to delete
          it.
        </p>
      </div>
      <EvidenceDashboard saved={saved} brief={brief} onChange={change} />
      <BriefView brief={brief} source={saved.idea} onChange={change} />
    </div>
  );
}
