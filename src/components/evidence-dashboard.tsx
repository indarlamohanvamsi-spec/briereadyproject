import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cleanBrief, findQuote, type Brief, type SavedBrief } from "@/lib/brief-schema";
import { validateBriefFn } from "@/lib/briefs.functions";
import {
  PAGE_BREAK,
  STATEMENT_SECTIONS,
  STATUSES,
  editStatement,
  evidenceRows,
  evidenceStats,
  removeStatement,
  statementKey,
  type EvidenceRow,
  type ValidationMode,
} from "@/lib/evidence";

const label = (r: EvidenceRow) => (r.result ? STATUSES[r.result.status] : "Not checked");

function findIssues(row: EvidenceRow, all: EvidenceRow[]): string[] {
  const issues: string[] = [];
  if (!row.result) issues.push("Not checked yet, or edited since the last check");
  if (row.result?.status === "unsupported") issues.push("No supporting evidence");
  if (row.result?.status === "partial") issues.push("Only partly supported");
  const quote = row.result?.quote ?? "";
  const numbers = row.statement.text.match(/\d+(?:[.,]\d+)*/g) ?? [];
  if (quote && numbers.some((n) => !quote.includes(n)))
    issues.push("Number is missing from the quote");
  const text = row.statement.text.toLowerCase();
  if (all.filter((r) => r.statement.text.toLowerCase() === text).length > 1)
    issues.push("Duplicate claim");
  return issues;
}

