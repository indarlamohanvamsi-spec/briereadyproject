import { z } from "zod";
import type { Validation } from "./evidence";

const text = z.string().trim();
const list = z.array(text).default([]);
/** "suggestion" says what to ask, provide or look into next; it never states a fact. */
const notes = z.array(z.object({ item: text, reason: text.default(""), suggestion: text.default("") })).default([]);

export const TASK_CATEGORIES = {
  documentation: "Documentation",
  development: "Project Development",
  presentation: "Presentation",
  submission: "Submission Requirements",
  other: "Other",
} as const;
export type TaskCategory = keyof typeof TASK_CATEGORIES;
const CATEGORY_KEYS = Object.keys(TASK_CATEGORIES) as [TaskCategory, ...TaskCategory[]];

/** "detail" holds a deadline, format or hand-over rule only when the source states one. */
const deliverable = z.object({
  text,
  done: z.boolean().catch(false),
  category: z.enum(CATEGORY_KEYS).catch("other"),
  detail: text.catch(""),
});
export type Deliverable = z.infer<typeof deliverable>;

export const BUCKETS = { confirmed: "Confirmed", unclear: "Unclear", missing: "Missing" } as const;
export const DELIVERABLES_TITLE = "Deliverables checklist";
export const QUESTIONS_TITLE = "Questions to ask the client";
export const RISKS_TITLE = "Risk flags";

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

/** Confirmed items saved before quotes existed were plain strings. */
const confirmedItem = z.preprocess(
  (v) => (typeof v === "string" ? { item: v, quote: "" } : v),
  z.object({ item: text, quote: text.default("") }),
);

