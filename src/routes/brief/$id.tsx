import { useEffect, useState } from "react";
import { queryOptions, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import {
  createFileRoute,
  Link,
  notFound,
  useRouter,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { EditableBrief } from "@/components/brief-editor";
import { SiteFooter, SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { getBriefFn } from "@/lib/briefs.functions";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const briefQuery = (id: string) =>
  queryOptions({
    queryKey: ["brief", id],
    queryFn: async () => {
      const saved = await getBriefFn({ data: { id } });
      if (!saved) throw notFound();
      return saved;
    },
  });

export const Route = createFileRoute("/brief/$id")({
  loader: ({ context, params }) => {
    if (!UUID.test(params.id)) throw notFound();
    return context.queryClient.ensureQueryData(briefQuery(params.id));
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: loaderData ? `${loaderData.brief.title} — BriefReady` : "Project brief — BriefReady" },
      { name: "description", content: "A project brief created with BriefReady." },
      { property: "og:title", content: loaderData?.brief.title ?? "Project brief — BriefReady" },
      { property: "og:description", content: "A project brief created with BriefReady." },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: BriefPage,
  notFoundComponent: BriefNotFound,
  errorComponent: BriefError,
});

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-surface">
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">{children}</main>
      <SiteFooter />
    </div>
  );
}

function BriefNotFound() {
  return (
    <Shell>
      <div className="mx-auto max-w-md rounded-2xl border border-border bg-card p-8 text-center shadow-soft">
        <h1 className="text-2xl font-bold">Brief not found</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          This link doesn't match a saved brief. Check the link or create a new one.
        </p>
        <Button asChild variant="brand" className="mt-6">
          <Link to="/app">Create a brief</Link>
        </Button>
      </div>
    </Shell>
  );
}

function BriefError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <Shell>
      <div className="mx-auto max-w-md rounded-2xl border border-border bg-card p-8 text-center shadow-soft">
        <h1 className="text-2xl font-bold">This brief didn't load</h1>
        <p className="mt-2 text-sm text-muted-foreground">Please try again in a moment.</p>
        <Button
          className="mt-6"
          onClick={() => {
            router.invalidate();
            reset();
          }}
        >
          Try again
        </Button>
      </div>
    </Shell>
  );
}

function BriefPage() {
  const { id } = Route.useParams();
  const { data: saved } = useSuspenseQuery(briefQuery(id));
  const queryClient = useQueryClient();
  const [shareUrl, setShareUrl] = useState<string>();
  useEffect(() => {
    setShareUrl(window.location.href);
  }, []);

  const meta = [saved.projectType, saved.timeframe, saved.teamSize].filter(Boolean);

  return (
    <Shell>
      <Link
        to="/app"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> Back to workspace
      </Link>
      <div className="mt-4">
        <EditableBrief
          key={saved.id}
          saved={saved}
          label="Project brief"
          heading="h1"
          {...(shareUrl ? { shareUrl } : {})}
          onSaved={(brief) => queryClient.setQueryData(briefQuery(id).queryKey, { ...saved, brief })}
          meta={
            meta.length ? (
              <div className="mt-3 flex flex-wrap gap-2">
                {meta.map((m) => (
                  <span
                    key={m}
                    className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold text-secondary-foreground"
                  >
                    {m}
                  </span>
                ))}
              </div>
            ) : null
          }
          extra={
            <details className="mt-4 rounded-xl border border-border bg-surface p-3.5 text-sm">
              <summary className="cursor-pointer font-medium">Original client request</summary>
              <p className="mt-2 whitespace-pre-wrap text-muted-foreground">{saved.idea}</p>
            </details>
          }
        />
      </div>
    </Shell>
  );
}