export function EvidenceDashboard({
  saved,
  brief,
  onChange,
}: {
  saved: SavedBrief;
  brief: Brief;
  onChange: (brief: Brief) => void;
}) {
  const [validation, setValidation] = useState(saved.validation);
  const [filter, setFilter] = useState("All");
  const [selected, setSelected] = useState<string | null>(null);
  const [approved, setApproved] = useState<string[]>([]);
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState("");
  const storageKey = `evidence-approved:${saved.id}`;

  useEffect(() => {
    try {
      setApproved(JSON.parse(localStorage.getItem(storageKey) ?? "[]"));
    } catch {
      setApproved([]);
    }
  }, [storageKey]);

  const validate = useServerFn(validateBriefFn);
  const run = useMutation({
    mutationFn: (mode: ValidationMode) => {
      const clean = cleanBrief(brief);
      return validate({
        data: { id: saved.id, brief: { ...clean, title: clean.title || "Untitled brief" }, mode },
      });
    },
    onMutate: () => setError(""),
    onSuccess: (res) => (res.ok ? setValidation(res.validation) : setError(res.error)),
    onError: () => setError("The check failed. Please try again."),
  });

  const rows = evidenceRows(brief, validation, saved.idea);
  const stats = evidenceStats(rows);
  const issues = rows.map((r) => findIssues(r, rows));
  const shown = rows.filter((r) => filter === "All" || label(r) === filter);
  const current = rows.find((r) => statementKey(r.statement) === selected);
  const quote = current?.result?.quote ?? "";
  const range = quote ? findQuote(saved.idea, quote) : null;
  const clip = (from: number, to: number) =>
    saved.idea.slice(from, to).replaceAll(PAGE_BREAK, "\n");

  function toggleApprove(key: string) {
    const next = approved.includes(key) ? approved.filter((k) => k !== key) : [...approved, key];
    setApproved(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // Storage can be blocked; approvals then last until the page is closed.
    }
  }

  function download() {
    const report = [
      `# Validation report: ${brief.title}`,
      `Last checked: ${validation ? new Date(validation.checkedAt).toLocaleString() : "never"}`,
      `Coverage: ${stats.coverage}% | Verified: ${stats.verified} | Partial: ${stats.partial} | Unsupported: ${stats.unsupported} | Not checked: ${stats.unchecked}`,
      ...rows.map((r, i) =>
        [
          `\n## ${i + 1}. ${r.statement.text}`,
          `Status: ${label(r)}${approved.includes(statementKey(r.statement)) ? " (approved by reviewer)" : ""}`,
          r.result?.quote
            ? `Evidence: "${r.result.quote}"${r.page ? ` (page ${r.page})` : ""}`
            : "",
          r.result?.explanation ?? "",
          issues[i]?.length ? `Issues: ${issues[i].join("; ")}` : "",
        ]
          .filter(Boolean)
          .join("\n"),
      ),
    ].join("\n");
    const url = URL.createObjectURL(new Blob([report], { type: "text/markdown" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "validation-report.md";
    link.click();
    URL.revokeObjectURL(url);
  }

  const cards = [
    ["Coverage", `${stats.coverage}%`],
    ["Verified", stats.verified],
    ["Partial", stats.partial],
    ["Unsupported", stats.unsupported],
    ["Not checked", stats.unchecked],
    ["With issues", issues.filter((i) => i.length).length],
  ];

  return (
    <section className="mb-5 rounded-2xl border border-border bg-card p-5 shadow-soft sm:p-7">
      <h2 className="text-xl font-bold">Evidence Validator</h2>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button variant="brand" disabled={run.isPending} onClick={() => run.mutate("all")}>
          {run.isPending ? "Checking…" : "Check all claims"}
        </Button>
        <Button
          variant="outline"
          disabled={run.isPending || !stats.unchecked}
          onClick={() => run.mutate("unchecked")}
        >
          Check new and edited
        </Button>
        <Button variant="outline" onClick={download}>
          Download report
        </Button>
      </div>
      {error ? (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {error}
        </p>
      ) : null}

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-6">
        {cards.map(([name, value]) => (
          <div key={name} className="rounded-xl border border-border p-3">
            <p className="text-2xl font-bold">{value}</p>
            <p className="text-xs text-muted-foreground">{name}</p>
          </div>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {["All", ...Object.values(STATUSES), "Not checked"].map((f) => (
          <Button
            key={f}
            size="sm"
            variant={filter === f ? "default" : "ghost"}
            onClick={() => setFilter(f)}
          >
            {f}
          </Button>
        ))}
      </div>

      <div className="mt-2 max-h-96 overflow-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-border">
              <th className="p-2">Claim</th>
              <th className="p-2">Section</th>
              <th className="p-2">Status</th>
              <th className="p-2">Issues</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((r) => {
              const key = statementKey(r.statement);
              return (
                <tr
                  key={`${key}:${r.statement.index}`}
                  className={`border-b border-border align-top ${key === selected ? "bg-secondary" : ""}`}
                >
                  <td className="p-2">
                    <button
                      type="button"
                      className="text-left underline-offset-2 hover:underline"
                      onClick={() => {
                        setSelected(key);
                        setDraft(null);
                      }}
                    >
                      {r.statement.text}
                    </button>
                  </td>
                  <td className="p-2">{STATEMENT_SECTIONS[r.statement.section]}</td>
                  <td className="p-2">
                    {label(r)}
                    {approved.includes(key) ? " ✓" : ""}
                  </td>
                  <td className="p-2">{issues[rows.indexOf(r)]?.join(", ") || "None"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {current && selected ? (
        <div className="mt-4 rounded-xl border border-border p-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <h3 className="font-semibold">Claim</h3>
              {draft === null ? (
                <p className="mt-1 text-sm">{current.statement.text}</p>
              ) : (
                <Textarea
                  className="mt-1"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                />
              )}
              <p className="mt-2 text-sm text-muted-foreground">{current.result?.explanation}</p>
              <p className="mt-1 text-sm text-muted-foreground">{current.result?.suggestion}</p>
            </div>
            <div>
              <h3 className="font-semibold">
                Source evidence{current.page ? ` (page ${current.page})` : ""}
              </h3>
              {range ? (
                <p className="mt-1 text-sm whitespace-pre-wrap">
                  …{clip(Math.max(0, range.start - 150), range.start)}
                  <mark>{clip(range.start, range.end)}</mark>
                  {clip(range.end, range.end + 150)}…
                </p>
              ) : (
                <p className="mt-1 text-sm text-muted-foreground">
                  No matching quote in the source.
                </p>
              )}
            </div>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {draft === null ? (
              <>
                <Button size="sm" onClick={() => toggleApprove(selected)}>
                  {approved.includes(selected) ? "Undo approval" : "Approve"}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setDraft(current.statement.text)}
                >
                  Edit
                </Button>
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => {
                    onChange(removeStatement(brief, current.statement));
                    setSelected(null);
                  }}
                >
                  Remove
                </Button>
              </>
            ) : (
              <>
                <Button
                  size="sm"
                  disabled={!draft.trim()}
                  onClick={() => {
                    onChange(editStatement(brief, current.statement, draft.trim()));
                    setSelected(null);
                    setDraft(null);
                  }}
                >
                  Save
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setDraft(null)}>
                  Cancel
                </Button>
              </>
            )}
          </div>
        </div>
      ) : null}
    </section>
  );
}
