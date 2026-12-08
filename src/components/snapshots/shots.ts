import type { Snapshot, SnapshotComparison } from "../../api/snapshots/types";
import type { ViewerShot } from "../ui";
import { humanize } from "../../lib/format";

/** Browser / device / OS text for a comparison, built only from what Percy returned. */
export function deviceText(c: SnapshotComparison): string | null {
  const d = c.device;
  const browser = d?.name ?? d?.browserName ?? null;
  const version = d?.browserVersion ? ` ${d.browserVersion}` : "";
  const os = d?.osName
    ? `${d.osName}${d.osVersion ? ` ${d.osVersion}` : ""}`
    : null;
  const text = [
    browser ? `${humanize(browser)}${d?.name ? "" : version}` : null,
    os,
  ]
    .filter(Boolean)
    .join(" · ");
  return text || null;
}

/** Tab label: the browser (when known) and the comparison width, for example "Chrome · 1280px". */
function shotLabel(c: SnapshotComparison, index: number): string {
  const d = c.device;
  const browser = d?.name ?? d?.browserName ?? null;
  const width = c.width ?? c.imageWidth;
  const parts = [
    browser ? humanize(browser) : null,
    width ? `${width}px` : null,
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(" · ") : `Screenshot ${index + 1}`;
}

export function comparisonShot(
  c: SnapshotComparison,
  index = 0,
): ViewerShot | null {
  if (!c.imageUrl) return null;
  return {
    url: c.imageUrl,
    label: shotLabel(c, index),
    renderWidth: c.width,
    imageWidth: c.imageWidth,
    imageHeight: c.imageHeight,
    device: deviceText(c),
  };
}

/**
 * Every screenshot of a snapshot (one per browser and width), narrowest width first. `shown` is the index of
 * the comparison the thumbnail displays, or 0 when it is not among them.
 */
export function snapshotShots(
  s: Snapshot,
  shownComparisonId?: string | null,
): { shots: ViewerShot[]; shown: number } {
  const withImage = s.comparisons
    .filter((c) => c.imageUrl)
    .sort(
      (a, b) => (a.width ?? a.imageWidth ?? 0) - (b.width ?? b.imageWidth ?? 0),
    );
  const shots = withImage
    .map((c, i) => comparisonShot(c, i))
    .filter((x): x is ViewerShot => x !== null);
  const at = shownComparisonId
    ? withImage.findIndex((c) => c.id === shownComparisonId)
    : -1;
  return { shots, shown: at >= 0 ? at : 0 };
}
