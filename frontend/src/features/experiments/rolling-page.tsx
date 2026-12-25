import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { RollingRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/rolling";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { RollingComputed, RollingModel, RollingTrick } from "./rolling-sections";
import { NeededMap, SceneView, TRACK_S, TraceChart, type Moment } from "./rolling-views";
import {
  DAMPINGS,
  FIRST,
  HEADINGS_DEG,
  HEIGHTS_M,
  NUDGE_DEG,
  ROLLS_S,
  SPEEDS_KN,
  STEP_S,
  WAVES_S,
  advance,
  figures,
  type Roll,
  type RollFigures,
  type Voyage,
} from "./simulate/rolling";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Eight seconds a second: a roll of the ship in about three. */
const SPEED = 8;
/** How often the chart keeps the heel, in seconds of the ship's. */
const KEEP_S = 0.5;
/** The preview starts where the roll has grown, and begins again well after it has settled. */
const PREVIEW_S = 140;
const PREVIEW_END_S = 420;
/** A small roll that two waves change by less than this counts as neither growing nor fading. */
const EVEN = 0.005;

const DEG = 180 / Math.PI;
const clamp = (value: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, value));

/** The ship, its track for the chart, and the part of a step the last frame left over. */
interface Sailing {
  roll: Roll;
  track: Moment[];
  rest: number;
}

const moment = ({ t, phase, heel }: Roll): Moment => ({ t, phase, heel });
const setOff = (): Sailing => ({ roll: FIRST, track: [moment(FIRST)], rest: 0 });

/** The ship that many of its seconds later, the track kept every half second. */
function sail(voyage: Voyage, { roll, track, rest }: Sailing, seconds: number): Sailing {
  let steps = Math.floor((rest + seconds) / STEP_S);
  const left = rest + seconds - steps * STEP_S;
  const kept = [...track];
  let now = roll;
  const most = Math.round(KEEP_S / STEP_S);
  while (steps > 0 && !now.over) {
    const due = Math.max(1, most - Math.round((now.t - kept[kept.length - 1].t) / STEP_S));
    const taken = Math.min(steps, due);
    now = advance(voyage, now, taken);
    if (taken === due || now.over) kept.push(moment(now));
    steps -= taken;
  }
  return { roll: now, track: kept.filter((m) => m.t >= now.t - TRACK_S), rest: left };
}

/**
 * The wave from ahead that tips the ship (`experiments.rolling`): a container ship steaming into the
 * waves, its roll from the browser port (`simulate/rolling.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function RollingPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.rolling as RollingRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="rolling"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.rolling.at.ship")}</p>
          <p>{t("experiments.rolling.at.storm")}</p>
          <p>{t("experiments.rolling.at.page")}</p>
        </>
      }
      whatHappens={<RollingModel />}
      computed={<RollingComputed />}
      sweetSpot={<RollingTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <RollingPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The ship where two degrees have grown large, for the overview. */
export function RollingPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.rolling as RollingRequest | undefined;
  return start ? <RollingPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: what becomes of a small roll in these waves, and the largest so far. */
function useStatus(shown: RollFigures, roll: Roll): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.rolling.play.status.${key}`, o);
  if (roll.over) return s("over", { s: formatNumber(roll.t, 0, locale) });
  const { growth } = shown;
  let small = s("even");
  if (growth > 1 + EVEN) small = s("grows", { n: formatNumber(growth, 2, locale) });
  else if (growth < 1 - EVEN) small = s("fades", { percent: formatNumber(100 * growth, 0, locale) });
  return `${small} ${s("largest", { deg: formatNumber(roll.largest * DEG, 0, locale) })}`;
}

function RollingSliders({ voyage, onChange }: { voyage: Voyage; onChange: (next: Partial<Voyage>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.rolling.play.${key}`);
  return (
    <>
      <SliderField
        label={p("speed")}
        unit={p("knots")}
        value={voyage.speed_kn}
        min={SPEEDS_KN[0]}
        max={SPEEDS_KN[1]}
        step={0.1}
        digits={1}
        hint={p("speed_hint")}
        onChange={(v) => onChange({ speed_kn: clamp(v, SPEEDS_KN) })}
      />
      <SliderField
        label={p("heading")}
        unit="°"
        value={voyage.heading_deg}
        min={HEADINGS_DEG[0]}
        max={HEADINGS_DEG[1]}
        step={1}
        digits={0}
        hint={p("heading_hint")}
        onChange={(v) => onChange({ heading_deg: clamp(v, HEADINGS_DEG) })}
      />
      <SliderField
        label={p("height")}
        unit="m"
        value={voyage.wave_m}
        min={HEIGHTS_M[0]}
        max={HEIGHTS_M[1]}
        step={0.1}
        digits={1}
        onChange={(v) => onChange({ wave_m: clamp(v, HEIGHTS_M) })}
      />
      <SliderField
        label={p("period")}
        unit="s"
        value={voyage.wave_s}
        min={WAVES_S[0]}
        max={WAVES_S[1]}
        step={0.05}
        digits={2}
        hint={p("period_hint")}
        onChange={(v) => onChange({ wave_s: clamp(v, WAVES_S) })}
      />
      <SliderField
        label={p("own")}
        unit="s"
        value={voyage.roll_s}
        min={ROLLS_S[0]}
        max={ROLLS_S[1]}
        step={0.1}
        digits={1}
        hint={p("own_hint")}
        onChange={(v) => onChange({ roll_s: clamp(v, ROLLS_S) })}
      />
      <SliderField
        label={p("damping")}
        unit="%"
        value={100 * voyage.damping}
        min={100 * DAMPINGS[0]}
        max={100 * DAMPINGS[1]}
        step={0.5}
        digits={1}
        hint={p("damping_hint")}
        onChange={(v) => onChange({ damping: clamp(v / 100, DAMPINGS) })}
      />
    </>
  );
}

