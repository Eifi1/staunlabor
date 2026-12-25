import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { FundyRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/fundy";
import { ExhibitFrame } from "./exhibit-frame";
import { FundyComputed, FundyModel, FundyTrick } from "./fundy-sections";
import { BayView, LengthChart } from "./fundy-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  DEEPEST_M,
  LATEST_H,
  LONGEST_KM,
  SHALLOWEST_M,
  SHORTEST_KM,
  SOONEST_H,
  figures,
  type Setup,
  type Tide,
  type TideFigures,
} from "./simulate/fundy";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The drawing's clock: hours of tide in a second. */
const HOURS_A_SECOND = 2;
/** The Bay of Fundy without the gulf before it: as long as water 100 m deep must be to slosh in Rao's 9.05 h. */
const ALONE_KM = 255;
/** A length this close to a quarter of the wave, as a share of it, is said to fit. */
const FITS = 0.01;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const same = (a: Setup, b: Setup) =>
  a.length_km === b.length_km && a.depth_m === b.depth_m && a.fade_h === b.fade_h && a.tide === b.tide;

/**
 * The bay that swings with the tide (`experiments.fundy`): a long bay cut along its length, its water swinging as the
 * tide at its mouth sets it going, from the browser port (`simulate/fundy.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function FundyPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.fundy as FundyRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="fundy"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.fundy.at.shore")}</p>
          <p>{t("experiments.fundy.at.page")}</p>
        </>
      }
      whatHappens={<FundyModel />}
      computed={<FundyComputed />}
      sweetSpot={<FundyTrick setup={start} />}
    >
      {defaults.isPending || !setup || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <FundyPlay setup={setup} start={start} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The page's bay swinging, for the overview. */
export function FundyPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.fundy as FundyRequest | undefined;
  return start ? <FundyPlay setup={start} start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: the tide at the head, the two beats, and how the length lies to a quarter of the wave. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  setup: Setup,
  shown: TideFigures,
  locale: string,
) {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const s = (key: string, values?: Record<string, string>) => t(`experiments.fundy.play.status.${key}`, values);
  const swing = s("swing", { head: n(shown.head_m, 1), own: n(shown.own_h, 1), tide: n(shown.tide_h, 1) });
  const off = setup.length_km - shown.quarter_km;
  if (Math.abs(shown.quarters - 1) < FITS) return `${swing} ${s("fits")}`;
  return `${swing} ${s(off < 0 ? "short" : "long", { km: n(Math.abs(off), 0) })}`;
}

/** Which tide comes in, and the bay without its gulf, above the views. */
function FundyChoices({ setup, start, onSetup }: { setup: Setup; start: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.fundy.play.${key}`);
  const alone = { ...start, length_km: ALONE_KM };
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("tide")}
        labelPlacement="above"
        size="sm"
        value={setup.tide}
        onChange={(v: Tide) => onSetup({ ...setup, tide: v })}
        options={[
          { value: "twice", label: p("twice") },
          { value: "once", label: p("once") },
        ]}
      />
      <Button variant="secondary" size="sm" disabled={same(setup, alone)} onClick={() => onSetup(alone)}>
        {p("to_alone")}
      </Button>
    </div>
  );
}

/** The bay's length, depth and friction, what is seen and the figures, in the column beside the views. */
function FundyControls({
  setup,
  onSetup,
  shown,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  shown: TideFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.fundy.play.${key}`);
  return (
    <>
      <SliderField
        label={p("length")}
        unit="km"
        value={setup.length_km}
        min={SHORTEST_KM}
        max={LONGEST_KM}
        step={5}
        digits={0}
        marks={[ALONE_KM, 375]}
        hint={p("length_hint")}
        onChange={(v) => onSetup({ ...setup, length_km: clamp(v, SHORTEST_KM, LONGEST_KM) })}
      />
      <SliderField
        label={p("depth")}
        unit="m"
        value={setup.depth_m}
        min={SHALLOWEST_M}
        max={DEEPEST_M}
        step={1}
        digits={0}
        marks={[100]}
        hint={p("depth_hint")}
        onChange={(v) => onSetup({ ...setup, depth_m: clamp(v, SHALLOWEST_M, DEEPEST_M) })}
      />
      <SliderField
        label={p("fade")}
        unit="h"
        value={setup.fade_h}
        min={SOONEST_H}
        max={LATEST_H}
        step={1}
        digits={0}
        marks={[21]}
        hint={p("fade_hint")}
        onChange={(v) => onSetup({ ...setup, fade_h: clamp(v, SOONEST_H, LATEST_H) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, setup, shown, locale)}
      </p>
      <Figures
        tiles={[
          { key: "head", label: p("head"), value: shown.head_m, digits: 1, unit: "m" },
          { key: "own", label: p("own"), value: shown.own_h, digits: 1, unit: "h" },
          { key: "tide", label: p("tide_tile"), value: shown.tide_h, digits: 1, unit: "h" },
          { key: "quarter", label: p("quarter"), value: shown.quarter_km, digits: 0, unit: "km" },
          { key: "lag", label: p("lag"), value: shown.lag_h, digits: 1, unit: "h" },
          { key: "speed", label: p("speed"), value: shown.speed_ms * 3.6, digits: 0, unit: "km/h" },
          { key: "quality", label: p("quality"), value: shown.quality, digits: 1 },
          { key: "lake", label: p("lake"), value: shown.lake_h, digits: 2, unit: "h" },
        ]}
      />
    </>
  );
}

function FundyPlay({
  setup,
  start,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; start: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [hours, setHours] = useState(0);
  const shown = figures(setup);
  // The clock starts anew with every high water at the mouth, or it would count days nobody asked for.
  useFrameLoop(running, (dt) => setHours((h) => (h + dt * HOURS_A_SECOND) % shown.tide_h));

  // A check case's "Set it up": its bay and its tide.
  useCheckSetting("fundy", (setting) => {
    if (preview || !onSetup) return false;
    const n = (key: "length_km" | "depth_m" | "fade_h") => settingNumber(setting, key, setup[key]);
    const tide = setting.tide === "once" ? "once" : setting.tide === "twice" ? "twice" : setup.tide;
    onSetup({ length_km: n("length_km"), depth_m: n("depth_m"), fade_h: n("fade_h"), tide });
    return true;
  });

  const scene = <BayView setup={setup} shown={shown} hours={hours} />;
  if (preview || !onSetup) return scene;

  const p = (key: string, o?: Record<string, string>) => t(`experiments.fundy.play.${key}`, o);
  const quarter = shown.quarter_km;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={hours > 0} />
          <RestartButton onClick={() => setHours(0)} onRunningChange={setRunning} />
          <Button variant="secondary" size="sm" disabled={same(setup, start)} onClick={() => onSetup(start)}>
            {p("to_fundy")}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={quarter > LONGEST_KM || setup.length_km === quarter}
            onClick={() => onSetup({ ...setup, length_km: quarter })}
          >
            {p("to_quarter")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <FundyChoices setup={setup} start={start} onSetup={onSetup} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">
              {p("caption", { hours: String(HOURS_A_SECOND) })}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <LengthChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.fundy.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <FundyControls setup={setup} onSetup={onSetup} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
