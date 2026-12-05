import { useEffect, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { AlertCircle, FileText, Loader2, Sparkles, Trash2 } from "lucide-react";
import { BriefActions, BriefView } from "@/components/brief-view";
import { SiteFooter, SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { IDEA_MAX, IDEA_MIN, type SavedBrief } from "@/lib/brief-schema";
import { generateBriefFn } from "@/lib/briefs.functions";
import { addRecent, readRecent, removeRecent, type RecentBrief } from "@/lib/recent-briefs";
import { PROJECT_TYPES, SAMPLE_PROMPTS } from "@/lib/samples";
import { cn } from "@/lib/utils";

const DESCRIPTION =
  "Describe your project idea and generate a structured, realistic brief with clear flags for anything unverified.";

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
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [recent, setRecent] = useState<RecentBrief[]>([]);
  const [origin, setOrigin] = useState("");
  const resultRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setRecent(readRecent());
    setOrigin(window.location.origin);
  }, []);

  const generate = useServerFn(generateBriefFn);
  const mutation = useMutation({
    mutationFn: generate,
    onMutate: () => {
      setErrorMessage(null);
    },
    onSuccess: (res) => {
      if (!res.ok) {
        setErrorMessage(res.error);
        return;
      }
      setResult(res.saved);
      setRecent(
        addRecent({ id: res.saved.id, title: res.saved.brief.title, createdAt: res.saved.createdAt }),
      );
      requestAnimationFrame(() => resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
    },
    onError: () => {
      setErrorMessage("Something went wrong while generating your brief. Please try again.");
    },
  });

  const trimmed = idea.trim();
  const tooShort = trimmed.length < IDEA_MIN;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (tooShort || mutation.isPending) return;
    mutation.mutate({
      data: {
        idea: trimmed,
        ...(projectType ? { projectType } : {}),
        ...(timeframe.trim() ? { timeframe: timeframe.trim() } : {}),
        ...(teamSize.trim() ? { teamSize: teamSize.trim() } : {}),
      },
    });
  }

  function useSample(i: number) {
    const s = SAMPLE_PROMPTS[i];
    if (!s) return;
    setIdea(s.idea);
    setProjectType(s.projectType);
    setTimeframe(s.timeframe);
    setTeamSize(s.teamSize);
    setErrorMessage(null);
  }

  return (
    <div className="min-h-screen bg-surface">
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
        <div className="mb-8">
          <h1 className="text-3xl font-bold sm:text-4xl">Workspace</h1>
          <p className="mt-2 text-muted-foreground">
            Describe your idea in your own words. Rough is fine.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <form
            onSubmit={submit}
            className="rounded-2xl border border-border bg-card p-5 shadow-soft sm:p-7"
          >
            <Label htmlFor="idea" className="text-base font-semibold">
              Your project idea
            </Label>
            <Textarea
              id="idea"
              value={idea}
              onChange={(e) => setIdea(e.target.value)}
              maxLength={IDEA_MAX}
              rows={7}
              placeholder="e.g. We want to build something that helps first-year students find study groups..."
              className="mt-2 resize-y text-base"
            />
            <div className="mt-1.5 flex justify-between text-xs text-muted-foreground">
              <span>{tooShort ? `Write at least ${IDEA_MIN} characters.` : "Looks good."}</span>
              <span>
                {idea.length}/{IDEA_MAX}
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
                  Time available <span className="font-normal text-muted-foreground">(optional)</span>
                </Label>
                <Input
                  id="timeframe"
                  value={timeframe}
                  onChange={(e) => setTimeframe(e.target.value)}
                  maxLength={60}
                  placeholder="e.g. 48 hours"
                  className="mt-1.5"
                />
              </div>
              <div>
                <Label htmlFor="team">
                  Team size <span className="font-normal text-muted-foreground">(optional)</span>
                </Label>
                <Input
                  id="team"
                  value={teamSize}
                  onChange={(e) => setTeamSize(e.target.value)}
                  maxLength={60}
                  placeholder="e.g. 3 people"
                  className="mt-1.5"
                />
              </div>
            </div>

            {errorMessage ? (
              <div
                role="alert"
                className="mt-5 flex gap-2.5 rounded-xl border border-destructive/30 bg-danger-soft p-3.5 text-sm text-destructive"
              >
                <AlertCircle className="mt-0.5 size-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            ) : null}

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Button
                type="submit"
                variant="brand"
                size="lg"
                disabled={tooShort || mutation.isPending}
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
                  setIdea("");
                  setProjectType("");
                  setTimeframe("");
                  setTeamSize("");
                  setErrorMessage(null);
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
              <p className="mt-3 font-semibold">Analysing your idea…</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Sorting facts from assumptions and drafting your plan. This usually takes 10 to 30 seconds.
              </p>
              <div className="mx-auto mt-6 max-w-xl space-y-3">
                <div className="h-3 animate-pulse rounded-full bg-muted" />
                <div className="h-3 w-5/6 animate-pulse rounded-full bg-muted" />
                <div className="h-3 w-2/3 animate-pulse rounded-full bg-muted" />
              </div>
            </div>
          ) : result ? (
            <div className="mt-8">
              <div className="mb-5 rounded-2xl border border-border bg-card p-5 shadow-soft sm:p-7">
                <p className="text-xs font-semibold tracking-wide text-primary uppercase">Your brief</p>
                <h2 className="mt-1 text-2xl font-bold sm:text-3xl">{result.brief.title}</h2>
                <p className="mt-3 max-w-3xl text-muted-foreground">{result.brief.summary}</p>
                <div className="mt-5">
                  <BriefActions
                    brief={result.brief}
                    idea={result.idea}
                    {...(origin ? { shareUrl: `${origin}/brief/${result.id}` } : {})}
                  />
                </div>
              </div>
              <BriefView brief={result.brief} />
            </div>
          ) : null}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
