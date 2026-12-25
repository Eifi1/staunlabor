import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { PeltonRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/pelton";
import { ExhibitFrame } from "./exhibit-frame";
import { PeltonComputed, PeltonModel, PeltonTrick } from "./pelton-sections";
import { BucketView, SceneView, ShareChart } from "./pelton-views";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  BEST_PCT,
  HEADS_M,
  JETS_MM,
  KEPT_PCT,
  PRACTICE_PCT,
  SPEEDS_PCT,
  TURNS_DEG,
  figures,
  type Wheel,
  type WheelFigures,
} from "./simulate/pelton";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The buckets the buttons set, by how far they turn the water, degrees: a flat board, a usual one, right round. */
const SHAPES = [
  ["board", 90],
  ["usual", 165],
  ["round", 180],
] as const;
/** The preview's round, seconds, and the buckets' speeds it goes through and back, % of the jet's. */
const PREVIEW = { round: 12, slow: 10, fast: 90 } as const;

type Translate = (key: string, values?: Record<string, string>) => string;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The wheel a check case asks for, over the reader's. */
function wheelFrom(now: Wheel, setting: CheckSetting): Wheel {
  const n = (key: keyof Wheel, ends: readonly [number, number]) => clamp(settingNumber(setting, key, now[key]), ends);
  return {
    speed_pct: n("speed_pct", SPEEDS_PCT),
    turn_deg: n("turn_deg", TURNS_DEG),
    kept_pct: n("kept_pct", KEPT_PCT),
    head_m: n("head_m", HEADS_M),
    jet_mm: n("jet_mm", JETS_MM),
  };
}

/**
 * Half as fast as the jet (`experiments.pelton`): a wheel with buckets that takes nearly all the energy out of a jet of
 * water, from the browser port (`simulate/pelton.ts`, held to the engine by `simulate.test.ts`). No route: the start comes
 * with the defaults.
 */
export function PeltonPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.pelton as PeltonRequest | undefined) ?? null;
  const [chosen, setWheel] = useState<Wheel | null>(null);
  const wheel = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="pelton"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.pelton.at.wheel")}</p>
          <p>{t("experiments.pelton.at.page")}</p>
        </>
      }
      whatHappens={<PeltonModel />}
      computed={<PeltonComputed />}
      sweetSpot={<PeltonTrick start={start} />}
    >
      {defaults.isPending || !wheel ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <PeltonPlay wheel={wheel} onWheel={setWheel} />
      )}
    </ExhibitFrame>
  );
}

/** The wheel from slow to fast and back, the drops flying back, falling straight down and flying on, for the overview. */
export function PeltonPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.pelton as PeltonRequest | undefined;
  const { running } = useRunning({ preview: true, paused });
  const [{ clock, way }, setRun] = useState({ clock: 0, way: 0 });
  const middle = (PREVIEW.slow + PREVIEW.fast) / 2;
  const speedAt = (s: number) => middle - (middle - PREVIEW.slow) * Math.cos((2 * Math.PI * s) / PREVIEW.round);
  useFrameLoop(running, (dt) =>
    setRun((run) => ({ clock: run.clock + dt, way: run.way + (dt * speedAt(run.clock)) / 100 })),
  );
  if (!start) return <PreviewPending />;
  const wheel = { ...start, speed_pct: speedAt(clock) };
  return <SceneView wheel={wheel} shown={figures(wheel)} clock={clock} way={way} />;
}

/** What the reader is told: how much the wheel gets out of the jet and what the water still has; or why it gets nothing. */
function statusOf(t: Translate, wheel: Wheel, shown: WheelFigures, locale: string): string {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const s = (key: string, values?: Record<string, string>) => t(`experiments.pelton.play.status.${key}`, values);
  if (wheel.speed_pct === SPEEDS_PCT[0]) return s("stands", { kn: n(shown.force_n / 1000, 1) });
  if (wheel.speed_pct === SPEEDS_PCT[1]) return s("keeps_up");
  const kind = wheel.speed_pct === BEST_PCT ? "best" : wheel.speed_pct < BEST_PCT ? "slow" : "fast";
  const water = s("water", { v: n(shown.leaves_m_s, 0), left: n(100 * shown.left, 1) });
  return `${s(kind, { caught: n(100 * shown.caught, 1) })} ${water}`;
}

