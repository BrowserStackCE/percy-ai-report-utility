import { useState } from "react";
import { Download } from "./Icons";
import { buttonClass } from "./Button";
import { cn } from "./cn";
import { printReport } from "../../lib/pdfExport";

interface DownloadPdfButtonProps {
  /** File name suggested in the save dialog (without extension). */
  fileName: string;
  /** Called before printing so the page can reveal everything the PDF must contain. Resolve when it is ready. */
  prepare?: () => Promise<void> | void;
  /** Called after the print dialog closes, to restore the on-screen state. */
  done?: () => void;
  disabled?: boolean;
  className?: string;
  label?: string;
}

/** "Download PDF" button. Hidden from the PDF itself. */
export function DownloadPdfButton({ fileName, prepare, done, disabled, className, label = "Download PDF" }: DownloadPdfButtonProps) {
  const [busy, setBusy] = useState(false);

  const run = async () => {
    setBusy(true);
    try {
      await prepare?.();
      await printReport(fileName);
    } finally {
      done?.();
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      onClick={run}
      disabled={disabled || busy}
      aria-busy={busy}
      className={cn(buttonClass("secondary"), "no-print", className)}
    >
      <Download size={16} />
      {busy ? "Preparing…" : label}
    </button>
  );
}
