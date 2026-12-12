import { describe, expect, it } from "vitest";
import {
  briefSchema,
  IDEA_MAX,
  briefToMarkdown,
  checkRequest,
  cleanBrief,
  findQuote,
  moveItem,
  questionsToText,
  verifyConfirmed,
} from "@/lib/brief-schema";

const brief = briefSchema.parse({
  title: "Bakery website",
  confirmed: [{ item: "The client runs a bakery", quote: "website for our bakery" }],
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
      confirmed: [...brief.confirmed, { item: "  ", quote: "" }],
      missing: [...brief.missing, { item: "", reason: "", suggestion: "" }],
      deliverables: [...brief.deliverables, { text: " ", done: false, category: "other" as const, detail: "" }],
    });
    expect(edited.confirmed).toHaveLength(1);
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
    expect(old.confirmed).toEqual([{ item: "Client has two gyms", quote: "" }]);
    expect(old.missing).toEqual([{ item: "Launch date", reason: "Not given" }]);
    expect(old.unclear).toEqual([{ item: "Takes two weeks", reason: "No basis" }]);
    expect(old.deliverables).toEqual([{ text: "Class booking", done: false }]);
    expect(old.questions).toEqual(["Which payment provider?"]);
  });
});

describe("confirmed quotes", () => {
  const source =
    "Hi, we need a website for our bakery. Something modern,\nmaybe with online orders. We want it soon, budget is flexible.";
  const withConfirmed = (confirmed: { item: string; quote: string }[]) =>
    briefSchema.parse({ title: "Bakery website", confirmed });

  it("keeps a confirmed item whose quote is in the client's text word for word", () => {
    const checked = verifyConfirmed(
      withConfirmed([{ item: "They want a website", quote: "we need a website for our bakery" }]),
      source,
    );
    expect(checked.confirmed).toHaveLength(1);
    expect(checked.unclear).toHaveLength(0);
  });

  it("moves an item to Unclear when its quote is not in the client's text", () => {
    const checked = verifyConfirmed(
      withConfirmed([
        { item: "They want a website", quote: "we need a website for our bakery" },
        { item: "They want online orders", quote: "we need online orders" },
        { item: "They want it modern", quote: "something modern" },
        { item: "They have a flexible budget", quote: "" },
      ]),
      source,
    );
    expect(checked.confirmed.map((c) => c.item)).toEqual(["They want a website"]);
    expect(checked.unclear.map((u) => u.item)).toEqual([
      "They want online orders",
      "They want it modern",
      "They have a flexible budget",
    ]);
  });

  it("finds where the quote sits so it can be highlighted, even across a line break", () => {
    const range = findQuote(source, "Something modern, maybe with online orders");
    expect(range && source.slice(range.start, range.end)).toBe(
      "Something modern,\nmaybe with online orders",
    );
    expect(findQuote(source, "a mobile app")).toBeNull();
  });
});

describe("moving items between buckets", () => {
  it("moves an Unclear item to Missing and keeps its note", () => {
    const next = moveItem(brief, "unclear", 0, "missing");
    expect(next.unclear).toEqual([]);
    expect(next.missing).toEqual([
      { item: "Budget", reason: "No amount given" },
      { item: "Online orders", reason: "Client only said maybe" },
    ]);
    expect(next.confirmed).toEqual(brief.confirmed);
  });

  it("moves a Missing item to Confirmed with an empty quote", () => {
    const next = moveItem(brief, "missing", 0, "confirmed");
    expect(next.missing).toEqual([]);
    expect(next.confirmed[1]).toEqual({ item: "Budget", quote: "" });
  });

  it("keeps the client's quote when a Confirmed item moves out and back", () => {
    const out = moveItem(brief, "confirmed", 0, "unclear");
    expect(out.confirmed).toEqual([]);
    expect(out.unclear[1]).toEqual({
      item: "The client runs a bakery",
      reason: 'Client wrote: "website for our bakery"',
    });
    const back = moveItem(out, "unclear", 1, "confirmed");
    expect(back.confirmed).toEqual(brief.confirmed);
  });
});

describe("copying client questions", () => {
  it("gives a numbered list and skips blank questions", () => {
    const text = questionsToText({ ...brief, questions: ["When do you need it?", "  ", "Who approves?"] });
    expect(text).toBe("1. When do you need it?\n2. Who approves?");
  });
});

describe("risk flags", () => {
  const flagged = briefSchema.parse({
    title: "Bakery website",
    riskFlags: [{ phrase: "soon", why: "No date given" }, { phrase: "  ", why: "" }],
  });

  it("exports risk flags in their own section and drops blank ones", () => {
    const md = briefToMarkdown(cleanBrief(flagged));
    const risks = md.slice(md.indexOf("## Risk flags"), md.indexOf("## Deliverables checklist"));
    expect(risks.trim().split("\n")).toEqual(["## Risk flags", '- "soon": No date given']);
  });

  it("opens briefs saved before risk flags existed", () => {
    expect(brief.riskFlags).toEqual([]);
  });
});

describe("checking the pasted request", () => {
  const kind = (value: string) => {
    const res = checkRequest(value);
    return res.ok ? "ok" : res.kind;
  };

  it("tells empty, very short and very long input apart", () => {
    expect(kind("   ")).toBe("empty");
    expect(kind("Need a site")).toBe("short");
    expect(kind("x".repeat(IDEA_MAX + 1))).toBe("long");
    expect(kind("Hi, we need a website for our bakery.")).toBe("ok");
    expect(kind("x".repeat(IDEA_MAX))).toBe("ok");
  });

  it("gives each problem its own message", () => {
    const messages = ["", "Need a site", "x".repeat(IDEA_MAX + 250)].map((v) => {
      const res = checkRequest(v);
      return res.ok ? "" : res.message;
    });
    expect(new Set(messages).size).toBe(3);
    expect(messages[2]).toContain("250 characters over");
  });
});
