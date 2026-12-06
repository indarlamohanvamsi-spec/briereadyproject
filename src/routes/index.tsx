import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BadgeCheck,
  ClipboardList,
  Download,
  HelpCircle,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { DemoPreview } from "@/components/demo-preview";
import { SiteFooter, SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { COULD_NOT_VERIFY, TO_BE_CONFIRMED } from "@/lib/brief-schema";
import { SAMPLE_PROMPTS } from "@/lib/samples";

const DESCRIPTION =
  "Paste a client's email or message asking for a website or app and get a clear, editable project brief, with honest flags for anything the client left unsaid.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "BriefReady — Turn client requests into clear project briefs" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "BriefReady — Turn client requests into clear project briefs" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const FEATURES = [
  {
    icon: ClipboardList,
    title: "A complete brief",
    text: "Objectives, features, target audience, requirements and a step-by-step build plan, sized to what the client asked for.",
  },
  {
    icon: BadgeCheck,
    title: "Facts kept apart from guesses",
    text: "What the client actually wrote is listed as verified. Everything BriefReady filled in is listed as an assumption.",
  },
  {
    icon: HelpCircle,
    title: `"${TO_BE_CONFIRMED}" flags`,
    text: "Missing details such as deadlines, budget and content are flagged so you know what to settle with the client first.",
  },
  {
    icon: ShieldAlert,
    title: `"${COULD_NOT_VERIFY}" flags`,
    text: "Vague promises and claims nobody can back up are called out, so your quote doesn't lean on them.",
  },
  {
    icon: Sparkles,
    title: "Clarification questions",
    text: "A short list of the questions to send back to your client before you quote or start.",
  },
  {
    icon: Download,
    title: "Edit, copy, download, share",
    text: "Change any part of the brief, then copy it, download it as a file, or share its private link with your client.",
  },
];

function Index() {
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main>
        <section className="bg-hero-wash">
          <div className="mx-auto max-w-6xl px-4 pt-16 pb-14 text-center sm:px-6 sm:pt-24 sm:pb-20">
            <p className="mx-auto inline-flex items-center gap-2 rounded-full border border-border bg-card px-3.5 py-1.5 text-xs font-medium text-secondary-foreground shadow-soft">
              <Sparkles className="size-3.5" /> From client message to project brief
            </p>
            <h1 className="mx-auto mt-6 max-w-3xl text-4xl leading-[1.08] font-bold text-balance sm:text-6xl">
              Turn a messy client request into a <span className="text-brand-gradient">brief you can build from</span>
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-base text-pretty text-muted-foreground sm:text-lg">
              Paste the email or message a client sent asking for a website or app. BriefReady turns
              it into a clear project brief you can edit, and tells you honestly what the client
              still hasn't said.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Button asChild variant="brand" size="lg" className="h-12 px-7 text-base">
                <Link to="/app">
                  Create a brief <ArrowRight />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="h-12 px-7 text-base">
                <Link to="/" hash="demo">
                  See the demo
                </Link>
              </Button>
            </div>
            <p className="mt-4 text-sm text-muted-foreground">Free to try. No account needed.</p>
          </div>
        </section>

        <section id="demo" className="mx-auto max-w-6xl scroll-mt-20 px-4 pb-20 sm:px-6">
          <DemoPreview />
        </section>

        <section className="border-y border-border bg-surface">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
            <h2 className="max-w-xl text-3xl font-bold sm:text-4xl">What you get in every brief</h2>
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((f) => (
                <div key={f.title} className="rounded-2xl border border-border bg-card p-6 shadow-soft">
                  <span className="bg-brand-gradient flex size-10 items-center justify-center rounded-xl text-primary-foreground">
                    <f.icon className="size-5" />
                  </span>
                  <h3 className="mt-4 text-lg font-semibold">{f.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="samples" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-20 sm:px-6">
          <h2 className="text-3xl font-bold sm:text-4xl">Start from a sample client request</h2>
          <p className="mt-3 max-w-xl text-muted-foreground">
            Pick one to open it in the workspace, then edit it or generate straight away.
          </p>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {SAMPLE_PROMPTS.map((s, i) => (
              <Link
                key={s.label}
                to="/app"
                search={{ sample: i }}
                className="group flex flex-col rounded-2xl border border-border bg-card p-6 shadow-soft transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-glow"
              >
                <span className="self-start rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold text-secondary-foreground">
                  {s.tag}
                </span>
                <h3 className="mt-4 text-lg font-semibold">{s.label}</h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">“{s.idea}”</p>
                <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
                  Use this request
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
          <div className="bg-brand-gradient rounded-3xl px-6 py-14 text-center text-primary-foreground shadow-glow sm:px-12">
            <h2 className="text-3xl font-bold sm:text-4xl">Know what the client really asked for</h2>
            <p className="mx-auto mt-3 max-w-xl text-primary-foreground/85">
              Get your first brief in under a minute.
            </p>
            <Button asChild variant="secondary" size="lg" className="mt-7 h-12 px-7 text-base">
              <Link to="/app">
                Create a brief <ArrowRight />
              </Link>
            </Button>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
