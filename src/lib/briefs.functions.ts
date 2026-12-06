import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { briefUpdateSchema, ideaInputSchema } from "./brief-schema";
import { createBrief, fetchBrief, updateBrief } from "./briefs.server";

export const generateBriefFn = createServerFn({ method: "POST" })
  .inputValidator((d) => ideaInputSchema.parse(d))
  .handler(async ({ data }) => createBrief(data));

export const getBriefFn = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ id: z.uuid() }).parse(d))
  .handler(async ({ data }) => fetchBrief(data.id));

export const updateBriefFn = createServerFn({ method: "POST" })
  .inputValidator((d) => briefUpdateSchema.parse(d))
  .handler(async ({ data }) => updateBrief(data.id, data.brief));