export const briefSchema = z.preprocess(
  fromLegacy,
  z.object({
    title: text.min(1),
    summary: text.default(""),
    confirmed: z.array(confirmedItem).default([]),
    unclear: notes,
    missing: notes,
    riskFlags: z.array(z.object({ phrase: text, why: text.default("") })).default([]),
    deliverables: z.array(deliverable).default([]),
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
    confirmed: brief.confirmed.filter((c) => c.item.trim()),
    unclear: brief.unclear.filter((u) => u.item.trim()),
    missing: brief.missing.filter((m) => m.item.trim()),
    riskFlags: brief.riskFlags.filter((r) => r.phrase.trim()),
    deliverables: brief.deliverables.filter((d) => d.text.trim()),
    questions: keep(brief.questions),
  };
}

/**
 * Where a quote sits in the client's text, or null when it is not there word for word.
 * Only spacing and line breaks may differ; words, punctuation and capitals must match.
 */
export function findQuote(source: string, quote: string): { start: number; end: number } | null {
  const words = quote.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return null;
  const pattern = words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("\\s+");
  const match = new RegExp(pattern).exec(source);
  return match ? { start: match.index, end: match.index + match[0].length } : null;
}

export const QUOTE_NOT_FOUND = "The quote for this could not be found word for word in the client's message.";

export const QUOTE_NEXT_STEP = "Ask the client to confirm this in writing.";

/** Confirmed items whose quote is not in the client's text are moved to Unclear. */
export function verifyConfirmed(brief: Brief, source: string): Brief {
  const confirmed = brief.confirmed.filter((c) => findQuote(source, c.quote));
  const moved = brief.confirmed
    .filter((c) => !findQuote(source, c.quote))
    .map((c) => ({ item: c.item, reason: QUOTE_NOT_FOUND, suggestion: QUOTE_NEXT_STEP }));
  return moved.length ? { ...brief, confirmed, unclear: [...brief.unclear, ...moved] } : brief;
}

export type Bucket = keyof typeof BUCKETS;

const QUOTE_NOTE = /^Client wrote: "([\s\S]*)"$/;

/**
 * Moves one item between Confirmed, Unclear and Missing, adding it to the end of the new bucket.
 * A Confirmed quote is kept as the note so it survives the move and comes back with the item.
 */
export function moveItem(brief: Brief, from: Bucket, index: number, to: Bucket): Brief {
  const row = brief[from][index];
  if (!row || from === to) return brief;
  const note = "quote" in row ? (row.quote ? `Client wrote: "${row.quote}"` : "") : row.reason;
  const without = <T,>(items: T[], bucket: Bucket) =>
    bucket === from ? items.filter((_, i) => i !== index) : items;
  const next: Brief = {
    ...brief,
    confirmed: without(brief.confirmed, "confirmed"),
    unclear: without(brief.unclear, "unclear"),
    missing: without(brief.missing, "missing"),
  };
  if (to === "confirmed") {
    const quote = "quote" in row ? row.quote : (QUOTE_NOTE.exec(row.reason)?.[1] ?? "");
    next.confirmed = [...next.confirmed, { item: row.item, quote }];
  } else {
    next[to] = [...next[to], { item: row.item, reason: note, suggestion: "suggestion" in row ? row.suggestion : "" }];
  }
  return next;
}

export type ChecklistProgress = { total: number; completed: number; pending: number; percent: number };

/** Progress over the tasks that have text; blank rows still being typed do not count. */
export function checklistProgress(brief: Brief): ChecklistProgress {
  const tasks = brief.deliverables.filter((d) => d.text.trim());
  const completed = tasks.filter((d) => d.done).length;
  return {
    total: tasks.length,
    completed,
    pending: tasks.length - completed,
    percent: tasks.length ? Math.round((completed / tasks.length) * 100) : 0,
  };
}

export type TaskGroup = { category: TaskCategory; tasks: { index: number; task: Deliverable }[] };

/** Tasks grouped by category in a fixed order; each keeps its position in the brief so it can be edited. */
export function groupDeliverables(brief: Brief): TaskGroup[] {
  return CATEGORY_KEYS.map((category) => ({
    category,
    tasks: brief.deliverables.map((task, index) => ({ index, task })).filter((t) => t.task.category === category),
  })).filter((g) => g.tasks.length);
}

/** The client questions as a numbered list, ready to paste into an email or message. */
export function questionsToText(brief: Brief): string {
  return brief.questions
    .map((q) => q.trim())
    .filter(Boolean)
    .map((q, i) => `${i + 1}. ${q}`)
    .join("\n");
}

const BRIEF_MAX_CHARS = 60000;

export const briefUpdateSchema = z.object({
  id: z.uuid(),
  brief: briefSchema.refine((b) => JSON.stringify(b).length <= BRIEF_MAX_CHARS, "Brief is too long"),
});

export type UpdateResult = { ok: true; brief: Brief } | { ok: false; error: string };

export const IDEA_MIN = 15;
export const IDEA_MAX = 5000;
/** Uploaded documents may be much longer than a pasted message. */
export const DOC_MAX = 60000;

export type RequestCheck = { ok: true } | { ok: false; kind: "empty" | "short" | "long"; message: string };

/** Friendly check of the pasted client request before it is sent for a brief. */
export function checkRequest(value: string): RequestCheck {
  const length = value.trim().length;
  if (length === 0) {
    return {
      ok: false,
      kind: "empty",
      message: "Nothing to read yet. Paste your client's email or message above, or try one of the samples.",
    };
  }
  if (length < IDEA_MIN) {
    return {
      ok: false,
      kind: "short",
      message: `That's a bit short to build a brief from. Paste the client's full message, at least ${IDEA_MIN} characters.`,
    };
  }
  if (length > IDEA_MAX) {
    const over = (length - IDEA_MAX).toLocaleString("en-US");
    return {
      ok: false,
      kind: "long",
      message: `That's a lot of text: ${over} characters over the ${IDEA_MAX.toLocaleString("en-US")} limit. Keep the parts about the project and trim signatures, greetings or older replies.`,
    };
  }
  return { ok: true };
}

export const ideaInputSchema = z
  .object({
    idea: z.string().trim().min(IDEA_MIN).max(DOC_MAX),
    /** File name of an uploaded document; pasted text has none and keeps the shorter limit. */
    sourceName: z.string().trim().min(1).max(120).optional(),
    projectType: z.string().trim().max(60).optional(),
    timeframe: z.string().trim().max(60).optional(),
    teamSize: z.string().trim().max(60).optional(),
  })
  .refine((d) => d.sourceName !== undefined || d.idea.length <= IDEA_MAX, "Request is too long");

export type IdeaInput = z.infer<typeof ideaInputSchema>;

export type SavedBrief = {
  id: string;
  idea: string;
  projectType: string | null;
  timeframe: string | null;
  teamSize: string | null;
  createdAt: string;
  brief: Brief;
  sourceName: string | null;
  validation: Validation | null;
};

export type GenerateResult = { ok: true; saved: SavedBrief } | { ok: false; error: string };

function bullets(items: string[]): string {
  return items.length ? items.map((i) => `- ${i}`).join("\n") : "- None";
}

const noteLine = (n: { item: string; reason: string; suggestion: string }) =>
  (n.reason ? `${n.item}: ${n.reason}` : n.item) + (n.suggestion ? ` Next step: ${n.suggestion}` : "");

export function briefToMarkdown(brief: Brief, idea?: string): string {
  const parts: string[] = [`# ${brief.title}`, ""];
  if (brief.summary) parts.push(brief.summary, "");
  if (idea) parts.push("## Client request", idea, "");
  parts.push(`## ${BUCKETS.confirmed}`, bullets(brief.confirmed.map((c) => (c.quote ? `${c.item} (client wrote: "${c.quote}")` : c.item))), "");
  parts.push(`## ${BUCKETS.unclear}`, bullets(brief.unclear.map(noteLine)), "");
  parts.push(`## ${BUCKETS.missing}`, bullets(brief.missing.map(noteLine)), "");
  parts.push(
    `## ${RISKS_TITLE}`,
    bullets(brief.riskFlags.map((r) => (r.why ? `"${r.phrase}": ${r.why}` : `"${r.phrase}"`))),
    "",
  );
  parts.push(
    `## ${DELIVERABLES_TITLE}`,
    brief.deliverables.length
      ? brief.deliverables
          .map((d) => `- [${d.done ? "x" : " "}] ${d.text}${d.detail ? ` (${d.detail})` : ""}`)
          .join("\n")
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
