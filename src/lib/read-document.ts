import { DOC_MAX, IDEA_MIN } from "./brief-schema";
import { EMPTY_PAGE, PAGE_BREAK } from "./evidence";

export type LoadedDocument = { name: string; text: string; pages: number };
export type ReadResult = { ok: true; document: LoadedDocument } | { ok: false; message: string };

const MAX_FILE_BYTES = 15 * 1024 * 1024;

async function readPdf(file: File): Promise<string[]> {
  const pdfjs = await import("pdfjs-dist");
  const worker = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
  const pages: string[] = [];
  for (let n = 1; n <= pdf.numPages; n++) {
    const content = await (await pdf.getPage(n)).getTextContent();
    let text = "";
    for (const item of content.items) {
      if ("str" in item) text += item.str + (item.hasEOL ? "\n" : "");
    }
    pages.push(text.replace(/[ \t]+\n/g, "\n").trim() || EMPTY_PAGE);
  }
  return pages;
}

/** Reads a PDF or plain text file in the browser, keeping the PDF's page breaks. Browser only. */
export async function readDocument(file: File): Promise<ReadResult> {
  const name = file.name.slice(0, 120);
  const isPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name);
  const isText = file.type.startsWith("text/") || /\.(txt|md)$/i.test(file.name);
  if (!isPdf && !isText) {
    return { ok: false, message: "That file type isn't supported yet. Upload a PDF or a plain text file (.txt, .md)." };
  }
  if (file.size > MAX_FILE_BYTES) {
    return { ok: false, message: "That file is larger than 15 MB. Upload a smaller document." };
  }
  let pages: string[];
  try {
    pages = isPdf ? await readPdf(file) : [(await file.text()).replaceAll(PAGE_BREAK, "\n").trim()];
  } catch (error) {
    console.error("Reading document failed", error);
    return { ok: false, message: "We couldn't open that file. Check that it isn't damaged or password protected." };
  }
  const readable = pages.filter((p) => p !== EMPTY_PAGE).join("");
  if (readable.trim().length < IDEA_MIN) {
    return {
      ok: false,
      message:
        "We couldn't find readable text in that document. Scanned or photographed pages can't be read yet, so paste the text instead.",
    };
  }
  const text = pages.join(`\n${PAGE_BREAK}\n`);
  if (text.length > DOC_MAX) {
    return {
      ok: false,
      message: `That document is too long: ${text.length.toLocaleString("en-US")} characters, and the limit is ${DOC_MAX.toLocaleString("en-US")} (roughly 25 pages). Upload only the pages about the project.`,
    };
  }
  return { ok: true, document: { name, text, pages: pages.length } };
}
