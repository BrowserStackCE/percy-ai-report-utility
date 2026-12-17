import type { Snapshot } from "../../api/snapshots/types";
import { count, humanize } from "../../lib/format";
import { primaryComparison, type ReportOptions } from "../../lib/reportOptions";
import { StatusPill } from "../ui";
import { AiPanel, aiOf, formatRatio } from "./SnapshotsSection";
import { snapshotShots } from "./shots";

const reviewTone: Record<string, "mint" | "warn" | "danger" | "neutral"> = {
  approved: "mint",
  merged: "mint",
  unreviewed: "warn",
  changes_requested: "danger",
  rejected: "danger",
};

type PrintOptions = Pick<ReportOptions, "screenshots" | "aiReview">;

/**
 * One snapshot for the PDF, laid out like a row of the on-screen table: a small screenshot thumbnail on the
 * left, the details beside it, and (when Percy AI ran) the AI review underneath. The thumbnail is a fixed
 * small size, so a tall full-page screenshot never takes over the page.
 */
function PrintSnapshot({ s, options }: { s: Snapshot; options: PrintOptions }) {
  const c = primaryComparison(s);
  const { shots, shown } = snapshotShots(s, c?.id);
  const shot = shots[shown];
  const showAi = options.aiReview && aiOf(s) !== null;
  return (
    <article className="rounded-xl border border-line bg-card" data-testid="print-snapshot">
      <div className="flex items-start gap-3 px-4 py-3">
        {options.screenshots && (
          <div className="h-16 w-24 shrink-0 overflow-hidden rounded-md border border-line bg-surface">
            {shot ? (
              <img src={shot.url} alt={`${s.name} (${shot.label})`} className="h-full w-full object-cover object-top" />
            ) : (
              <span className="flex h-full items-center justify-center text-[10px] text-ink-400">No image</span>
            )}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <h3 className="break-words text-sm font-semibold text-ink-900">{s.name}</h3>
          {s.testCaseName && <p className="mt-0.5 break-words text-xs text-ink-500">{s.testCaseName}</p>}
          {shot && <p className="mt-0.5 text-xs text-ink-500">{[shot.label, shot.device].filter(Boolean).join(" · ")}</p>}
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1 text-xs text-ink-700">
          <StatusPill tone={reviewTone[s.reviewState] ?? "neutral"}>{humanize(s.reviewState)}</StatusPill>
          <span>
            Diff <strong className="tabular-nums text-ink-900">{c ? formatRatio(c.aiDiffRatio ?? c.diffRatio) : "—"}</strong>
          </span>
          <span className="text-ink-500">
            {count(s.comparisons.length)} comparisons · {count(s.openComments)} comments
          </span>
        </div>
      </div>
      {showAi && <AiPanel s={s} />}
    </article>
  );
}

/**
 * The chosen snapshots of a build for the PDF. The on-screen list is paged and loads screenshots lazily, which a
 * PDF cannot use, so each snapshot is printed as a block with its thumbnail, details and Percy AI review.
 */
export function PrintSnapshotTable({
  snapshots,
  totalInBuild,
  truncated,
  options,
}: {
  snapshots: Snapshot[];
  /** Snapshots loaded before filtering, to say how many were left out. */
  totalInBuild: number;
  truncated: boolean;
  options: PrintOptions;
}) {
  const hidden = totalInBuild - snapshots.length;
  return (
    <section aria-labelledby="print-snapshots-h" className="space-y-4">
      <div>
        <h2 id="print-snapshots-h" className="text-lg font-semibold text-ink-900">
          Snapshots ({count(snapshots.length)})
        </h2>
        {hidden > 0 && (
          <p className="text-xs text-ink-500">
            Showing {count(snapshots.length)} of {count(totalInBuild)} snapshots, biggest diff first, based on the selected report options.
          </p>
        )}
      </div>
      {snapshots.length === 0 ? (
        <p className="text-sm text-ink-500">No snapshots match the selected options.</p>
      ) : (
        <div className="space-y-3">
          {snapshots.map((s) => (
            <PrintSnapshot key={s.id} s={s} options={options} />
          ))}
        </div>
      )}
      {truncated && (
        <p className="text-xs text-ink-500">Only the first {count(totalInBuild)} snapshots of this build were loaded. Open the build in Percy for the rest.</p>
      )}
    </section>
  );
}
