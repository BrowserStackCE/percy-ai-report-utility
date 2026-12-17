/**
 * PDF export. The report is paginated with Paged.js (a CSS Paged Media engine) into real A4 pages
 * before the browser prints it, so the PDF keeps selectable text and vector charts while page breaks
 * are decided by the engine, not by wherever the browser happens to cut the web page:
 *  - cards, tables rows, charts and images are never split across two pages,
 *  - headings stay with the content that follows,
 *  - table headers repeat on each page and every page has a running footer with page numbers.
 * The print stylesheet in index.css hides the app and shows only the paginated copy.
 */
import { Previewer } from "pagedjs";

/** File-system-safe name for the PDF; browsers use the document title as the default file name. */
export function reportFileName(
  parts: Array<string | number | null | undefined>,
): string {
  const cleaned = parts
    .filter(
      (p): p is string | number =>
        p !== null && p !== undefined && String(p).trim() !== "",
    )
    .map((p) => String(p).trim())
    .join(" ")
    .replace(/[^A-Za-z0-9._ -]+/g, "")
    .replace(/\s+/g, "-")
    .replace(/^-+|-+$/g, "");
  return cleaned || "percy-report";
}

/** Wait two frames so React has painted and web fonts/images have a chance to settle before printing. */
const nextPaint = () =>
  new Promise<void>((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
  );

/** Wait (up to `timeoutMs`) for every image in `root` to finish loading, so screenshots are not blank in the PDF. */
async function imagesLoaded(
  root: ParentNode,
  timeoutMs = 30_000,
): Promise<void> {
  const pending = Array.from(root.querySelectorAll("img")).filter(
    (img) => !img.complete,
  );
  if (pending.length === 0) return;
  const settle = Promise.all(
    pending.map(
      (img) =>
        new Promise<void>((resolve) => {
          img.addEventListener("load", () => resolve(), { once: true });
          img.addEventListener("error", () => resolve(), { once: true });
        }),
    ),
  );
  await Promise.race([
    settle,
    new Promise<void>((resolve) => setTimeout(resolve, timeoutMs)),
  ]);
}

/** Page rules handed to Paged.js: A4, margins, a running footer and the "never cut this" break rules. */
function pageCss(title: string): string {
  const safeTitle = title.replace(/["\\\n]/g, " ");
  return `
@page {
  size: A4;
  margin: 14mm 12mm 16mm 12mm;
  @bottom-left {
    content: "${safeTitle}";
    font: 8pt sans-serif;
    color: #626d80;
  }
  @bottom-right {
    content: "Page " counter(page) " of " counter(pages);
    font: 8pt sans-serif;
    color: #626d80;
  }
}
.pdf-flow { font-size: 10pt; width: 100%; max-width: none; }
/* Release every fixed height / scroll box / multi-column layout so content flows page to page. */
.pdf-flow, .pdf-flow * {
  box-shadow: none !important;
  animation: none !important;
  transition: none !important;
}
.pdf-flow [class*="overflow-"] { overflow: visible !important; }
.pdf-flow [class*="gradient"], .pdf-flow [class*="backdrop"] {
  background-image: none !important;
  backdrop-filter: none !important;
}
.pdf-flow [class*="sticky"], .pdf-flow [class*="fixed"], .pdf-flow [class*="absolute"] { position: static !important; }
.pdf-flow [class*="space-y-"] > * { margin-top: 0 !important; margin-bottom: 12px !important; }
.pdf-flow body, .pdf-flow { background: #ffffff !important; }
.pdf-flow [class*="lg:columns-"], .pdf-flow [class*="columns-"] { column-count: 1 !important; }
.pdf-flow [class*="h-screen"], .pdf-flow [class*="min-h-"] { height: auto !important; min-height: 0 !important; }
/* A4 content is ~186mm wide: 4-up stat rows become 2-up. */
.pdf-flow [class*="xl:grid-cols-4"], .pdf-flow [class*="lg:grid-cols-4"], .pdf-flow [class*="lg:grid-cols-3"] {
  grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
}
/* Only SMALL units are kept whole. Big wrappers (sections, tab panels, snapshot blocks) must be
   free to break between their children, otherwise they jump to the next page and leave blank gaps. */
.pdf-flow figure,
.pdf-flow li,
.pdf-flow tr,
.pdf-flow img,
.pdf-flow canvas,
.pdf-flow svg,
.pdf-flow .print-avoid-break {
  break-inside: avoid;
}
.pdf-flow section,
.pdf-flow article,
.pdf-flow [role="tabpanel"],
.pdf-flow main,
.pdf-flow div {
  break-inside: auto;
}
/* Snapshot header row, AI stat tiles and finding cards stay whole; the block around them may split. */
.pdf-flow [data-testid="print-snapshot"] > div:first-child,
.pdf-flow [data-testid="ai-panel"] > div:first-child,
.pdf-flow [data-testid="ai-panel"] [class*="rounded-xl"] {
  break-inside: avoid;
}
.pdf-flow article { overflow: visible !important; }
.pdf-flow svg { max-width: 100%; height: auto; }
.pdf-flow img { max-width: 100%; }
/* Never leave a heading or its intro stranded at the bottom of a page. */
.pdf-flow h1,
.pdf-flow h2,
.pdf-flow h3,
.pdf-flow h4 {
  break-after: avoid;
}
.pdf-flow h2 + p, .pdf-flow h2 + div { break-before: avoid; }
.pdf-flow p { orphans: 3; widows: 3; }
.pdf-flow thead { display: table-header-group; }
/* No forced page breaks: they are what created the big blank areas. */
.pdf-flow .print-page-break { break-before: auto !important; }
`;
}

/** Clone the report content, drop everything that must not be printed, and freeze it for pagination. */
function buildSource(source: HTMLElement): HTMLElement {
  const clone = source.cloneNode(true) as HTMLElement;
  clone.classList.add("pdf-flow");
  clone
    .querySelectorAll(
      ".no-print, [role='dialog'], script, style, template, noscript",
    )
    .forEach((el) => el.remove());
  // Tab panels are all shown in the report.
  clone
    .querySelectorAll("[hidden]")
    .forEach((el) => el.removeAttribute("hidden"));
  // Canvases lose their pixels when cloned: copy them across as images.
  const liveCanvases = source.querySelectorAll("canvas");
  clone.querySelectorAll("canvas").forEach((c, i) => {
    try {
      const img = document.createElement("img");
      img.src = liveCanvases[i]?.toDataURL() ?? "";
      img.style.width = c.style.width || `${c.width}px`;
      c.replaceWith(img);
    } catch {
      /* tainted canvas: leave as is */
    }
  });
  // Stop lazy images from deferring: pagination needs real sizes.
  clone.querySelectorAll("img").forEach((img) => {
    img.loading = "eager";
    img.removeAttribute("srcset");
  });
  return clone;
}

/** Collect the document's stylesheets as text so Paged.js can re-apply them inside the paginated copy. */
function collectStyles(): string[] {
  const css: string[] = [];
  for (const sheet of Array.from(document.styleSheets)) {
    try {
      css.push(
        Array.from(sheet.cssRules)
          .map((r) => r.cssText)
          .join("\n"),
      );
    } catch {
      /* cross-origin stylesheet: not readable, skip */
    }
  }
  return css;
}

const HOST_ID = "pdf-print-host";

/**
 * Paginate the report (`source`, defaults to the app's main content) into A4 pages, open the print
 * dialog with only those pages visible, then clean up. The document title is set to `fileName`
 * so it becomes the default PDF name.
 */
export async function printReport(
  fileName: string,
  source: HTMLElement | null = document.querySelector<HTMLElement>(
    "[data-print-root]",
  ) ?? document.querySelector<HTMLElement>("main"),
): Promise<void> {
  const previousTitle = document.title;
  document.title = fileName;
  let host: HTMLElement | null = null;
  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    document.title = previousTitle;
    document.documentElement.classList.remove("pdf-printing");
    host?.remove();
    window.removeEventListener("afterprint", cleanup);
  };
  window.addEventListener("afterprint", cleanup);
  try {
    await nextPaint();
    if (document.fonts?.ready) await document.fonts.ready;
    if (source) await imagesLoaded(source);

    if (!source) {
      window.print();
      return;
    }

    document.getElementById(HOST_ID)?.remove();
    host = document.createElement("div");
    host.id = HOST_ID;
    document.body.appendChild(host);

    const content = buildSource(source);
    const previewer = new Previewer();
    const styles: Array<Record<string, string>> = [
      { [`${window.location.href}#app`]: collectStyles().join("\n") },
      { [`${window.location.href}#page`]: pageCss(fileName) },
    ];
    const fragment = document.createDocumentFragment();
    fragment.appendChild(content);
    await previewer.preview(fragment, styles as unknown as string[], host);
    await imagesLoaded(host);
    await nextPaint();

    document.documentElement.classList.add("pdf-printing");
    window.print();
  } catch (err) {
    // If pagination fails, fall back to the browser's own print layout so the user still gets a PDF.
    console.error("PDF pagination failed, using the browser print layout", err);
    host?.remove();
    host = null;
    document.documentElement.classList.remove("pdf-printing");
    window.print();
  } finally {
    // Some browsers never fire afterprint; print() blocks until the dialog closes, so clean up now too.
    cleanup();
  }
}
