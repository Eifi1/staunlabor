import { useDeferredValue, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Switch } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/hermann";
import { ExhibitFrame } from "./exhibit-frame";
import { HermannComputed, HermannModel, HermannTrick } from "./hermann-sections";
import { FilteredView, GridView, ProfileChart } from "./hermann-views";
import { PreviewPending, type PreviewMode } from "./preview-mode";
import {
  ECCENTRICITY_MAX,
  LINE_MAX,
  LINE_MIN,
  SQUARE_MAX,
  SQUARE_MIN,
  figures,
  period,
  picture,
  profile,
  type Grid,
} from "./simulate/hermann";
import { SIDE, STAGE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Below this the crossing and the line read alike, in the words. */
const EVEN = 0.005;

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/** A grid within the engine's bounds: a line no wider than a square. */
function bounded(next: Grid): Grid {
  const square = clamp(next.square_deg, SQUARE_MIN, SQUARE_MAX);
  return {
    ...next,
    square_deg: square,
    line_deg: clamp(next.line_deg, LINE_MIN, Math.min(LINE_MAX, square)),
    eccentricity_deg: clamp(next.eccentricity_deg, 0, ECCENTRICITY_MAX),
  };
}

/** A check case's grid: its squares, lines and field, its discs and waves (on at 1). */
function fromSetting(setting: CheckSetting, grid: Grid): Grid {
  return bounded({
    square_deg: settingNumber(setting, "square", grid.square_deg),
    line_deg: settingNumber(setting, "line", grid.line_deg),
    eccentricity_deg: settingNumber(setting, "eccentricity", grid.eccentricity_deg),
    discs: settingNumber(setting, "discs", grid.discs ? 1 : 0) > 0.5,
    wavy: settingNumber(setting, "wavy", grid.wavy ? 1 : 0) > 0.5,
  });
}

/**
 * The sparkling grid (`experiments.hermann`, Hermann's grid and the
 * scintillating grid): grey spots at a white grid's crossings, but not at the
 * one looked at. The grid as it hangs and as a centre–surround filter passes
 * it on, from the browser port (`simulate/hermann.ts`, held to the engine by
 * `simulate.test.ts`). No route: the grid comes with the defaults.
 */
export function HermannPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const [built, setBuilt] = useState<Grid | null>(null);
  const grid = built ?? defaults.data?.hermann ?? null;
  return (
    <ExhibitFrame
      exhibit="hermann"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.hermann.at.grid")}</p>
          <p>{t("experiments.hermann.at.discs")}</p>
          <p>{t("experiments.hermann.at.wavy")}</p>
        </>
      }
      whatHappens={<HermannModel />}
      computed={<HermannComputed />}
      sweetSpot={grid ? <HermannTrick grid={grid} /> : null}
    >
      {defaults.isPending || !grid ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <HermannPlay grid={grid} onBuild={(next) => setBuilt(bounded(next))} />
      )}
    </ExhibitFrame>
  );
}

/** The grid on the overview's card: the illusion itself, still. */
export function HermannPreview() {
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.hermann;
  return data ? <HermannPlay grid={data} preview /> : <PreviewPending />;
}

/** What the model says of the crossing, in words. */
function statusKey(grid: Grid, darkening: number): string {
  if (darkening > EVEN) return "darker";
  if (darkening < -EVEN) return grid.discs ? "discs" : "brighter";
  return "even";
}

function HermannPlay({ grid, onBuild, preview = false }: { grid: Grid; onBuild?: (next: Grid) => void } & PreviewMode) {
  const { t } = useTranslation();
  // A check case's "Set it up": the grid it names.
  useCheckSetting("hermann", (setting) => {
    if (preview) return false;
    onBuild?.(fromSetting(setting, grid));
    return true;
  });
  if (preview) return <GridView grid={grid} />;
  return (
    <WidgetCard title={t("experiments.hermann.play.title")} hint={t("experiments.hermann.play.hint")}>
      <div className={`${SIDE.grid} ${STAGE.twoWithSide}`}>
        <div className={SIDE.views}>
          <HermannViews grid={grid} />
        </div>
        <div className={SIDE.column}>
          <HermannControls grid={grid} onBuild={(next) => onBuild?.(next)} />
          <HermannReadings grid={grid} />
        </div>
      </div>
      <HermannProfile grid={grid} />
    </WidgetCard>
  );
}

