import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { RustRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/rust";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { RustComputed, RustModel, RustTrick } from "./rust-sections";
import { DropView, LossChart } from "./rust-views";
import {
  airYears,
  COATS,
  figures,
  LEAST_SCRATCH_MM,
  losses,
  MOST_DAYS,
  MOST_SCRATCH_MM,
  solve,
  WATERS,
  widestMm,
  type Coat,
  type RustFigures,
  type Sheet,
  type Water,
} from "./simulate/rust";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The clock: eight days a second. */
const DAYS_PER_S = 8;
/** The dots' rounds a second: the drawing's, not the current's. */
const ROUNDS_PER_S = 0.35;

/** Two decimals, five where two would say nought: beside zinc the iron loses millionths. */
const small = (v: number) => (v < 0.01 ? 5 : 2);
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const pick = <T extends string>(all: readonly T[], value: number | string | undefined, fallback: T): T =>
  all.find((one) => one === value) ?? fallback;

/** The sheet a check case asks for, over the reader's. */
function setupFrom(current: Sheet, setting: CheckSetting): Sheet {
  return {
    coat: pick(COATS, setting.coat, current.coat),
    water: pick(WATERS, setting.water, current.water),
    scratch_mm: settingNumber(setting, "scratch_mm", current.scratch_mm),
    days: settingNumber(setting, "days", 0),
  };
}

/**
 * The zinc that gives itself up (`experiments.rust`): a scratched steel sheet under a drop,
 * bare or coated with zinc or tin, from the browser port (`simulate/rust.ts`, held to the
 * engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function RustPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.rust as RustRequest | undefined) ?? null;
  const [chosen, setSheet] = useState<Sheet | null>(null);
  const sheet = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="rust"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.rust.at.bucket")}</p>
          <p>{t("experiments.rust.at.tin")}</p>
        </>
      }
      whatHappens={<RustModel />}
      computed={<RustComputed />}
      sweetSpot={<RustTrick />}
    >
      {defaults.isPending || !sheet ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <RustPlay sheet={sheet} onSheet={setSheet} />
      )}
    </ExhibitFrame>
  );
}

/** The scratched zinc under its drop, for the overview. */
export function RustPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.rust as RustRequest | undefined;
  return start ? <RustPlay sheet={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: who loses what, and, at the clock's end, what is through. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  sheet: Sheet,
  shown: RustFigures,
  locale: string,
) {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const s = (key: string, o?: Record<string, string>) => t(`experiments.rust.play.status.${key}`, o);
  const rate = n(shown.iron_mm_year, 2);
  const now = {
    none: () => s("bare", { rate }),
    zinc: () =>
      shown.protected
        ? s("protected", { zinc: n(shown.zinc_mm_year, 2) })
        : s("too_wide", { share: n(100 * shown.middle_share, 0) }),
    tin: () => s("tin", { rate, times: n(shown.times, 1) }),
  }[sheet.coat]();
  if (shown.ends_days === null || sheet.days < shown.ends_days) return now;
  return `${now} ${s(sheet.coat === "zinc" ? "zinc_through" : "hole", { days: n(shown.ends_days, 0) })}`;
}

/** The coat and the water, above the views' column. */
function RustChoices({ sheet, onChange }: { sheet: Sheet; onChange: (next: Partial<Sheet>) => void }) {
  const { t } = useTranslation();
  return (
    <>
      <ToggleGroup
        label={t("experiments.rust.play.coat")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={sheet.coat}
        onChange={(coat: Coat) => onChange({ coat })}
        options={COATS.map((coat) => ({ value: coat, label: t(`experiments.rust.coats.${coat}`) }))}
      />
      <ToggleGroup
        label={t("experiments.rust.play.water")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={sheet.water}
        onChange={(water: Water) => onChange({ water })}
        options={WATERS.map((water) => ({ value: water, label: t(`experiments.rust.waters.${water}`) }))}
      />
    </>
  );
}

/** The scratch, what is seen and the figures, in the column beside the views. */
function RustControls({
  sheet,
  onChange,
  shown,
}: {
  sheet: Sheet;
  onChange: (next: Partial<Sheet>) => void;
  shown: RustFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const widest = useMemo(() => widestMm(sheet.water), [sheet.water]);
  const p = (key: string) => t(`experiments.rust.play.${key}`);
  const zinc = sheet.coat === "zinc";
  return (
    <>
      <SliderField
        label={p("scratch")}
        unit="mm"
        value={sheet.scratch_mm}
        min={LEAST_SCRATCH_MM}
        max={MOST_SCRATCH_MM}
        step={0.1}
        digits={1}
        disabled={sheet.coat === "none"}
        hint={p(sheet.coat === "none" ? "scratch_none" : "scratch_hint")}
        onChange={(v) => onChange({ scratch_mm: clamp(v, LEAST_SCRATCH_MM, MOST_SCRATCH_MM) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, sheet, shown, locale)}
      </p>
      <Figures
        tiles={[
          {
            key: "iron",
            label: p("iron_tile"),
            value: shown.iron_mm_year,
            digits: small(shown.iron_mm_year),
            unit: p("mm_year"),
          },
          { key: "times", label: p("times_tile"), value: shown.times, digits: small(shown.times), unit: "×" },
          ...(zinc
            ? [
                { key: "zinc", label: p("zinc_tile"), value: shown.zinc_mm_year, digits: 2, unit: p("mm_year") },
                {
                  key: "widest",
                  label: p(widest === null ? "widest_over_tile" : "widest_tile"),
                  value: widest ?? MOST_SCRATCH_MM,
                  digits: 1,
                  unit: "mm",
                },
                { key: "air", label: p("air_tile"), value: airYears(), digits: 0, unit: p("years") },
              ]
            : []),
          { key: "middle", label: p("middle_tile"), value: shown.middle_v, digits: 2, unit: "V" },
        ]}
      />
    </>
  );
}

/** The sheet's drop answered, once for each coat, water and scratch, and its figures by now. */
function useDrop(sheet: Sheet) {
  const { coat, water, scratch_mm } = sheet;
  const drop = useMemo(() => {
    const potential = solve(coat, water, scratch_mm);
    return { potential, lines: losses(coat, scratch_mm, potential) };
  }, [coat, water, scratch_mm]);
  return { lines: drop.lines, shown: figures(sheet, drop.potential) };
}

function RustPlay({
  sheet,
  onSheet,
  preview = false,
  paused = false,
}: { sheet: Sheet; onSheet?: (next: Sheet) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  // How far the dots have come, and in the preview the days: its sheet is no state of its own.
  const [phase, setPhase] = useState(0);
  const [previewDays, setPreviewDays] = useState(0);
  const here = preview ? { ...sheet, days: previewDays } : sheet;
  const { lines, shown } = useDrop(here);
  const end = shown.ends_days ?? MOST_DAYS;

  useFrameLoop(running, (dt) => {
    setPhase((at) => (at + dt * ROUNDS_PER_S) % 1);
    const days = here.days + dt * DAYS_PER_S;
    if (preview) {
      setPreviewDays(days % end);
      return;
    }
    onSheet?.({ ...sheet, days: Math.min(end, days) });
    if (days >= end) setRunning(false);
  });

  // A check case's "Set it up": its sheet and its days, standing still, so the case's figures stay.
  useCheckSetting("rust", (setting) => {
    if (preview || !onSheet) return false;
    onSheet(setupFrom(sheet, setting));
    setRunning(false);
    return true;
  });

  const scene = <DropView sheet={here} shown={shown} lines={lines} phase={phase} />;
  if (preview || !onSheet) return scene;

  const p = (key: string) => t(`experiments.rust.play.${key}`);
  /** Another sheet: it is whole again, the clock at naught. */
  const change = (next: Partial<Sheet>) => onSheet({ ...sheet, ...next, days: 0 });
  const run = (on: boolean) => {
    if (on && sheet.days >= end) change({});
    setRunning(on);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} started={sheet.days > 0} />
          <RestartButton onClick={() => change({})} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <RustChoices sheet={sheet} onChange={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-md space-y-1">
            <LossChart sheet={sheet} shown={shown} lines={lines} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.rust.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <RustControls sheet={sheet} onChange={change} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
