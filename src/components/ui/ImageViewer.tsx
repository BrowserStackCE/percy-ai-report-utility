import { useEffect, useState } from "react";
import { Close, Eye, Minus, Plus } from "./Icons";
import { cn } from "./cn";

const MIN_ZOOM = 0.5;
const MAX_ZOOM = 4;
const STEP = 0.25;

/** One screenshot Percy captured: the image plus what it was rendered in. */
export interface ViewerShot {
  url: string;
  /** Short name for the tab, for example "Chrome · 1280px". */
  label: string;
  /** Width the page was rendered at (Percy's comparison width), in CSS pixels. */
  renderWidth?: number | null;
  /** Size of the image file Percy returned, in pixels. */
  imageWidth?: number | null;
  imageHeight?: number | null;
  /** Browser / device / OS text, when Percy returned it. */
  device?: string | null;
}

function shotFacts(s: ViewerShot): string {
  const parts: string[] = [];
  if (s.renderWidth) parts.push(`Rendered at ${s.renderWidth}px wide`);
  if (s.imageWidth && s.imageHeight) parts.push(`image ${s.imageWidth} × ${s.imageHeight}px`);
  if (s.device) parts.push(s.device);
  return parts.join(" · ");
}

/**
 * Modal popup for screenshots. It is fixed to the viewport (the page behind cannot scroll, and the popup
 * keeps one size however big the image is), so only the image area scrolls. With several screenshots it
 * shows a tab per browser / width. Zoom in, out, reset; closes on Escape, the X or a backdrop click.
 */
export function ImageViewerModal({ shots, title, initial = 0, onClose }: { shots: ViewerShot[]; title: string; initial?: number; onClose: () => void }) {
  const [index, setIndex] = useState(Math.min(Math.max(initial, 0), Math.max(shots.length - 1, 0)));
  const [zoom, setZoom] = useState(1);
  const clamp = (z: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Math.round(z * 100) / 100));
  const shot = shots[index];

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
      else if (e.key === "+" || e.key === "=") setZoom((z) => clamp(z + STEP));
      else if (e.key === "-") setZoom((z) => clamp(z - STEP));
    }
    document.addEventListener("keydown", onKeyDown);
    // Lock the page behind the popup so it cannot scroll or shift while the popup is open.
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose]);

  if (!shot) return null;
  const facts = shotFacts(shot);
  const btn = "flex h-9 min-w-9 items-center justify-center rounded-lg border border-line-strong bg-card px-2 text-sm text-ink-700 hover:bg-surface disabled:opacity-40";

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center overflow-hidden bg-shell/60 p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Screenshot: ${title}`}
        onClick={(e) => e.stopPropagation()}
        className="flex h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl bg-card shadow-popover"
      >
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-line px-4 py-2.5">
          <div className="min-w-0">
            <h2 className="truncate text-sm font-semibold text-ink-900" title={title}>{title}</h2>
            {facts && <p className="truncate text-xs text-ink-500" title={facts}>{facts}</p>}
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <button type="button" aria-label="Zoom out" title="Zoom out" className={btn} disabled={zoom <= MIN_ZOOM} onClick={() => setZoom((z) => clamp(z - STEP))}>
              <Minus size={16} />
            </button>
            <button type="button" aria-label="Reset zoom" title="Reset zoom" className={cn(btn, "tabular-nums")} onClick={() => setZoom(1)}>
              {Math.round(zoom * 100)}%
            </button>
            <button type="button" aria-label="Zoom in" title="Zoom in" className={btn} disabled={zoom >= MAX_ZOOM} onClick={() => setZoom((z) => clamp(z + STEP))}>
              <Plus size={16} />
            </button>
            <button type="button" aria-label="Close" title="Close" className={btn} onClick={onClose} autoFocus>
              <Close size={16} />
            </button>
          </div>
        </header>

        {shots.length > 1 && (
          <div role="tablist" aria-label="Screenshots by browser and width" className="flex shrink-0 gap-1.5 overflow-x-auto border-b border-line px-4 py-2">
            {shots.map((s, i) => (
              <button
                key={`${s.url}-${i}`}
                type="button"
                role="tab"
                aria-selected={i === index}
                onClick={() => {
                  setIndex(i);
                  setZoom(1);
                }}
                className={cn(
                  "h-8 shrink-0 whitespace-nowrap rounded-lg border px-3 text-xs font-medium transition-colors",
                  i === index ? "border-brand-500 bg-brand-50 text-brand-700" : "border-line-strong bg-card text-ink-700 hover:bg-surface",
                )}
              >
                {s.label}
              </button>
            ))}
          </div>
        )}

        <div className="min-h-0 flex-1 overflow-auto bg-surface p-4">
          <img
            src={shot.url}
            alt={`${title} (${shot.label})`}
            style={{ width: `${zoom * 100}%`, maxWidth: "none" }}
            className="mx-auto block h-auto"
          />
        </div>
      </div>
    </div>
  );
}

/**
 * Small screenshot thumbnail with an eye icon. Clicking the thumbnail (or the eye) opens the popup with
 * every screenshot given in `shots`; `shown` is the one the thumbnail itself displays.
 */
export function ScreenshotThumb({
  shots,
  shown = 0,
  title,
  className,
}: {
  shots: ViewerShot[];
  shown?: number;
  title: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const current = shots[shown];
  return (
    <>
      <div className={cn("group relative shrink-0 overflow-hidden rounded-md border border-line bg-surface", className)}>
        {current && (
          <>
            <img src={current.url} alt="" loading="lazy" className="h-full w-full object-cover object-top" />
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-label={`View screenshot: ${title}`}
              title={shots.length > 1 ? `View screenshot (${shots.length} widths / browsers)` : "View screenshot"}
              className="absolute inset-0 flex items-center justify-center bg-shell/0 text-white opacity-0 transition hover:bg-shell/40 hover:opacity-100 focus-visible:bg-shell/40 focus-visible:opacity-100"
            >
              <Eye size={18} />
            </button>
            {shots.length > 1 && (
              <span className="pointer-events-none absolute bottom-0.5 right-0.5 rounded bg-shell/70 px-1 text-[10px] font-medium leading-4 text-white">
                {shots.length}
              </span>
            )}
          </>
        )}
      </div>
      {open && current && <ImageViewerModal shots={shots} initial={shown} title={title} onClose={() => setOpen(false)} />}
    </>
  );
}
