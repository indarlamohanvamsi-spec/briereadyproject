import { describe, expect, it } from "vitest";
import { briefSchema, briefToMarkdown, cleanBrief } from "@/lib/brief-schema";

const brief = briefSchema.parse({
  title: "Bakery website",
  verifiedInformation: ["The client runs a bakery"],
  assumptions: ["Orders are for pickup"],
  toBeConfirmed: [{ item: "Launch date", reason: "Client only said soon" }],
  couldNotVerify: [{ claim: "Budget is flexible", reason: "No amount given" }],
});

describe("brief export", () => {
  it("marks unverified information as To be confirmed", () => {
    expect(briefToMarkdown(brief)).toContain("[To be confirmed] Launch date");
  });

  it("marks unsupported claims as Could not verify", () => {
    expect(briefToMarkdown(brief)).toContain("[Could not verify] Budget is flexible");
  });

  it("keeps verified information separate from assumptions", () => {
    const md = briefToMarkdown(brief);
    const verified = md.slice(md.indexOf("## Verified information"), md.indexOf("## Assumptions"));
    expect(verified).toContain("The client runs a bakery");
    expect(verified).not.toContain("Orders are for pickup");
  });

  it("drops rows left blank while editing", () => {
    const edited = cleanBrief({
      ...brief,
      objectives: ["Launch the site", "  "],
      toBeConfirmed: [...brief.toBeConfirmed, { item: "", reason: "" }],
    });
    expect(edited.objectives).toEqual(["Launch the site"]);
    expect(edited.toBeConfirmed).toHaveLength(1);
  });
});
