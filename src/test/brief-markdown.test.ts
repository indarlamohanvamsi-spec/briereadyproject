import { describe, expect, it } from "vitest";
import { briefSchema, briefToMarkdown, cleanBrief } from "@/lib/brief-schema";

const brief = briefSchema.parse({
  title: "Bakery website",
  confirmed: ["The client runs a bakery"],
  unclear: [{ item: "Online orders", reason: "Client only said maybe" }],
  missing: [{ item: "Budget", reason: "No amount given" }],
  deliverables: [
    { text: "Home page", done: true },
    { text: "Menu page", done: false },
  ],
  questions: ["When do you need the site live?"],
});

const section = (md: string, from: string, to: string) => md.slice(md.indexOf(from), md.indexOf(to));

describe("brief export", () => {
  it("keeps Confirmed, Unclear and Missing in separate sections", () => {
    const md = briefToMarkdown(brief);
    const confirmed = section(md, "## Confirmed", "## Unclear");
    const unclear = section(md, "## Unclear", "## Missing");
    const missing = section(md, "## Missing", "## Deliverables checklist");
    expect(confirmed).toContain("The client runs a bakery");
    expect(confirmed).not.toContain("Online orders");
    expect(unclear).toContain("Online orders: Client only said maybe");
    expect(unclear).not.toContain("Budget");
    expect(missing).toContain("Budget: No amount given");
  });

  it("exports the deliverables checklist with its ticks", () => {
    const md = briefToMarkdown(brief);
    expect(md).toContain("- [x] Home page");
    expect(md).toContain("- [ ] Menu page");
  });

  it("lists the questions to ask the client", () => {
    const md = briefToMarkdown(brief);
    expect(md.slice(md.indexOf("## Questions to ask the client"))).toContain(
      "1. When do you need the site live?",
    );
  });

  it("drops rows left blank while editing", () => {
    const edited = cleanBrief({
      ...brief,
      confirmed: ["The client runs a bakery", "  "],
      missing: [...brief.missing, { item: "", reason: "" }],
      deliverables: [...brief.deliverables, { text: " ", done: false }],
    });
    expect(edited.confirmed).toEqual(["The client runs a bakery"]);
    expect(edited.missing).toHaveLength(1);
    expect(edited.deliverables).toHaveLength(2);
  });

  it("still opens briefs saved in the earlier layout", () => {
    const old = briefSchema.parse({
      title: "Old brief",
      verifiedInformation: ["Client has two gyms"],
      toBeConfirmed: [{ item: "Launch date", reason: "Not given" }],
      couldNotVerify: [{ claim: "Takes two weeks", reason: "No basis" }],
      features: [{ name: "Class booking", description: "Book a class", priority: "Must have" }],
      clarificationQuestions: ["Which payment provider?"],
    });
    expect(old.confirmed).toEqual(["Client has two gyms"]);
    expect(old.missing).toEqual([{ item: "Launch date", reason: "Not given" }]);
    expect(old.unclear).toEqual([{ item: "Takes two weeks", reason: "No basis" }]);
    expect(old.deliverables).toEqual([{ text: "Class booking", done: false }]);
    expect(old.questions).toEqual(["Which payment provider?"]);
  });
});
