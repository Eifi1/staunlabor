import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { LimescaleRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/limescale";
import { ExhibitFrame } from "./exhibit-frame";
import { LimescaleComputed, LimescaleModel, LimescaleTrick } from "./limescale-sections";
import { SceneView } from "./limescale-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { GROUND_C, OUTSIDE_PERCENT, figures, type LimescaleFigures, type Way } from "./simulate/limescale";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends, %: about what was measured above and in a cave of the Jura. */
const SOIL_MOST = 5;
const CAVE_MOST = 3;
/** The kettle's lowest warmth, °C: above the warmest ground. */
const KETTLE = { lowest: 30, highest: 90 } as const;
/** The drop's way takes so many seconds; the preview rests so long at its end. */
const JOURNEY_S = 8;
const REST_S = 3;
/** Less than this, mg/L, is said to be nothing: the line would print 0. */
const NOTHING_MG = 0.5;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * Scale in the kettle, stone in the cave (`experiments.limescale`): a drop takes up
 * carbon dioxide in the soil and with it stone in the rock, and lets the stone go
 * again where the carbon dioxide leaves it, in a cave or in a kettle. From the
 * browser port (`simulate/limescale.ts`, held to the engine by `simulate.test.ts`).
 * No route: the start comes with the defaults.
 */
export function LimescalePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.limescale as LimescaleRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="limescale"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.limescale.at.rain")}</p>
          <p>{t("experiments.limescale.at.fork")}</p>
          <p>{t("experiments.limescale.at.try")}</p>
        </>
      }
      whatHappens={<LimescaleModel />}
      computed={<LimescaleComputed />}
      sweetSpot={<LimescaleTrick way={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <LimescalePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The drop on its way, again and again, for the overview. */
export function LimescalePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.limescale as LimescaleRequest | undefined;
  return start ? <LimescalePlay start={start} preview paused={paused} /> : <PreviewPending />;
}

type Say = (key: string, o?: Record<string, string>) => string;

/** What the reader is told: the stone out of the rock, and what of it each end can take. */
function statusOf(s: Say, way: Way, f: LimescaleFigures, locale: string): string {
  const n = (v: number, digits = 0) => formatNumber(v, digits, locale);
  const said = {
    rock: n(f.rock_mg_l),
    fh: n(f.hardness_fh),
    kind: s(`classes.${f.hardness_class}`),
    cave: n(f.cave_leaves_mg_l),
    kettle: n(f.kettle_leaves_mg_l),
  };
  if (f.cave_leaves_mg_l >= NOTHING_MG) return s("status.both", said);
  return s(way.soil_percent <= OUTSIDE_PERCENT ? "status.bare" : "status.no_cave", said);
}

/** The soil, the ground, the cave and the kettle, what is seen and the figures, beside the view. */
function LimescaleControls({ way, onWay, shown }: { way: Way; onWay: (next: Way) => void; shown: LimescaleFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.limescale.play.${key}`, o);
  return (
    <>
      <SliderField
        label={p("soil")}
        unit="%"
        value={way.soil_percent}
        min={OUTSIDE_PERCENT}
        max={SOIL_MOST}
        step={0.001}
        digits={2}
        log
        hint={p("soil_hint")}
        onChange={(v) => onWay({ ...way, soil_percent: clamp(v, OUTSIDE_PERCENT, SOIL_MOST) })}
      />
      <SliderField
        label={p("ground")}
        unit="°C"
        value={way.ground_c}
        min={GROUND_C[0]}
        max={GROUND_C[1]}
        step={1}
        digits={0}
        hint={p("ground_hint")}
        onChange={(v) => onWay({ ...way, ground_c: clamp(v, ...GROUND_C) })}
      />
      <SliderField
        label={p("cave")}
        unit="%"
        value={way.cave_percent}
        min={OUTSIDE_PERCENT}
        max={CAVE_MOST}
        step={0.001}
        digits={2}
        log
        hint={p("cave_hint")}
        onChange={(v) => onWay({ ...way, cave_percent: clamp(v, OUTSIDE_PERCENT, CAVE_MOST) })}
      />
      <SliderField
        label={p("kettle")}
        unit="°C"
        value={way.kettle_c}
        min={KETTLE.lowest}
        max={KETTLE.highest}
        step={1}
        digits={0}
        hint={p("kettle_hint")}
        onChange={(v) => onWay({ ...way, kettle_c: clamp(v, KETTLE.lowest, KETTLE.highest) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf((key, o) => p(key, o), way, shown, locale)}
      </p>
      <Figures
        tiles={[
          { key: "rock", label: p("rock_tile"), value: shown.rock_mg_l, digits: 0, unit: "mg/L" },
          { key: "hard", label: p("hard_tile"), value: shown.hardness_fh, digits: 0, unit: "°fH" },
          { key: "ph", label: p("ph_tile"), value: shown.rock_ph, digits: 2 },
          { key: "tip", label: p("tip_tile"), value: 100 * shown.growth_mm_year, digits: 0, unit: "mm" },
          { key: "litre", label: p("litre_tile"), value: shown.kettle_leaves_mg_l, digits: 0, unit: "mg" },
          { key: "year", label: p("year_tile"), value: shown.kettle_g_year, digits: 0, unit: "g" },
        ]}
      />
    </>
  );
}

function LimescalePlay({ start, preview = false, paused = false }: { start: Way } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [way, setWay] = useState<Way>(start);
  /** Seconds since the drop fell; at the end of its way it has arrived, as the page starts. */
  const [seconds, setSeconds] = useState(preview ? 0 : JOURNEY_S);
  const shown = useMemo(() => figures(way), [way]);

  useFrameLoop(running, (dt) => {
    const next = seconds + dt;
    if (preview) {
      setSeconds(next > JOURNEY_S + REST_S ? 0 : next);
      return;
    }
    setSeconds(Math.min(next, JOURNEY_S));
    if (next >= JOURNEY_S) setRunning(false);
  });

  // A check case's "Set it up": its way, the drop arrived.
  useCheckSetting("limescale", (setting) => {
    if (preview) return false;
    setWay({
      soil_percent: settingNumber(setting, "soil_percent", way.soil_percent),
      ground_c: settingNumber(setting, "ground_c", way.ground_c),
      cave_percent: settingNumber(setting, "cave_percent", way.cave_percent),
      kettle_c: settingNumber(setting, "kettle_c", way.kettle_c),
    });
    setRunning(false);
    setSeconds(JOURNEY_S);
    return true;
  });

  const scene = <SceneView way={way} shown={shown} progress={Math.min(1, seconds / JOURNEY_S)} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.limescale.play.${key}`);
  const bare = way.soil_percent <= OUTSIDE_PERCENT;
  /** Arrived, a new drop. */
  const run = (on: boolean) => {
    if (on && seconds >= JOURNEY_S) setSeconds(0);
    setRunning(on);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} started={seconds > 0 && seconds < JOURNEY_S} />
          <RestartButton onClick={() => setSeconds(0)} onRunningChange={setRunning} />
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setWay({ ...way, soil_percent: bare ? start.soil_percent : OUTSIDE_PERCENT })}
          >
            {p(bare ? "with_soil" : "no_soil")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <LimescaleControls way={way} onWay={setWay} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
