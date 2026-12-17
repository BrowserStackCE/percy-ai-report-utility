import { useMemo } from "react";
import type { Snapshot, SnapshotReviewState } from "../../api/snapshots/types";
import { count } from "../../lib/format";
import { selectSnapshots, type ReportOptions } from "../../lib/reportOptions";
import { Button, Checkbox, Drawer, Download } from "../ui";

const REVIEW_CHOICES: Array<{ value: SnapshotReviewState; label: string }> = [
  { value: "unreviewed", label: "Unreviewed" },
  { value: "approved", label: "Approved" },
  { value: "changes_requested", label: "Changes requested" },
  { value: "rejected", label: "Rejected" },
];

const LIMITS = [0, 10, 25, 50, 100];

const field =
  "h-9 w-full rounded-lg border border-line-strong bg-card px-3 text-sm text-ink-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20";

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="space-y-1 border-b border-line pb-4">
      <legend className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-ink-500">{title}</legend>
      {children}
    </fieldset>
  );
}

/**
 * "What goes in the report" panel: pick the sections, what each snapshot shows, and which snapshots to include
 * (for example only those whose diff is above a threshold). Shows a live count of the snapshots that will print.
 */
export function ReportExportDialog({
  open,
  onClose,
  options,
  onChange,
  snapshots,
  snapshotsReady,
  onDownload,
}: {
  open: boolean;
  onClose: () => void;
  options: ReportOptions;
  onChange: (next: ReportOptions) => void;
  /** Every snapshot loaded so far (the live count is based on these). */
  snapshots: Snapshot[];
  snapshotsReady: boolean;
  onDownload: () => void;
}) {
  const set = <K extends keyof ReportOptions>(key: K, value: ReportOptions[K]) => onChange({ ...options, [key]: value });
  const matching = useMemo(() => selectSnapshots(snapshots, options).length, [snapshots, options]);
  const anything = options.overview || options.snapshotSummary || options.buildDetails || options.snapshots;
  const toggleState = (state: SnapshotReviewState, on: boolean) =>
    set("reviewStates", on ? [...options.reviewStates, state] : options.reviewStates.filter((s) => s !== state));

  return (
    <Drawer open={open} onClose={onClose} title="Download PDF report" widthClassName="w-[26rem]">
      <div className="space-y-4">
        <Group title="Sections">
          <Checkbox label="Overview" hint="Key figures and failure details" checked={options.overview} onChange={(v) => set("overview", v)} />
          <Checkbox
            label="Snapshot summary"
            hint="Review status, change distribution, coverage and biggest changes"
            checked={options.snapshotSummary}
            onChange={(v) => set("snapshotSummary", v)}
          />
          <Checkbox label="Snapshots" hint="One block per snapshot" checked={options.snapshots} onChange={(v) => set("snapshots", v)} />
          <Checkbox label="Build details" hint="Timeline, source, Percy AI and run details" checked={options.buildDetails} onChange={(v) => set("buildDetails", v)} />
        </Group>

        <Group title="Each snapshot shows">
          <Checkbox label="Screenshot thumbnail" checked={options.screenshots} disabled={!options.snapshots} onChange={(v) => set("screenshots", v)} />
          <Checkbox label="Percy AI review" hint="Findings Percy AI kept and ignored" checked={options.aiReview} disabled={!options.snapshots} onChange={(v) => set("aiReview", v)} />
        </Group>

        <Group title="Which snapshots">
          <label className="block pb-2">
            <span className="mb-1 block text-sm text-ink-700">Diff at or above (%)</span>
            <input
              type="number"
              min={0}
              max={100}
              step={0.5}
              inputMode="decimal"
              value={options.minDiffPct}
              disabled={!options.snapshots}
              onChange={(e) => set("minDiffPct", Math.min(100, Math.max(0, Number(e.target.value) || 0)))}
              className={field}
              aria-label="Minimum diff percentage"
            />
          </label>
          <Checkbox label="Only snapshots with a diff" checked={options.onlyWithDiffs} disabled={!options.snapshots} onChange={(v) => set("onlyWithDiffs", v)} />
          <Checkbox label="Only snapshots Percy AI reviewed" checked={options.onlyWithAi} disabled={!options.snapshots} onChange={(v) => set("onlyWithAi", v)} />
          <p className="pt-2 text-xs text-ink-500">Review state (none ticked = all)</p>
          {REVIEW_CHOICES.map((r) => (
            <Checkbox
              key={r.value}
              label={r.label}
              checked={options.reviewStates.includes(r.value)}
              disabled={!options.snapshots}
              onChange={(v) => toggleState(r.value, v)}
            />
          ))}
          <label className="block pt-2">
            <span className="mb-1 block text-sm text-ink-700">Maximum snapshots (biggest diff first)</span>
            <select
              value={options.limit}
              disabled={!options.snapshots}
              onChange={(e) => set("limit", Number(e.target.value))}
              className={field}
              aria-label="Maximum number of snapshots"
            >
              {LIMITS.map((n) => (
                <option key={n} value={n}>
                  {n === 0 ? "All matching" : `Top ${n}`}
                </option>
              ))}
            </select>
          </label>
        </Group>

        <div className="space-y-3">
          {options.snapshots && (
            <p className="text-sm text-ink-700" role="status">
              {snapshotsReady
                ? `${count(matching)} of ${count(snapshots.length)} snapshots will be included.`
                : `${count(snapshots.length)} snapshots loaded so far; the final count is set when you download.`}
            </p>
          )}
          <div className="flex gap-2">
            <Button variant="primary" onClick={onDownload} disabled={!anything} leadingIcon={<Download size={16} />}>
              Download PDF
            </Button>
            <Button onClick={onClose}>Cancel</Button>
          </div>
          {!anything && <p className="text-xs text-danger-600">Select at least one section.</p>}
          <p className="text-xs text-ink-500">Choose “Save as PDF” in the print dialog and turn on “Background graphics”.</p>
        </div>
      </div>
    </Drawer>
  );
}
