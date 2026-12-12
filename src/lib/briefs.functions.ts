import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { briefUpdateSchema, ideaInputSchema } from "./brief-schema";
import { createBrief, fetchBrief, reanalyzeBrief, updateBrief, validateBrief } from "./briefs.server";
import { validationModeSchema } from "./evidence";

export const generateBriefFn = createServerFn({ method: "POST" })
  .inputValidator((d) => ideaInputSchema.parse(d))
  .handler(async ({ data }) => createBrief(data));

export const getBriefFn = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ id: z.uuid() }).parse(d))
  .handler(async ({ data }) => fetchBrief(data.id));

export const updateBriefFn = createServerFn({ method: "POST" })
  .inputValidator((d) => briefUpdateSchema.parse(d))
  .handler(async ({ data }) => updateBrief(data.id, data.brief));

export const reanalyzeBriefFn = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ id: z.uuid() }).parse(d))
  .handler(async ({ data }) => reanalyzeBrief(data.id));

export const validateBriefFn = createServerFn({ method: "POST" })
  .inputValidator((d) => briefUpdateSchema.extend({ mode: validationModeSchema }).parse(d))
  .handler(async ({ data }) => validateBrief(data.id, data.brief, data.mode));
