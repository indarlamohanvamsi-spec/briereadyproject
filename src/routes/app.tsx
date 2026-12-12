import { useEffect, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import {
  AlertCircle,
  FileText,
  Loader2,
  RotateCw,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { EditableBrief } from "@/components/brief-editor";
import { SiteFooter, SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { IDEA_MAX, checkRequest, type SavedBrief } from "@/lib/brief-schema";
import { generateBriefFn } from "@/lib/briefs.functions";
import { readDocument, type LoadedDocument } from "@/lib/read-document";
import { addRecent, readRecent, removeRecent, type RecentBrief } from "@/lib/recent-briefs";
import { PROJECT_TYPES, SAMPLE_PROMPTS } from "@/lib/samples";
import { cn } from "@/lib/utils";

const DESCRIPTION =
  "Paste a client's project request and generate a structured, editable brief that sorts what is confirmed, unclear and missing.";

export const Route = createFileRoute("/app")({
  validateSearch: (search: Record<string, unknown>): { sample?: number } => {
    const n = Number(search["sample"]);
    return Number.isInteger(n) && n >= 0 && n < SAMPLE_PROMPTS.length ? { sample: n } : {};
  },
  head: () => ({
    meta: [
      { title: "Workspace — BriefReady" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "Workspace — BriefReady" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Workspace,
});

function Workspace() {
  const { sample } = Route.useSearch();
  const initial = sample === undefined ? undefined : SAMPLE_PROMPTS[sample];

  const [idea, setIdea] = useState(initial?.idea ?? "");
  const [projectType, setProjectType] = useState(initial?.projectType ?? "");
  const [timeframe, setTimeframe] = useState(initial?.timeframe ?? "");
  const [teamSize, setTeamSize] = useState(initial?.teamSize ?? "");
  const [result, setResult] = useState<SavedBrief | null>(null);
  const [inputMessage, setInputMessage] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const ideaRef = useRef<HTMLTextAreaElement>(null);
  const [recent, setRecent] = useState<RecentBrief[]>([]);
  const [origin, setOrigin] = useState("");
  const resultRef = useRef<HTMLDivElement>(null);
  const [doc, setDoc] = useState<LoadedDocument | null>(null);
  const [reading, setReading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  async function loadFile(file: File | undefined) {
    if (!file || reading || mutation.isPending) return;
    setReading(true);
    setInputMessage(null);
    try {
      const res = await readDocument(file);
      if (res.ok) setDoc(res.document);
      else setInputMessage(res.message);
    } finally {
      setReading(false);
    }
  }

  useEffect(() => {
    setRecent(readRecent());
    setOrigin(window.location.origin);
  }, []);

  const generate = useServerFn(generateBriefFn);
  const mutation = useMutation({
    mutationFn: generate,
    onMutate: () => {
      setInputMessage(null);
      setFailure(null);
      requestAnimationFrame(() =>
        resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
      );
    },
    onSuccess: (res) => {
      if (!res.ok) {
        setFailure(res.error);
        return;
      }
      setResult(res.saved);
      setRecent(
        addRecent({
          id: res.saved.id,
          title: res.saved.brief.title,
          createdAt: res.saved.createdAt,
        }),
      );
      requestAnimationFrame(() =>
        resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
      );
    },
    onError: () => {
      setFailure(
        "Something went wrong while writing your brief. Your text is still here, so you can try again.",
      );
    },
  });

  const check = checkRequest(idea);
  const tooLong = !check.ok && check.kind === "long";
  const lastRequest = mutation.variables;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (mutation.isPending || reading) return;
    if (!doc && !check.ok) {
      setInputMessage(check.message);
      ideaRef.current?.focus();
      return;
    }
    mutation.mutate({
      data: {
        idea: doc ? doc.text : idea.trim(),
        ...(doc ? { sourceName: doc.name } : {}),
        ...(projectType ? { projectType } : {}),
        ...(timeframe.trim() ? { timeframe: timeframe.trim() } : {}),
        ...(teamSize.trim() ? { teamSize: teamSize.trim() } : {}),
      },
    });
  }

  function useSample(i: number) {
    const s = SAMPLE_PROMPTS[i];
    if (!s) return;
    setDoc(null);
    setIdea(s.idea);
    setProjectType(s.projectType);
    setTimeframe(s.timeframe);
    setTeamSize(s.teamSize);
    setInputMessage(null);
  }

  return (
    <div className="min-h-screen bg-surface">
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
        <div className="mb-8">
          <h1 className="text-3xl font-bold sm:text-4xl">Workspace</h1>
          <p className="mt-2 text-muted-foreground">
            Paste your client's email or message exactly as they sent it. Messy is fine.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <form
            onSubmit={submit}
            className="rounded-2xl border border-border bg-card p-5 shadow-soft sm:p-7"
          >
            {doc ? (
              <div className="flex items-center gap-3 rounded-xl border border-border bg-background p-4">
                <FileText className="size-5 shrink-0 text-primary" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{doc.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {doc.pages} {doc.pages === 1 ? "page" : "pages"} ·{" "}
                    {doc.text.length.toLocaleString("en-US")} characters
                  </p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Remove document"
                  disabled={mutation.isPending}
                  onClick={() => setDoc(null)}
                >
                  <X />
                </Button>
              </div>
            ) : (
              <>
                <Label htmlFor="idea" className="text-base font-semibold">
                  Client's project request
                </Label>
                <Textarea
                  id="idea"
                  value={idea}
                  ref={ideaRef}
                  onChange={(e) => {
                    setIdea(e.target.value);
                    setInputMessage(null);
                  }}
                  aria-invalid={tooLong || inputMessage !== null}
                  rows={9}
                  placeholder="e.g. Hi, we need a website for our bakery. Something modern, maybe with online orders..."
                  className="mt-2 resize-y text-base"
                />
                <div className="mt-1.5 flex justify-between gap-3 text-xs text-muted-foreground">
                  <span>
                    {check.ok
                      ? "Looks good."
                      : check.kind === "long"
                        ? "Too long. Trim it down to the parts about the project."
                        : check.kind === "short"
                          ? "Keep going, a few more words and we can start."
                          : "Paste the message exactly as the client sent it."}
                  </span>
                  <span className={cn("shrink-0", tooLong && "font-semibold text-destructive")}>
                    {idea.trim().length.toLocaleString("en-US")}/{IDEA_MAX.toLocaleString("en-US")}
                  </span>
                </div>
              </>
            )}

            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                void loadFile(e.dataTransfer.files[0]);
              }}
              className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-dashed border-input p-4"
            >
              <input
                ref={fileRef}
                type="file"
                accept=".pdf,.txt,.md,application/pdf,text/plain,text/markdown"
                className="hidden"
                onChange={(e) => {
                  void loadFile(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
              <Button
                type="button"
                variant="outline"
                disabled={reading || mutation.isPending}
                onClick={() => fileRef.current?.click()}
              >
                {reading ? <Loader2 className="animate-spin" /> : <Upload />}
                {reading ? "Reading…" : doc ? "Replace document" : "Upload document"}
              </Button>
              <span className="text-xs text-muted-foreground">
                Or drop a file here. PDF, TXT or MD, up to 15 MB.
              </span>
            </div>

            <div className="mt-5">
              <p className="text-sm font-medium">Try a sample</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {SAMPLE_PROMPTS.map((s, i) => (
                  <button
                    key={s.label}
                    type="button"
                    onClick={() => useSample(i)}
                    className="rounded-full border border-border bg-background px-3.5 py-1.5 text-sm font-medium transition-colors hover:border-primary/50 hover:bg-secondary hover:text-secondary-foreground"
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            <fieldset className="mt-6">
              <legend className="text-sm font-medium">
                Project type <span className="font-normal text-muted-foreground">(optional)</span>
              </legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {PROJECT_TYPES.map((t) => (
                  <button
                    key={t}
                    type="button"
                    aria-pressed={projectType === t}
                    onClick={() => setProjectType(projectType === t ? "" : t)}
                    className={cn(
                      "rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors",
                      projectType === t
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-background hover:border-primary/50",
                    )}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </fieldset>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="timeframe">
                  Deadline <span className="font-normal text-muted-foreground">(optional)</span>
                </Label>
                <Input
                  id="timeframe"
                  value={timeframe}
                  onChange={(e) => setTimeframe(e.target.value)}
                  maxLength={60}
                  placeholder="e.g. 6 weeks"
                  className="mt-1.5"
                />
              </div>
              <div>
                <Label htmlFor="team">
                  Your team <span className="font-normal text-muted-foreground">(optional)</span>
                </Label>
                <Input
                  id="team"
                  value={teamSize}
                  onChange={(e) => setTeamSize(e.target.value)}
                  maxLength={60}
                  placeholder="e.g. Just me"
                  className="mt-1.5"
                />
              </div>
            </div>

            {inputMessage ? (
              <div
                role="alert"
                className="mt-5 flex gap-2.5 rounded-xl border border-warning/40 bg-warning-soft p-3.5 text-sm text-warning"
              >
                <AlertCircle className="mt-0.5 size-4 shrink-0" />
                <span>{inputMessage}</span>
              </div>
            ) : null}

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Button
                type="submit"
                variant="brand"
                size="lg"
                disabled={mutation.isPending || reading}
                className="h-12 px-7 text-base"
              >
                {mutation.isPending ? (
                  <>
                    <Loader2 className="animate-spin" /> Generating…
                  </>
                ) : (
                  <>
                    <Sparkles /> Generate brief
                  </>
                )}
              </Button>
              <Button
                type="button"
                variant="ghost"
                disabled={mutation.isPending}
                onClick={() => {
                  setDoc(null);
                  setIdea("");
                  setProjectType("");
                  setTimeframe("");
                  setTeamSize("");
                  setInputMessage(null);
                }}
              >
                Clear
              </Button>
            </div>
          </form>

          <aside className="rounded-2xl border border-border bg-card p-5 shadow-soft">
            <h2 className="text-base font-semibold">Recent briefs</h2>
            <p className="mt-1 text-xs text-muted-foreground">Saved on this device.</p>
            {recent.length ? (
              <ul className="mt-4 space-y-1.5">
                {recent.map((r) => (
                  <li key={r.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-1">
                    <Link
                      to="/brief/$id"
                      params={{ id: r.id }}
                      className="flex min-w-0 items-center gap-2 rounded-lg px-2 py-2 text-sm font-medium hover:bg-secondary"
                    >
                      <FileText className="size-4 shrink-0 text-primary" />
                      <span className="truncate">{r.title}</span>
                    </Link>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Remove ${r.title} from recent briefs`}
                      onClick={() => setRecent(removeRecent(r.id))}
                    >
                      <Trash2 className="text-muted-foreground" />
                    </Button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 rounded-xl border border-dashed border-input p-4 text-sm text-muted-foreground">
                Your generated briefs will appear here.
              </p>
            )}
          </aside>
        </div>

        <div ref={resultRef} className="scroll-mt-24">
          {mutation.isPending ? (
            <div
              role="status"
              className="mt-8 rounded-2xl border border-border bg-card p-8 text-center shadow-soft"
            >
              <Loader2 className="mx-auto size-7 animate-spin text-primary" />
              <p className="mt-3 font-semibold">Reading the client's request…</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Sorting what's confirmed, unclear and missing, and flagging risky wording. This
                usually takes 10 to 30 seconds.
              </p>
              <div className="mx-auto mt-6 max-w-xl space-y-3">
                <div className="h-3 animate-pulse rounded-full bg-muted" />
                <div className="h-3 w-5/6 animate-pulse rounded-full bg-muted" />
                <div className="h-3 w-2/3 animate-pulse rounded-full bg-muted" />
              </div>
            </div>
          ) : failure ? (
            <div
              role="alert"
              className="mt-8 rounded-2xl border border-destructive/30 bg-danger-soft p-6 text-center shadow-soft"
            >
              <AlertCircle className="mx-auto size-7 text-destructive" />
              <p className="mt-3 font-semibold">We couldn't write your brief this time</p>
              <p className="mx-auto mt-1 max-w-xl text-sm text-muted-foreground">{failure}</p>
              <Button
                variant="brand"
                className="mt-4"
                disabled={!lastRequest}
                onClick={() => lastRequest && mutation.mutate(lastRequest)}
              >
                <RotateCw /> Retry
              </Button>
            </div>
          ) : result ? (
            <div className="mt-8">
              <EditableBrief
                key={result.id}
                saved={result}
                label="Your brief"
                heading="h2"
                {...(origin ? { shareUrl: `${origin}/brief/${result.id}` } : {})}
                onSaved={(brief) => {
                  setResult({ ...result, brief });
                  setRecent(
                    addRecent({ id: result.id, title: brief.title, createdAt: result.createdAt }),
                  );
                }}
              />
            </div>
          ) : null}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
