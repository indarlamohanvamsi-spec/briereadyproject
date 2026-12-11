import { z } from "zod";
import { findQuote, type Brief } from "./brief-schema";

/** Uploaded documents keep their page breaks as form feeds inside the stored source text. */
export const PAGE_BREAK = "\f";
export const EMPTY_PAGE = "[No readable text on this page]";

export const STATUSES = {
  verified: "Verified",
  partial: "Partially verified",
  unsupported: "Unsupported",
} as const;
export type EvidenceStatus = keyof typeof STATUSES;

export const STATEMENT_SECTIONS = {
  summary: "Summary",
  confirmed: "Confirmed",
  unclear: "Unclear",
  deliverables: "Deliverables",
} as const;
export type StatementSection = keyof typeof STATEMENT_SECTIONS;

const sectionEnum = z.enum(["summary", "confirmed", "unclear", "deliverables"]);
const statusEnum = z.enum(["verified", "partial", "unsupported"]);

const resultSchema = z.object({
  section: sectionEnum,
  statement: z.string(),
  status: statusEnum,
  quote: z.string().default(""),
  explanation: z.string().default(""),
  suggestion: z.string().default(""),
});
export type EvidenceResult = z.infer<typeof resultSchema>;

export const validationSchema = z.object({
  checkedAt: z.string(),
  results: z.array(resultSchema).default([]),
});
export type Validation = z.infer<typeof validationSchema>;

export const validationModeSchema = z.enum(["all", "unchecked"]);
export type ValidationMode = z.infer<typeof validationModeSchema>;
export type ValidateResult = { ok: true; validation: Validation } | { ok: false; error: string };

/** One factual statement of the brief and where it lives, so it can be edited or removed. */
export type Statement = { section: StatementSection; index: number; text: string };

const splitSentences = (summary: string) =>
  summary
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

/**
 * The statements of a brief that claim something about the source: each summary sentence and each
 * Confirmed, Unclear and Deliverables item. Missing items, risk flags and questions claim nothing.
 */
export function listStatements(brief: Brief): Statement[] {
  const of = (section: StatementSection, texts: string[]) =>
    texts.map((text, index) => ({ section, index, text: text.trim() }));
  return [
    ...of("summary", splitSentences(brief.summary)),
    ...of(
      "confirmed",
      brief.confirmed.map((c) => c.item),
    ),
    ...of(
      "unclear",
      brief.unclear.map((u) => u.item),
    ),
    ...of(
      "deliverables",
      brief.deliverables.map((d) => d.text),
    ),
  ].filter((s) => s.text);
}

/** A result belongs to a statement only while its wording is unchanged; an edit makes it unchecked. */
export const statementKey = (s: { section: StatementSection; text: string }) => `${s.section}:${s.text.trim()}`;
export const resultKey = (r: EvidenceResult) => statementKey({ section: r.section, text: r.statement });

export const NO_QUOTE =
  "No passage could be found word for word in the document to support this, so it is treated as unsupported.";
export const DEFAULT_SUGGESTION = "Remove this statement, or rewrite it using only what the document says.";

/**
 * No quote, no fact: a statement counts as verified or partially verified only when its quote is in
 * the source word for word. Anything else becomes unsupported, and an unsupported result never
 * carries a quote.
 */
export function enforceEvidence(result: EvidenceResult, source: string): EvidenceResult {
  const quote = result.quote.trim();
  if (result.status === "unsupported") {
    return { ...result, quote: "", suggestion: result.suggestion.trim() || DEFAULT_SUGGESTION };
  }
  if (quote && findQuote(source, quote)) return { ...result, quote };
  return {
    ...result,
    status: "unsupported",
    quote: "",
    explanation: NO_QUOTE,
    suggestion: result.suggestion.trim() || DEFAULT_SUGGESTION,
  };
}

/** The page a quote sits on, or null when it is not in the source or the source has no pages. */
export function pageOfQuote(source: string, quote: string): number | null {
  if (!source.includes(PAGE_BREAK)) return null;
  const range = findQuote(source, quote);
  if (!range) return null;
  return source.slice(0, range.start).split(PAGE_BREAK).length;
}

export type EvidenceRow = { statement: Statement; result: EvidenceResult | null; page: number | null };

/** Every current statement with its latest check, or no check when it is new or was edited since. */
export function evidenceRows(brief: Brief, validation: Validation | null, source: string): EvidenceRow[] {
  const byKey = new Map((validation?.results ?? []).map((r) => [resultKey(r), r]));
  return listStatements(brief).map((statement) => {
    const found = byKey.get(statementKey(statement));
    const result = found ? enforceEvidence(found, source) : null;
    return { statement, result, page: result?.quote ? pageOfQuote(source, result.quote) : null };
  });
}

export type EvidenceStats = {
  analyzed: number;
  verified: number;
  partial: number;
  unsupported: number;
  unchecked: number;
  /** Verified statements count in full and partially verified ones count half. */
  coverage: number;
};

export function evidenceStats(rows: EvidenceRow[]): EvidenceStats {
  const count = (status: EvidenceStatus) => rows.filter((r) => r.result?.status === status).length;
  const verified = count("verified");
  const partial = count("partial");
  const unsupported = count("unsupported");
  const analyzed = verified + partial + unsupported;
  return {
    analyzed,
    verified,
    partial,
    unsupported,
    unchecked: rows.length - analyzed,
    coverage: analyzed ? Math.round(((verified + partial / 2) / analyzed) * 100) : 0,
  };
}

function withSummarySentences(brief: Brief, change: (sentences: string[]) => string[]): Brief {
  return { ...brief, summary: change(splitSentences(brief.summary)).join(" ") };
}

/** Rewrites one statement in the brief it came from. */
export function editStatement(brief: Brief, at: Statement, text: string): Brief {
  const swap = <T,>(items: T[], next: (item: T) => T) => items.map((x, i) => (i === at.index ? next(x) : x));
  switch (at.section) {
    case "summary":
      return withSummarySentences(brief, (s) => swap(s, () => text));
    case "confirmed":
      return { ...brief, confirmed: swap(brief.confirmed, (c) => ({ ...c, item: text })) };
    case "unclear":
      return { ...brief, unclear: swap(brief.unclear, (u) => ({ ...u, item: text })) };
    case "deliverables":
      return { ...brief, deliverables: swap(brief.deliverables, (d) => ({ ...d, text })) };
  }
}

/** Takes one statement out of the brief. */
export function removeStatement(brief: Brief, at: Statement): Brief {
  const drop = <T,>(items: T[]) => items.filter((_, i) => i !== at.index);
  switch (at.section) {
    case "summary":
      return withSummarySentences(brief, drop);
    case "confirmed":
      return { ...brief, confirmed: drop(brief.confirmed) };
    case "unclear":
      return { ...brief, unclear: drop(brief.unclear) };
    case "deliverables":
      return { ...brief, deliverables: drop(brief.deliverables) };
  }
}
