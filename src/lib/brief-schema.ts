import { z } from "zod";

const text = z.string().trim();
const list = z.array(text).default([]);

export const PRIORITIES = ["Must have", "Should have", "Nice to have"] as const;

export const briefSchema = z.object({
  title: text.min(1),
  summary: text.default(""),
  problemStatement: text.default(""),
  targetAudience: list,
  objectives: list,
  features: z
    .array(
      z.object({
        name: text,
        description: text.default(""),
        priority: z.enum(PRIORITIES).catch("Should have"),
      }),
    )
    .default([]),
  functionalRequirements: list,
  technicalRequirements: list,
  implementationSteps: z.array(z.object({ title: text, detail: text.default("") })).default([]),
  verifiedInformation: list,
  assumptions: list,
  toBeConfirmed: z.array(z.object({ item: text, reason: text.default("") })).default([]),
  couldNotVerify: z.array(z.object({ claim: text, reason: text.default("") })).default([]),
  clarificationQuestions: list,
});

export type Brief = z.infer<typeof briefSchema>;

/** Drops rows the editor left blank, so a saved brief never shows empty items. */
export function cleanBrief(brief: Brief): Brief {
  const keep = (items: string[]) => items.map((i) => i.trim()).filter(Boolean);
  return {
    ...brief,
    title: brief.title.trim(),
    targetAudience: keep(brief.targetAudience),
    objectives: keep(brief.objectives),
    features: brief.features.filter((f) => f.name.trim()),
    functionalRequirements: keep(brief.functionalRequirements),
    technicalRequirements: keep(brief.technicalRequirements),
    implementationSteps: brief.implementationSteps.filter((s) => s.title.trim()),
    verifiedInformation: keep(brief.verifiedInformation),
    assumptions: keep(brief.assumptions),
    toBeConfirmed: brief.toBeConfirmed.filter((t) => t.item.trim()),
    couldNotVerify: brief.couldNotVerify.filter((c) => c.claim.trim()),
    clarificationQuestions: keep(brief.clarificationQuestions),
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

export const TO_BE_CONFIRMED = "To be confirmed";
export const COULD_NOT_VERIFY = "Could not verify";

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

export function briefToMarkdown(brief: Brief, idea?: string): string {
  const parts: string[] = [`# ${brief.title}`, ""];
  if (brief.summary) parts.push(brief.summary, "");
  if (idea) parts.push("## Client request", idea, "");
  if (brief.problemStatement) parts.push("## Problem", brief.problemStatement, "");
  parts.push("## Target audience", bullets(brief.targetAudience), "");
  parts.push("## Objectives", bullets(brief.objectives), "");
  parts.push(
    "## Features",
    bullets(brief.features.map((f) => `**${f.name}** (${f.priority}): ${f.description}`)),
    "",
  );
  parts.push("## Functional requirements", bullets(brief.functionalRequirements), "");
  parts.push("## Technical requirements", bullets(brief.technicalRequirements), "");
  parts.push(
    "## Implementation steps",
    brief.implementationSteps.length
      ? brief.implementationSteps.map((s, i) => `${i + 1}. **${s.title}**: ${s.detail}`).join("\n")
      : "- None",
    "",
  );
  parts.push("## Verified information (stated by the client)", bullets(brief.verifiedInformation), "");
  parts.push("## Assumptions", bullets(brief.assumptions), "");
  parts.push(
    `## ${TO_BE_CONFIRMED}`,
    bullets(brief.toBeConfirmed.map((t) => `[${TO_BE_CONFIRMED}] ${t.item}${t.reason ? `: ${t.reason}` : ""}`)),
    "",
  );
  parts.push(
    `## ${COULD_NOT_VERIFY}`,
    bullets(brief.couldNotVerify.map((c) => `[${COULD_NOT_VERIFY}] ${c.claim}${c.reason ? `: ${c.reason}` : ""}`)),
    "",
  );
  parts.push("## Clarification questions", bullets(brief.clarificationQuestions), "");
  return parts.join("\n");
}
