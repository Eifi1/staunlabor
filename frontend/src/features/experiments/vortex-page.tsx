import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { RotateCcw, Target } from "lucide-react";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/vortex";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld, type Held } from "./held";
import { useRunning } from "./play";
import { IconAction, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  LIQUIDS,
  SEPARATION_RE,
  figures,
  onsetSpeedMS,
  shed,
  type Liquid,
  type Rod,
  type VortexFigures,
} from "./simulate/vortex";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { VortexComputed, VortexModel, VortexTrick } from "./vortex-sections";
import { StrouhalChart, TankView } from "./vortex-views";

/** The sliders' ranges: the stream 2 mm/s to 20 cm/s, the rod 2 mm to 5 cm across (both logarithmic). */
const SPEED_M_S = { lowest: 0.002, highest: 0.2 } as const;
const DIAMETER_M = { lowest: 0.002, highest: 0.05 } as const;
/** A tenth of real time, real time, five and twenty times as fast: a thin rod sheds twenty times a second, a thick one in a slow stream once in minutes. */
const SPEEDS = [0.1, 1, 5, 20] as const;
type Speed = (typeof SPEEDS)[number];
/** Tried: this many vortices counted from the side above. */
const TRIED = 5;

/** The shedding's phase (periods since the page began), where the count began, and the time since. */
interface Run {
  phase: number;
  from: number;
  since_s: number;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The rod a check case asks for, its fields over the reader's. */
function rodFrom(current: Rod, setting: CheckSetting): Rod {
  const liquid = LIQUIDS.find((l) => l === setting.liquid) ?? current.liquid;
  return {
    liquid,
    diameter_m: settingNumber(setting, "diameter_m", current.diameter_m),
    speed_m_s: settingNumber(setting, "speed_m_s", current.speed_m_s),
  };
}

/**
 * The vortex street (`experiments.vortex`): a rod in a stream of water or oil,
 * the stream closed behind it, two eddies standing there, or vortices leaving
 * by turns, from the browser port (`simulate/vortex.ts`, held to the engine by
 * `simulate.test.ts`). No route: the rod comes with the defaults.
 */
export function VortexPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.vortex ?? null;
  const [chosen, setRod] = useState<Rod | null>(null);
  const held = useHeld();
  const rod = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="vortex"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.vortex.at.tank")}</p>
          <p>{t("experiments.vortex.at.rod")}</p>
          <p>{t("experiments.vortex.at.why")}</p>
        </>
      }
      whatHappens={<VortexModel />}
      computed={<VortexComputed />}
      sweetSpot={<VortexTrick />}
    >
      {defaults.isPending || !rod ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <VortexPlay rod={rod} onRod={setRod} held={held} />
      )}
    </ExhibitFrame>
  );
}

/** The street behind the page's rod, moving, for the overview. */
export function VortexPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.vortex;
  return start ? <VortexPlay rod={start} preview paused={paused} /> : <PreviewPending />;
}

/** The drawing's name: the Reynolds number and what stands or leaves behind the rod. */
function useLabel(rod: Rod, shown: VortexFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  return t(`experiments.vortex.view.label_${shown.regime}`, {
    re: formatNumber(shown.reynolds, shown.reynolds < 100 ? 1 : 0, locale),
    length: formatNumber((shown.eddy_length_d ?? 0) * rod.diameter_m * 100, 2, locale),
  });
}

function VortexPlay({
  rod,
  onRod,
  held,
  preview = false,
  paused = false,
}: { rod: Rod; onRod?: (next: Rod) => void; held?: Held } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [run, setRun] = useState<Run>({ phase: 0, from: 0, since_s: 0 });
  const [speedHere, setSpeed] = useState<Speed>(1);
  const speed = preview ? 1 : speedHere;
  const shown = figures(rod);
  const f = shown.street?.frequency_hz ?? 0;
  const [above, below] = shed(run.from, run.phase);

  useFrameLoop(running, (dt) => {
    setRun((r) => ({ ...r, phase: r.phase + f * dt * speed, since_s: r.since_s + dt * speed }));
    // Tried: the reader has watched five vortices leave the side above.
    if (held && !held.shown && above >= TRIED) held.show();
  });

  /** A new rod or stream: the count begins again, the street goes on from where it is. */
  const change = (next: Rod) => {
    onRod?.(next);
    setRun((r) => ({ phase: r.phase, from: r.phase, since_s: 0 }));
  };

  useCheckSetting("vortex", (setting) => {
    if (preview || !onRod) return false;
    change(rodFrom(rod, setting));
    setRunning(true);
    return true;
  });

  const label = useLabel(rod, shown);
  const tank = <TankView rod={rod} shown={shown} phase={run.phase} label={label} />;
  if (preview || !onRod || !held) return tank;

  const p = (key: string) => t(`experiments.vortex.play.${key}`);
  const onset = onsetSpeedMS(rod.diameter_m, rod.liquid);
  const reachable = onset >= SPEED_M_S.lowest && onset <= SPEED_M_S.highest;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button
            variant="secondary"
            size="sm"
            disabled={!reachable}
            onClick={() => change({ ...rod, speed_m_s: onset })}
          >
            <Target className="size-4" aria-hidden />
            {p("to_onset")}
          </Button>
          <IconAction icon={RotateCcw} label={p("count_again")} variant="secondary" onClick={() => change(rod)} />
          <RunPauseButton running={running} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("liquid")}
            labelPlacement="above"
            size="sm"
            value={rod.liquid}
            onChange={(v: Liquid) => change({ ...rod, liquid: v })}
            options={LIQUIDS.map((l) => ({ value: l, label: p(`liquids.${l}`) }))}
          />
          <SpeedToggle speeds={SPEEDS} value={speedHere} onChange={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {tank}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <RodSliders rod={rod} onRod={change} onset={onset} />
          <Status rod={rod} shown={shown} onset={onset} />
          <PlayFigures rod={rod} shown={shown} counted={[above, below]} sinceS={run.since_s} held={held} />
        </div>
      </div>
      <HeldAnswer held={held}>
        <Answer rod={rod} shown={shown} onset={onset} />
      </HeldAnswer>
    </WidgetCard>
  );
}

