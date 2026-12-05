import { describe, expect, it } from "vitest";
import { briefSchema, briefToMarkdown } from "@/lib/brief-schema";

const brief = briefSchema.parse({
  title: "Canteen Saver",
  verifiedInformation: ["The team has 4 people"],
  assumptions: ["Students have smartphones"],
  toBeConfirmed: [{ item: "Canteen approval", reason: "Not mentioned" }],
  couldNotVerify: [{ claim: "Cuts waste by 80%", reason: "No source given" }],
});

describe("brief export", () => {
  it("marks unverified information as To be confirmed", () => {
    expect(briefToMarkdown(brief)).toContain("[To be confirmed] Canteen approval");
  });

  it("marks unsupported claims as Could not verify", () => {
    expect(briefToMarkdown(brief)).toContain("[Could not verify] Cuts waste by 80%");
  });

  it("keeps verified information separate from assumptions", () => {
    const md = briefToMarkdown(brief);
    const verified = md.slice(md.indexOf("## Verified information"), md.indexOf("## Assumptions"));
    expect(verified).toContain("The team has 4 people");
    expect(verified).not.toContain("Students have smartphones");
  });
});
