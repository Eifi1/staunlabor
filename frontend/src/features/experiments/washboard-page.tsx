import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { WashboardRequest } from "@/shared/types";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/washboard";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  drive,
  figures,
  LEAST_KG,
  look,
  MOST_KG,
  MOST_MS,
  type Blade,
  type Pass,
  type WashboardFigures,
} from "./simulate/washboard";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { begun, passed, type Drive } from "./washboard-drive";
import { WashboardComputed, WashboardModel, WashboardTrick } from "./washboard-sections";
import { GrowthChart, HistoryView, SceneView } from "./washboard-views";

/** The slowest speed the slider goes to, m/s. */
const SLOWEST_MS = 0.3;
/** How many passes are shown a second: a time-lapse. */
const PASSES_PER_S = 2;
/** The two buttons' speeds, as shares of the critical one. */
const BELOW = 0.67;
const ABOVE = 1.35;
/** Under this from trough to crest the road is called smooth, m. */
const SMOOTH_M = 1e-4;
/** The passes made before the overview's preview begins. */
const PREVIEW_PASSES = 18;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const bladeOf = ({ speed_ms, mass_kg }: WashboardRequest): Blade => ({ speed_ms, mass_kg });

/**
 * The washboard road (`experiments.washboard`): a blade pushed over a ring of
 * sand, pass after pass, from the browser port (`simulate/washboard.ts`, held to
 * the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function WashboardPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.washboard as WashboardRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="washboard"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.washboard.at.road")}</p>
          <p>{t("experiments.washboard.at.blade")}</p>
          <p>{t("experiments.washboard.at.here")}</p>
        </>
      }
      whatHappens={<WashboardModel />}
      computed={<WashboardComputed />}
      sweetSpot={<WashboardTrick mass={start?.mass_kg ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <WashboardPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The ripples rising until the blade takes off, again and again, for the overview. */
export function WashboardPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.washboard as WashboardRequest | undefined;
  return start ? <WashboardPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: a road fresh, growing, smoothed or smooth, or the blade in the air. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  passes: number,
  shown: WashboardFigures,
  road: { height_m: number; ripples: number },
  leaves: boolean,
  locale: string,
) {
  const s = (key: string, values: Record<string, string>) => t(`experiments.washboard.play.status.${key}`, values);
  const values = {
    n: formatNumber(passes, 0, locale),
    height: formatNumber(road.height_m * 1000, 1, locale),
    ripples: String(road.ripples),
    limit: formatNumber(shown.critical_ms, 2, locale),
    percent: formatNumber(Math.abs(shown.factor - 1) * 100, 1, locale),
  };
  if (leaves) return s(passes === 0 ? "leaves_first" : "leaves", values);
  if (passes === 0) return s(shown.grows ? "fresh_fast" : "fresh_slow", values);
  if (!shown.grows && road.height_m < SMOOTH_M) return s("smooth", values);
  return s(shown.grows ? "grows" : "shrinks", values);
}

/** The speed and the mass, what is seen and the figures, in the column beside the views. */
function WashboardControls({
  blade,
  onBlade,
  shown,
  status,
  road,
}: {
  blade: Blade;
  onBlade: (next: Blade) => void;
  shown: WashboardFigures;
  status: string;
  road: { height_m: number };
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.washboard.play.${key}`);
  return (
    <>
      <SliderField
        label={p("speed")}
        unit="m/s"
        value={blade.speed_ms}
        min={SLOWEST_MS}
        max={MOST_MS}
        step={0.01}
        digits={2}
        marks={[shown.critical_ms]}
        hint={p("speed_hint")}
        onChange={(v) => onBlade({ ...blade, speed_ms: clamp(v, SLOWEST_MS, MOST_MS) })}
      />
      <SliderField
        label={p("mass")}
        unit="g"
        value={blade.mass_kg * 1000}
        min={LEAST_KG * 1000}
        max={MOST_KG * 1000}
        step={10}
        digits={0}
        marks={[300]}
        hint={p("mass_hint")}
        onChange={(v) => onBlade({ ...blade, mass_kg: clamp(v / 1000, LEAST_KG, MOST_KG) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {status}
      </p>
      <Figures
        tiles={[
          { key: "limit", label: p("limit"), value: shown.critical_ms, digits: 2, unit: "m/s" },
          { key: "height", label: p("height"), value: road.height_m * 1000, digits: 1, unit: "mm" },
          { key: "wave", label: p("wave"), value: shown.wavelength_m * 100, digits: 0, unit: "cm" },
          { key: "change", label: p("change"), value: (shown.factor - 1) * 100, digits: 1, unit: "%" },
        ]}
      />
    </>
  );
}

/** The start of the play: a graded road, in the preview with some passes made. */
function firstDrive(start: WashboardRequest, preview: boolean): Drive {
  return preview ? passed(begun(start.seed), bladeOf(start), PREVIEW_PASSES) : begun(start.seed);
}

function WashboardPlay({ start, preview = false, paused = false }: { start: WashboardRequest } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [blade, setBlade] = useState(() => bladeOf(start));
  const [seed, setSeed] = useState(start.seed);
  const [run, setRun] = useState(() => firstDrive(start, preview));
  const next: Pass = useMemo(() => drive(run.road, blade), [run.road, blade]);
  const road = useMemo(() => look(run.road), [run.road]);
  const shown = useMemo(() => figures(blade), [blade]);
  const moving = running && (preview || !next.leaves);

  useFrameLoop(moving, (dt) => {
    if (next.leaves) return setRun(firstDrive(start, preview));
    const sweep = run.sweep + dt * PASSES_PER_S;
    setRun(sweep < 1 ? { ...run, sweep } : passed(run, blade, 1));
  });

  const grade = (nextSeed: number) => {
    setSeed(nextSeed);
    setRun(begun(nextSeed));
  };

  // A check case's "Set it up": its blade on a road fresh from the grader.
  useCheckSetting("washboard", (setting) => {
    if (preview) return false;
    setBlade({
      speed_ms: settingNumber(setting, "speed_ms", blade.speed_ms),
      mass_kg: settingNumber(setting, "mass_kg", blade.mass_kg),
    });
    grade(start.seed);
    return true;
  });

  const scene = <SceneView run={run} next={next} blade={blade} height={road.height_m} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.washboard.play.${key}`);
  const speedTo = (share: number) =>
    setBlade({ ...blade, speed_ms: Math.round(100 * share * shown.critical_ms) / 100 });
  const more = (count: number) => setRun(passed({ ...run, sweep: 0 }, blade, count));
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={moving} disabled={next.leaves} onRunningChange={setRunning} />
          <Button variant="secondary" size="sm" disabled={next.leaves} aria-label={p("one")} onClick={() => more(1)}>
            +{formatNumber(1, 0, locale)}
          </Button>
          <Button variant="secondary" size="sm" disabled={next.leaves} aria-label={p("ten")} onClick={() => more(10)}>
            +{formatNumber(10, 0, locale)}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => grade(seed + 1)}>
            {p("grade")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-3`}>
          <Button variant="secondary" size="sm" onClick={() => speedTo(BELOW)}>
            {p("below")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => speedTo(ABOVE)}>
            {p("above")}
          </Button>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2">
            <HistoryView past={run.past} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.washboard.history.caption")}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <GrowthChart blade={blade} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.washboard.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <WashboardControls
            blade={blade}
            onBlade={setBlade}
            shown={shown}
            road={road}
            status={statusOf(t, run.passes, shown, road, next.leaves, locale)}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
