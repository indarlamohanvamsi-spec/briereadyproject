import { z } from "zod";

const text = z.string().trim();
const list = z.array(text).default([]);
const notes = z.array(z.object({ item: text, reason: text.default("") })).default([]);

export const BUCKETS = { confirmed: "Confirmed", unclear: "Unclear", missing: "Missing" } as const;
export const DELIVERABLES_TITLE = "Deliverables checklist";
export const QUESTIONS_TITLE = "Questions to ask the client";

const rec = (v: unknown): Record<string, unknown> =>
  typeof v === "object" && v !== null ? (v as Record<string, unknown>) : {};
const rows = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const str = (v: unknown): string => (typeof v === "string" ? v : "");

/** Briefs saved before the Confirmed / Unclear / Missing layout are mapped onto it when read. */
function fromLegacy(raw: unknown): unknown {
  const old = rec(raw);
  if ("confirmed" in old || !("verifiedInformation" in old)) return raw;
  return {
    title: old["title"],
    summary: old["summary"],
    confirmed: old["verifiedInformation"],
    unclear: rows(old["couldNotVerify"]).map((c) => ({
      item: str(rec(c)["claim"]),
      reason: str(rec(c)["reason"]),
    })),
    missing: rows(old["toBeConfirmed"]).map((t) => ({
      item: str(rec(t)["item"]),
      reason: str(rec(t)["reason"]),
    })),
    deliverables: rows(old["features"]).map((f) => ({ text: str(rec(f)["name"]), done: false })),
    questions: old["clarificationQuestions"],
  };
}

export const briefSchema = z.preprocess(
  fromLegacy,
  z.object({
    title: text.min(1),
    summary: text.default(""),
    confirmed: list,
    unclear: notes,
    missing: notes,
    deliverables: z.array(z.object({ text, done: z.boolean().catch(false) })).default([]),
    questions: list,
  }),
);

export type Brief = z.infer<typeof briefSchema>;

/** Drops rows the editor left blank, so a saved brief never shows empty items. */
export function cleanBrief(brief: Brief): Brief {
  const keep = (items: string[]) => items.map((i) => i.trim()).filter(Boolean);
  return {
    ...brief,
    title: brief.title.trim(),
    confirmed: keep(brief.confirmed),
    unclear: brief.unclear.filter((u) => u.item.trim()),
    missing: brief.missing.filter((m) => m.item.trim()),
    deliverables: brief.deliverables.filter((d) => d.text.trim()),
    questions: keep(brief.questions),
  };
}

const BRIEF_MAX_CHARS = 60000;

export const briefUpdateSchema = z.object({
  id: z.uuid(),
  brief: briefSchema.refine((b) => JSON.stringify(b).length <= BRIEF_MAX_CHARS, "Brief is too long"),
});

export type UpdateResult = { ok: true; brief: Brief } | { ok: false; error: string };

export const IDEA_MIN = 15;
export const IDEA_MAX = 5000;

export const ideaInputSchema = z.object({
  idea: z.string().trim().min(IDEA_MIN).max(IDEA_MAX),
  projectType: z.string().trim().max(60).optional(),
  timeframe: z.string().trim().max(60).optional(),
  teamSize: z.string().trim().max(60).optional(),
});

export type IdeaInput = z.infer<typeof ideaInputSchema>;

export type SavedBrief = {
  id: string;
  idea: string;
  projectType: string | null;
  timeframe: string | null;
  teamSize: string | null;
  createdAt: string;
  brief: Brief;
};

export type GenerateResult = { ok: true; saved: SavedBrief } | { ok: false; error: string };

function bullets(items: string[]): string {
  return items.length ? items.map((i) => `- ${i}`).join("\n") : "- None";
}

const noteLine = (n: { item: string; reason: string }) => (n.reason ? `${n.item}: ${n.reason}` : n.item);

export function briefToMarkdown(brief: Brief, idea?: string): string {
  const parts: string[] = [`# ${brief.title}`, ""];
  if (brief.summary) parts.push(brief.summary, "");
  if (idea) parts.push("## Client request", idea, "");
  parts.push(`## ${BUCKETS.confirmed}`, bullets(brief.confirmed), "");
  parts.push(`## ${BUCKETS.unclear}`, bullets(brief.unclear.map(noteLine)), "");
  parts.push(`## ${BUCKETS.missing}`, bullets(brief.missing.map(noteLine)), "");
  parts.push(
    `## ${DELIVERABLES_TITLE}`,
    brief.deliverables.length
      ? brief.deliverables.map((d) => `- [${d.done ? "x" : " "}] ${d.text}`).join("\n")
      : "- None",
    "",
  );
  parts.push(
    `## ${QUESTIONS_TITLE}`,
    brief.questions.length ? brief.questions.map((q, i) => `${i + 1}. ${q}`).join("\n") : "- None",
    "",
  );
  return parts.join("\n");
}