/** The stream's speed and the rod's diameter, both logarithmic; a mark where the rod begins to shed. */
function RodSliders({ rod, onRod, onset }: { rod: Rod; onRod: (next: Rod) => void; onset: number }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.vortex.play.${key}`);
  return (
    <>
      <SliderField
        label={p("speed")}
        unit="cm/s"
        value={rod.speed_m_s * 100}
        min={SPEED_M_S.lowest * 100}
        max={SPEED_M_S.highest * 100}
        step={0.01}
        digits={2}
        log
        marks={onset >= SPEED_M_S.lowest && onset <= SPEED_M_S.highest ? [onset * 100] : []}
        hint={p("speed_hint")}
        onChange={(v) => onRod({ ...rod, speed_m_s: clamp(v / 100, SPEED_M_S.lowest, SPEED_M_S.highest) })}
      />
      <SliderField
        label={p("diameter")}
        unit="cm"
        value={rod.diameter_m * 100}
        min={DIAMETER_M.lowest * 100}
        max={DIAMETER_M.highest * 100}
        step={0.01}
        digits={2}
        log
        marks={[2]}
        hint={p("diameter_hint")}
        onChange={(v) => onRod({ ...rod, diameter_m: clamp(v / 100, DIAMETER_M.lowest, DIAMETER_M.highest) })}
      />
    </>
  );
}

/** What stands or leaves behind the rod, in words: nothing that gives the rate away. */
function Status({ rod, shown, onset }: { rod: Rod; shown: VortexFigures; onset: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {t(`experiments.vortex.play.status.${shown.regime}`, {
        re: n(shown.reynolds, shown.reynolds < 100 ? 1 : 0),
        separation: n(SEPARATION_RE, 2),
        length: n(shown.eddy_length_d ?? 0, 2),
        onset: n(onset * 100, 2),
        liquid: t(`experiments.vortex.play.liquid_in.${rod.liquid}`),
      })}
    </p>
  );
}

/** The figures beside the play: the Reynolds number, the count and its time, the street's speed or
 *  the eddies' length; the rate and the street's measures held until tried. */
function PlayFigures({
  rod,
  shown,
  counted,
  sinceS,
  held,
}: {
  rod: Rod;
  shown: VortexFigures;
  counted: [number, number];
  sinceS: number;
  held: Held;
}) {
  const { t } = useTranslation();
  const n = (key: string) => t(`experiments.vortex.figures.${key}`);
  const s = shown.street;
  const hidden = !held.shown;
  const tiles: Tile[] = [
    { key: "re", label: n("re"), value: shown.reynolds, digits: shown.reynolds < 100 ? 1 : 0 },
    { key: "above", label: n("above"), value: counted[0], digits: 0 },
    { key: "below", label: n("below"), value: counted[1], digits: 0 },
    { key: "since", label: n("since"), value: sinceS, digits: 1, unit: "s" },
  ];
  if (!s) {
    tiles.push({
      key: "eddies",
      label: n("eddies"),
      value: (shown.eddy_length_d ?? 0) * rod.diameter_m * 100,
      digits: 2,
      unit: "cm",
    });
    return <Figures tiles={tiles} />;
  }
  tiles.push(
    { key: "street", label: n("street"), value: s.speed_m_s * 100, digits: 2, unit: "cm/s" },
    { key: "f", label: n("f"), value: s.frequency_hz, digits: 3, unit: "Hz", held: hidden },
    { key: "period", label: n("period"), value: s.period_s, digits: 2, unit: "s", held: hidden },
    { key: "st", label: n("st"), value: s.strouhal, digits: 3, held: hidden },
    { key: "lambda", label: n("lambda"), value: s.wavelength_m * 100, digits: 2, unit: "cm", held: hidden },
    { key: "h", label: n("h"), value: s.width_m * 100, digits: 2, unit: "cm", held: hidden },
    { key: "gamma", label: n("gamma"), value: s.circulation_m2_s * 1e4, digits: 1, unit: "cm²/s", held: hidden },
  );
  return <Figures tiles={tiles} />;
}

/** The answer: how often each side sheds and the chart with the reader's rod; or, while nothing is shed, how fast the stream must run. */
function Answer({ rod, shown, onset }: { rod: Rod; shown: VortexFigures; onset: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const s = shown.street;
  return (
    <div className="mt-4 space-y-3">
      <p className="text-sm text-secondary">
        {s
          ? t("experiments.vortex.answer.sheds", {
              f: n(s.frequency_hz, 3),
              period: n(s.period_s, 2),
              half: n(s.period_s / 2, 2),
              st: n(s.strouhal, 3),
            })
          : t("experiments.vortex.answer.none", {
              onset: n(onset * 100, 2),
              liquid: t(`experiments.vortex.play.liquid_in.${rod.liquid}`),
            })}
      </p>
      <figure className="space-y-1">
        <StrouhalChart mark={s ? { re: shown.reynolds, st: s.strouhal } : undefined} />
        <figcaption className="text-center text-caption text-muted">{t("experiments.vortex.chart.caption")}</figcaption>
      </figure>
    </div>
  );
}