function RollingTiles({ shown, roll }: { shown: RollFigures; roll: Roll }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.rolling.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "encounter", label: p("encounter"), value: shown.encounter_s, digits: 1, unit: "s" },
        { key: "beats", label: p("beats"), value: shown.beats, digits: 2 },
        { key: "growth", label: p("growth"), value: shown.growth, digits: 2, unit: "×" },
        {
          key: "needed",
          label: p("needed"),
          value: shown.needed_m,
          digits: 1,
          unit: "m",
          note: shown.needed_m === null ? p("needed_none") : undefined,
        },
        { key: "swing", label: p("swing"), value: 100 * shown.swing, digits: 0, unit: "%" },
        { key: "largest", label: p("largest"), value: roll.largest * DEG, digits: 0, unit: "°" },
      ]}
    />
  );
}

function RollingPlay({ start, preview = false, paused = false }: { start: RollingRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [voyage, setVoyage] = useState<Voyage>(start);
  const begin = () => (preview ? sail(start, setOff(), PREVIEW_S) : setOff());
  const [sailing, setSailing] = useState<Sailing>(begin);
  const shown = useMemo(() => figures(voyage), [voyage]);
  const { roll, track } = sailing;
  const status = useStatus(shown, roll);

  useFrameLoop(running && !roll.over, (dt) => {
    if (preview && roll.t > PREVIEW_END_S) setSailing(begin());
    else setSailing(sail(voyage, sailing, dt * SPEED));
  });
  /** Run after the ship has turned over sets off again. */
  const run = (on: boolean) => {
    if (on && roll.over) setSailing(setOff());
    setRunning(on);
  };
  const nudge = () => {
    const heel = roll.heel + ((roll.heel < 0 ? -1 : 1) * NUDGE_DEG) / DEG;
    setSailing({ ...sailing, roll: { ...roll, heel, largest: Math.max(roll.largest, Math.abs(heel)) } });
    setRunning(true);
  };

  // A check case's "Set it up": its speed, its waves, its ship, setting off anew.
  useCheckSetting("rolling", (setting) => {
    if (preview) return false;
    setVoyage({
      speed_kn: settingNumber(setting, "speed_kn", voyage.speed_kn),
      heading_deg: settingNumber(setting, "heading_deg", voyage.heading_deg),
      wave_s: settingNumber(setting, "wave_s", voyage.wave_s),
      wave_m: settingNumber(setting, "wave_m", voyage.wave_m),
      roll_s: settingNumber(setting, "roll_s", voyage.roll_s),
      damping: settingNumber(setting, "damping", voyage.damping),
    });
    setSailing(setOff());
    return true;
  });

  const scene = <SceneView voyage={voyage} figures={shown} roll={roll} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.rolling.${key}`);
  return (
    <WidgetCard
      title={p("play.title")}
      hint={p("play.hint")}
      actions={
        <>
          <RunPauseButton running={running && !roll.over} onRunningChange={run} />
          <RestartButton onClick={() => setSailing(setOff())} onRunningChange={setRunning} />
          <Button variant="secondary" size="sm" onClick={nudge} disabled={roll.over}>
            {p("play.nudge")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("play.caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <TraceChart track={track} />
            <figcaption className="text-center text-caption text-muted">{p("trace.caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <NeededMap voyage={voyage} />
            <figcaption className="text-center text-caption text-muted">{p("map.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <RollingSliders voyage={voyage} onChange={(next) => setVoyage({ ...voyage, ...next })} />
          <RollingTiles shown={shown} roll={roll} />
        </div>
      </div>
    </WidgetCard>
  );
}
