import type {
  Snapshot,
  SnapshotComparison,
  SnapshotReviewState,
} from "../api/snapshots/types";

/** What the user picks in the "Download PDF" dialog of a build report. */
export interface ReportOptions {
  /** Build-level sections. */
  overview: boolean;
  snapshotSummary: boolean;
  buildDetails: boolean;
  /** Snapshot list. */
  snapshots: boolean;
  screenshots: boolean;
  aiReview: boolean;
  /** Only snapshots whose diff is at or above this share of the page, in percent. 0 = no minimum. */
  minDiffPct: number;
  /** Only snapshots where Percy AI ran. */
  onlyWithAi: boolean;
  /** Only snapshots that changed (diff above 0). */
  onlyWithDiffs: boolean;
  /** Review states to include. Empty = every state. */
  reviewStates: SnapshotReviewState[];
  /** Cap on the number of snapshots printed, biggest diff first. 0 = all. */
  limit: number;
}

export const DEFAULT_REPORT_OPTIONS: ReportOptions = {
  overview: true,
  snapshotSummary: true,
  buildDetails: true,
  snapshots: true,
  screenshots: true,
  aiReview: true,
  minDiffPct: 0,
  onlyWithAi: false,
  onlyWithDiffs: false,
  reviewStates: [],
  limit: 0,
};

/** The diff shown for a snapshot: its biggest comparison, AI-filtered when Percy AI ran. Null when Percy sent none. */
export function snapshotDiffRatio(s: Snapshot): number | null {
  let best: number | null = null;
  for (const c of s.comparisons) {
    const v = c.aiDiffRatio ?? c.diffRatio;
    if (v !== null && v !== undefined && (best === null || v > best)) best = v;
  }
  return best;
}

/** The comparison that represents a snapshot: the one with the biggest diff. */
export function primaryComparison(s: Snapshot): SnapshotComparison | null {
  let best: SnapshotComparison | null = null;
  let score = -1;
  for (const c of s.comparisons) {
    const v = c.aiDiffRatio ?? c.diffRatio ?? 0;
    if (v > score) {
      best = c;
      score = v;
    }
  }
  return best;
}

const hasAi = (s: Snapshot) => s.comparisons.some((c) => c.ai?.enabled);

/** Apply the snapshot filters, order by biggest diff first, then cap. Pure, so the dialog can show a live count. */
export function selectSnapshots(
  snapshots: Snapshot[],
  o: ReportOptions,
): Snapshot[] {
  const min = Math.max(0, o.minDiffPct) / 100;
  const states = new Set(o.reviewStates);
  const kept = snapshots.filter((s) => {
    const ratio = snapshotDiffRatio(s) ?? 0;
    if (o.onlyWithDiffs && ratio <= 0) return false;
    if (min > 0 && ratio < min) return false;
    if (o.onlyWithAi && !hasAi(s)) return false;
    if (states.size > 0 && !states.has(s.reviewState)) return false;
    return true;
  });
  const sorted = [...kept].sort(
    (a, b) => (snapshotDiffRatio(b) ?? 0) - (snapshotDiffRatio(a) ?? 0),
  );
  return o.limit > 0 ? sorted.slice(0, o.limit) : sorted;
}