/** The grid as it hangs, and as the filter passes it on. */
function HermannViews({ grid }: { grid: Grid }) {
  const { t } = useTranslation();
  const late = useDeferredValue(grid);
  const values = useMemo(() => picture(late), [late]);
  return (
    <div className="view-group grid grid-cols-1 gap-4 sm:grid-cols-2 sm:items-start">
      <figure className="space-y-1">
        <GridView grid={grid} />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.hermann.play.caption_grid")}
        </figcaption>
      </figure>
      <figure className="space-y-1">
        <FilteredView grid={late} values={values} />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.hermann.play.caption_filtered")}
        </figcaption>
      </figure>
    </div>
  );
}

function HermannControls({ grid, onBuild }: { grid: Grid; onBuild: (next: Grid) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.hermann.play.${key}`);
  return (
    <>
      <Switch
        label={p("wavy")}
        description={p("wavy_hint")}
        checked={grid.wavy}
        onCheckedChange={(on: boolean) => onBuild({ ...grid, wavy: on })}
      />
      <Switch
        label={p("discs")}
        description={p("discs_hint")}
        checked={grid.discs}
        onCheckedChange={(on: boolean) => onBuild({ ...grid, discs: on })}
      />
      <SliderField
        label={p("square")}
        unit="°"
        value={grid.square_deg}
        min={SQUARE_MIN}
        max={SQUARE_MAX}
        step={0.1}
        digits={1}
        hint={p("square_hint")}
        onChange={(v) => onBuild({ ...grid, square_deg: v })}
      />
      <SliderField
        label={p("line")}
        unit="°"
        value={grid.line_deg}
        min={LINE_MIN}
        max={LINE_MAX}
        step={0.01}
        digits={2}
        hint={p("line_hint")}
        onChange={(v) => onBuild({ ...grid, line_deg: v })}
      />
      <SliderField
        label={p("eccentricity")}
        unit="°"
        value={grid.eccentricity_deg}
        min={0}
        max={ECCENTRICITY_MAX}
        step={0.5}
        digits={1}
        hint={p("eccentricity_hint")}
        onChange={(v) => onBuild({ ...grid, eccentricity_deg: v })}
      />
    </>
  );
}

/** What the filter gives on a line and at a crossing, and what the model leaves out here. */
function HermannReadings({ grid }: { grid: Grid }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const late = useDeferredValue(grid);
  const shown = useMemo(() => figures(late), [late]);
  const f = (key: string) => t(`experiments.hermann.figures.${key}`);
  const tiles: Tile[] = [
    { key: "centre", label: f("centre"), value: 60 * shown.centre_deg, digits: 1, unit: "′" },
    { key: "line", label: f("line"), value: shown.line, digits: 3 },
    { key: "crossing", label: f(late.discs ? "disc" : "crossing"), value: shown.crossing, digits: 3 },
    { key: "darkening", label: f("darkening"), value: shown.darkening, digits: 3 },
  ];
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {t(`experiments.hermann.status.${statusKey(late, shown.darkening)}`, {
          darkening: formatNumber(Math.abs(shown.darkening), 3, locale),
        })}
      </p>
      <Figures tiles={tiles} />
      {late.wavy && <p className="text-sm text-secondary">{t("experiments.hermann.play.wavy_note")}</p>}
      {late.discs && <p className="text-sm text-secondary">{t("experiments.hermann.play.discs_note")}</p>}
    </>
  );
}

/** The filtered picture along a line through crossings. */
function HermannProfile({ grid }: { grid: Grid }) {
  const { t } = useTranslation();
  const late = useDeferredValue(grid);
  const [xs, values] = useMemo(() => profile(late), [late]);
  return (
    <div className="mt-4 space-y-2">
      <p className="text-sm text-secondary">{t("experiments.hermann.chart.hint")}</p>
      <ProfileChart xs={xs} values={values} p={period(late)} />
    </div>
  );
}