/** The buckets' speed and shape, the water's friction, the head and the jet. */
function PeltonSliders({ wheel, onWheel }: { wheel: Wheel; onWheel: (next: Wheel) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.pelton.play.${key}`);
  /** What the sliders share: their words, their ends and a typed number held to them. */
  const slider = (key: string, field: keyof Wheel, ends: readonly [number, number]) => ({
    label: p(key),
    hint: p(`${key}_hint`),
    value: wheel[field],
    min: ends[0],
    max: ends[1],
    onChange: (v: number) => onWheel({ ...wheel, [field]: clamp(v, ends) }),
  });
  return (
    <>
      <SliderField
        {...slider("speed", "speed_pct", SPEEDS_PCT)}
        unit="%"
        step={1}
        digits={0}
        marks={[PRACTICE_PCT, BEST_PCT]}
      />
      <SliderField {...slider("turn", "turn_deg", TURNS_DEG)} unit="°" step={1} digits={0} marks={[165]} />
      <SliderField {...slider("kept", "kept_pct", KEPT_PCT)} unit="%" step={1} digits={0} />
      <SliderField {...slider("head", "head_m", HEADS_M)} unit="m" step={1} digits={0} marks={[1869]} />
      <SliderField {...slider("jet", "jet_mm", JETS_MM)} unit="mm" step={0.1} digits={1} marks={[184.7]} />
    </>
  );
}

/** What the wheel gets and what becomes of the rest. */
function PeltonTiles({ shown }: { shown: WheelFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.pelton.play.${key}`);
  const small = shown.jet_w < 1e6;
  return (
    <Figures
      tiles={[
        { key: "caught", label: p("caught"), value: 100 * shown.caught, digits: 1, unit: "%" },
        { key: "left", label: p("left"), value: 100 * shown.left, digits: 1, unit: "%" },
        { key: "rubbed", label: p("rubbed"), value: 100 * shown.rubbed, digits: 1, unit: "%" },
        { key: "best", label: p("best_tile"), value: 100 * shown.best, digits: 1, unit: "%" },
        {
          key: "power",
          label: p("power"),
          value: shown.power_w / (small ? 1e3 : 1e6),
          digits: 1,
          unit: small ? "kW" : "MW",
        },
        { key: "force", label: p("force"), value: shown.force_n / 1000, digits: 1, unit: "kN" },
        { key: "flow", label: p("flow"), value: 1000 * shown.flow_m3_s, digits: 0, unit: "L/s" },
        {
          key: "free",
          label: p("free"),
          value: shown.free_ratio,
          digits: 1,
          unit: "×",
          note: shown.free_ratio === null ? p("free_none") : undefined,
        },
        { key: "circle", label: p("circle"), value: shown.circle_m, digits: 1, unit: "m" },
      ]}
    />
  );
}

function PeltonPlay({ wheel, onWheel }: { wheel: Wheel; onWheel: (next: Wheel) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.pelton.${key}`);
  const { running, setRunning } = useRunning({});
  const [{ clock, way }, setRun] = useState({ clock: 0, way: 0 });
  const shown = figures(wheel);
  useFrameLoop(running, (dt) =>
    setRun((run) => ({ clock: run.clock + dt, way: run.way + (dt * wheel.speed_pct) / 100 })),
  );
  // A check case's "Set it up": its buckets, their speed, its head and jet.
  useCheckSetting("pelton", (setting) => {
    onWheel(wheelFrom(wheel, setting));
    return true;
  });
  return (
    <WidgetCard
      title={p("play.title")}
      hint={p("play.hint")}
      actions={
        <>
          <RunPauseButton running={running} onToggle={() => setRunning((r) => !r)} />
          <Button variant="secondary" size="sm" onClick={() => onWheel({ ...wheel, speed_pct: BEST_PCT })}>
            {p("play.half")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`}>
          {SHAPES.map(([key, turn_deg]) => (
            <Button
              key={key}
              variant="secondary"
              size="sm"
              disabled={wheel.turn_deg === turn_deg}
              onClick={() => onWheel({ ...wheel, turn_deg })}
            >
              {p(`play.shape_${key}`)}
            </Button>
          ))}
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <SceneView wheel={wheel} shown={shown} clock={clock} way={way} />
            <figcaption className="text-center text-caption text-muted">{p("play.caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-md space-y-1">
            <BucketView wheel={wheel} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("cut.caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <ShareChart wheel={wheel} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <PeltonSliders wheel={wheel} onWheel={onWheel} />
          <p className="text-sm font-medium text-primary" role="status">
            {statusOf(t, wheel, shown, locale)}
          </p>
          <PeltonTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
