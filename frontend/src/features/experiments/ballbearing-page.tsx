import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { StepForward } from "lucide-react";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { BallbearingRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BallbearingComputed, BallbearingModel, BallbearingTrick } from "./ballbearing-sections";
import { BearingView, CoastChart } from "./ballbearing-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/ballbearing";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  BALL_MM,
  BALLS,
  figures,
  MASS_KG,
  mostBalls,
  TURNS_MIN,
  type Bearing,
  type BearingFigures,
  type Driven,
} from "./simulate/ballbearing";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** One turn on the drawing takes this long, s, whatever the speed: at the real one nothing could be followed. */
const TURN_S = 8;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The bearing with a change, its values inside the bounds and never more balls than fit. */
function changed(bearing: Bearing, next: Partial<Bearing>): Bearing {
  const wanted = { ...bearing, ...next };
  const ball_mm = clamp(wanted.ball_mm, BALL_MM);
  return {
    driven: wanted.driven,
    ball_mm,
    balls: clamp(Math.round(wanted.balls), [BALLS[0], mostBalls(ball_mm)]),
    mass_kg: clamp(wanted.mass_kg, MASS_KG),
    turns_min: clamp(wanted.turns_min, TURNS_MIN),
  };
}

/**
 * The ball bearing (`experiments.ballbearing`): the bearing turning slowly with its counters and its loaded balls, and how long
 * a heavy wheel would coast on it beside sliding steel, from the browser port (`simulate/ballbearing.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function BallbearingPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.ballbearing as BallbearingRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="ballbearing"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.ballbearing.at.bearing")}</p>
          <p>{t("experiments.ballbearing.at.you")}</p>
        </>
      }
      whatHappens={<BallbearingModel />}
      computed={<BallbearingComputed />}
      sweetSpot={<BallbearingTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <BallbearingPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The bearing turning, for the overview. */
export function BallbearingPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.ballbearing as BallbearingRequest | undefined;
  return start ? <BallbearingPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

interface Setting {
  bearing: Bearing;
  onChange: (next: Partial<Bearing>) => void;
}

function RingChoice({ bearing, onChange }: Setting) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.ballbearing.play.${key}`);
  return (
    <ToggleGroup
      label={p("driven")}
      labelPlacement="above"
      size="sm"
      overflow="wrap"
      value={bearing.driven}
      onChange={(v: Driven) => onChange({ driven: v })}
      options={[
        { value: "inner", label: p("inner") },
        { value: "outer", label: p("outer") },
      ]}
    />
  );
}

function BearingSliders({ bearing, onChange }: Setting) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.ballbearing.play.${key}`);
  return (
    <>
      <SliderField
        label={p("ball_size")}
        unit="mm"
        value={bearing.ball_mm}
        min={BALL_MM[0]}
        max={BALL_MM[1]}
        step={0.02}
        digits={2}
        hint={p("ball_size_hint")}
        onChange={(v) => onChange({ ball_mm: v })}
      />
      <SliderField
        label={p("balls")}
        unit=""
        value={bearing.balls}
        min={BALLS[0]}
        max={mostBalls(bearing.ball_mm)}
        step={1}
        digits={0}
        onChange={(v) => onChange({ balls: v })}
      />
      <SliderField
        label={p("mass")}
        unit="kg"
        value={bearing.mass_kg}
        min={MASS_KG[0]}
        max={MASS_KG[1]}
        step={5}
        digits={0}
        hint={p("mass_hint")}
        onChange={(v) => onChange({ mass_kg: v })}
      />
      <SliderField
        label={p("turns")}
        unit="1/min"
        value={bearing.turns_min}
        min={TURNS_MIN[0]}
        max={TURNS_MIN[1]}
        step={10}
        digits={0}
        hint={p("turns_hint")}
        onChange={(v) => onChange({ turns_min: v })}
      />
    </>
  );
}

function BearingTiles({ bearing, shown }: { bearing: Bearing; shown: BearingFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.ballbearing.play.${key}`, values);
  return (
    <Figures
      tiles={[
        { key: "cage", label: p("cage_tile"), value: shown.cage_min, digits: 0, unit: "1/min", note: p("cage_note") },
        { key: "ball", label: p("ball_tile"), value: shown.ball_min, digits: 0, unit: "1/min", note: p("ball_note") },
        {
          key: "passes",
          label: p("passes_tile"),
          value: shown.passes_hz,
          digits: 1,
          unit: "1/s",
          note: p("passes_note"),
        },
        {
          key: "heaviest",
          label: p("heaviest_tile"),
          value: shown.heaviest_n,
          digits: 0,
          unit: "N",
          note: p("heaviest_note", { weight: formatNumber(shown.weight_n, 0, locale) }),
        },
        {
          key: "carrying",
          label: p("carrying_tile"),
          value: shown.carrying,
          digits: 0,
          unit: "",
          note: p("carrying_note", { balls: formatNumber(bearing.balls, 0, locale) }),
        },
        {
          key: "moment",
          label: p("moment_tile"),
          value: shown.moment_nm * 1000,
          digits: 1,
          unit: "mN·m",
          note: p("moment_note"),
        },
      ]}
    />
  );
}

/** What the ring that turns does to the balls, in a sentence. */
function BearingStatus({ bearing, shown }: { bearing: Bearing; shown: BearingFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const values: Record<string, string> = { cage: formatNumber(shown.cage_ratio, 2, locale) };
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {t(`experiments.ballbearing.play.status.${bearing.driven}`, values)}
    </p>
  );
}

function BallbearingPlay({ start, preview = false, paused = false }: { start: Bearing } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [bearing, setBearing] = useState<Bearing>(start);
  /** Turns of the ring that turns since the counters stood at naught. */
  const [turned, setTurned] = useState(0);
  const shown = useMemo(() => figures(bearing), [bearing]);
  useFrameLoop(running, (dt) => setTurned((was) => was + dt / TURN_S));

  const change = (next: Partial<Bearing>) => {
    const wanted = changed(bearing, next);
    setBearing(wanted);
    // Another bearing counts from naught; another wheel or speed leaves the balls where they are.
    const same = wanted.driven === bearing.driven && wanted.ball_mm === bearing.ball_mm;
    if (!same || wanted.balls !== bearing.balls) setTurned(0);
  };

  // A check case's "Set it up": its whole bearing.
  useCheckSetting("ballbearing", (setting) => {
    if (preview) return false;
    const n = (key: "ball_mm" | "balls" | "mass_kg" | "turns_min") => settingNumber(setting, key, bearing[key]);
    change({
      driven: setting.driven === "outer" ? "outer" : "inner",
      ball_mm: n("ball_mm"),
      balls: n("balls"),
      mass_kg: n("mass_kg"),
      turns_min: n("turns_min"),
    });
    return true;
  });

  const scene = <BearingView bearing={bearing} shown={shown} turned={turned} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.ballbearing.play.${key}`);
  const oneTurn = () => {
    setRunning(false);
    // On to the next whole turn; one short of it by rounding counts as there.
    setTurned((was) => Math.floor(was + 1e-9) + 1);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={turned > 0} onRunningChange={setRunning} />
          <RestartButton onClick={() => setTurned(0)} />
          <IconAction icon={StepForward} label={p("one_turn")} onClick={oneTurn} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <RingChoice bearing={bearing} onChange={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <CoastChart shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.ballbearing.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <BearingSliders bearing={bearing} onChange={change} />
          <BearingStatus bearing={bearing} shown={shown} />
          <BearingTiles bearing={bearing} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
