import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { TippeRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/tippe";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, outcome, run, type TippeFigures, type TippeRun, type Top } from "./simulate/tippe";
import { SIDE } from "./stage";
import { TippeComputed, TippeModel, TippeTrick } from "./tippe-sections";
import { TiltChart, TopView } from "./tippe-views";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends: the spin in turns a second, α, μ, A/C, the start's tilt in degrees. */
const SPIN_HZ = { lowest: 1, highest: 25 } as const;
const OFFSET = { lowest: 0.05, highest: 0.45 } as const;
const FRICTION = { lowest: 0.05, highest: 0.6 } as const;
const RATIO = { lowest: 0.6, highest: 1.5 } as const;
const TILT_DEG = { lowest: 1, highest: 30 } as const;
/** How fast the twin's clock runs: a tenth, a quarter and real time, a quarter at first. */
const SPEEDS = [0.1, 0.25, 1] as const;
type Speed = (typeof SPEEDS)[number];
/** The preview runs the page's top in real time, again and again. */
const PREVIEW = { rate: 1, loop: 7 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const turnsOf = (radS: number) => radS / (2 * Math.PI);
const degOf = (rad: number) => (rad * 180) / Math.PI;

/** The top a check case asks for, over the reader's. */
function topFrom(current: Top, setting: CheckSetting): Top {
  const n = (key: keyof Top) => settingNumber(setting, key, current[key]);
  return {
    radius_m: n("radius_m"),
    mass_kg: n("mass_kg"),
    offset: n("offset"),
    axial: n("axial"),
    ratio: n("ratio"),
    friction: n("friction"),
    spin_rad_s: n("spin_rad_s"),
    tilt_rad: n("tilt_rad"),
  };
}

/** The sample shown at `clock` seconds into `r`. */
function sampleAt(r: TippeRun, clock: number): number {
  const every = r.times_s.length > 1 ? r.times_s[1] - r.times_s[0] : 1;
  return Math.min(r.times_s.length - 1, Math.round(clock / every));
}

/**
 * The tippe top (`experiments.tippe`): a ball whose weight sits off its middle,
 * spun on the table, tipping over onto its other pole, from the browser port
 * (`simulate/tippe.ts`, held to the engine by `simulate.test.ts`). No route:
 * the start comes with the defaults.
 */
export function TippePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.tippe as TippeRequest | undefined) ?? null;
  const [chosen, setTop] = useState<Top | null>(null);
  const top = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="tippe"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.tippe.at.top")}</p>
          <p>{t("experiments.tippe.at.climb")}</p>
          <p>{t("experiments.tippe.at.spin")}</p>
        </>
      }
      whatHappens={<TippeModel />}
      computed={<TippeComputed />}
      sweetSpot={<TippeTrick top={start} />}
    >
      {defaults.isPending || !top ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <TippePlay top={top} onTop={setTop} />
      )}
    </ExhibitFrame>
  );
}

/** The page's top turning over, again and again, for the overview. */
export function TippePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.tippe as TippeRequest | undefined;
  return start ? <TippePlay top={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: how far it has tipped, then how the run ended. */
function statusOf(t: (key: string, o?: Record<string, string>) => string, r: TippeRun, i: number, locale: string) {
  const s = (key: string, o?: Record<string, string>) => t(`experiments.tippe.play.status.${key}`, o);
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const last = r.times_s.length - 1;
  const at = { t: n(r.times_s[i], 2), tilt: n(degOf(r.tilts_rad[i]), 0), h: n(1000 * r.heights_m[i], 1) };
  if (i < last) return s("now", at);
  const end = outcome(r);
  if (end === "lifted") return s("lifted", at);
  if (end !== "over") return s(end, at);
  const rise = 1000 * (r.heights_m[last] - r.heights_m[0]);
  return s("over", { ...at, half: n(r.half_s ?? 0, 2), rise: n(rise, 1), own: n(turnsOf(r.own_rad_s[last]), 1) });
}

/** The spin, the top and its start, what is seen and the figures, in the column beside the views. */
function TippeControls({
  top,
  onTop,
  shown,
  r,
  i,
}: {
  top: Top;
  onTop: (next: Top) => void;
  shown: TippeFigures;
  r: TippeRun;
  i: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.tippe.play.${key}`);
  const marks = [shown.upright_rad_s, shown.energy_rad_s, shown.inverted_rad_s]
    .filter((x): x is number => x !== null)
    .map(turnsOf)
    .filter((x) => x <= SPIN_HZ.highest);
  const turns = p("turns_unit");
  const lost = 100 * (1 - r.energies_j[i] / r.energies_j[0]);
  return (
    <>
      <SliderField
        label={p("spin")}
        unit={turns}
        value={turnsOf(top.spin_rad_s)}
        min={SPIN_HZ.lowest}
        max={SPIN_HZ.highest}
        step={0.1}
        digits={1}
        marks={marks}
        readoutClassName="w-36"
        hint={p("spin_hint")}
        onChange={(v) => onTop({ ...top, spin_rad_s: 2 * Math.PI * clamp(v, SPIN_HZ.lowest, SPIN_HZ.highest) })}
      />
      <SliderField
        label={p("offset")}
        unit=""
        value={top.offset}
        min={OFFSET.lowest}
        max={OFFSET.highest}
        step={0.01}
        digits={2}
        marks={[0.2]}
        hint={p("offset_hint")}
        onChange={(v) => onTop({ ...top, offset: clamp(v, OFFSET.lowest, OFFSET.highest) })}
      />
      <SliderField
        label={p("ratio")}
        unit=""
        value={top.ratio}
        min={RATIO.lowest}
        max={RATIO.highest}
        step={0.01}
        digits={2}
        marks={[1 - top.offset, 1 + top.offset]}
        hint={p("ratio_hint")}
        onChange={(v) => onTop({ ...top, ratio: clamp(v, RATIO.lowest, RATIO.highest) })}
      />
      <SliderField
        label={p("friction")}
        unit=""
        value={top.friction}
        min={FRICTION.lowest}
        max={FRICTION.highest}
        step={0.01}
        digits={2}
        marks={[0.3]}
        hint={p("friction_hint")}
        onChange={(v) => onTop({ ...top, friction: clamp(v, FRICTION.lowest, FRICTION.highest) })}
      />
      <SliderField
        label={p("tilt")}
        unit="°"
        value={degOf(top.tilt_rad)}
        min={TILT_DEG.lowest}
        max={TILT_DEG.highest}
        step={0.1}
        digits={1}
        marks={[degOf(0.1)]}
        hint={p("tilt_hint")}
        onChange={(v) => onTop({ ...top, tilt_rad: (clamp(v, TILT_DEG.lowest, TILT_DEG.highest) * Math.PI) / 180 })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, r, i, locale)}
      </p>
      <p className="text-sm text-muted">{p(`kind.${shown.kind}`)}</p>
      <Figures
        tiles={[
          { key: "own", label: p("own_tile"), value: turnsOf(r.own_rad_s[i]), digits: 1, unit: turns },
          { key: "vertical", label: p("vertical_tile"), value: turnsOf(r.vertical_rad_s[i]), digits: 1, unit: turns },
          { key: "lost", label: p("lost_tile"), value: lost, digits: 0, unit: "%" },
          {
            key: "level",
            label: p("level_tile"),
            value: r.half_s,
            digits: 2,
            unit: "s",
            note: r.half_s === null ? p("never") : undefined,
          },
          {
            key: "upright",
            label: p("upright_tile"),
            value: shown.upright_rad_s === null ? null : turnsOf(shown.upright_rad_s),
            digits: 1,
            unit: turns,
            note: shown.upright_rad_s === null ? p("never") : undefined,
          },
          { key: "energy", label: p("energy_tile"), value: turnsOf(shown.energy_rad_s), digits: 1, unit: turns },
          {
            key: "inverted",
            label: p("inverted_tile"),
            value: shown.inverted_rad_s === null ? null : turnsOf(shown.inverted_rad_s),
            digits: 1,
            unit: turns,
            note: shown.inverted_rad_s === null ? p("never") : undefined,
          },
          { key: "end", label: p("end_tile"), value: turnsOf(shown.end_spin_rad_s), digits: 1, unit: turns },
        ]}
      />
    </>
  );
}

function TippePlay({
  top,
  onTop,
  preview = false,
  paused = false,
}: { top: Top; onTop?: (next: Top) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [clock, setClock] = useState(0);
  // The clock as the frames add to it: several frames can come before React
  // draws again, and each must add to the last one's time, not the drawn one.
  const time = useRef(0);
  const [speed, setSpeed] = useState<Speed>(0.25);
  const r = useMemo(() => run(top), [top]);
  const shown = figures(top);
  const end = r.times_s[r.times_s.length - 1];
  const i = sampleAt(r, Math.min(clock, end));

  /** The clock set to `s` seconds into the run. */
  const moveTo = (s: number) => {
    time.current = s;
    setClock(s);
  };

  useFrameLoop(running, (dt) => {
    if (preview) {
      moveTo((time.current + dt * PREVIEW.rate) % PREVIEW.loop);
      return;
    }
    // The page's clock stops where the run ends.
    moveTo(Math.min(time.current + dt * speed, end));
    if (time.current >= end) setRunning(false);
  });

  /** A new top or a new spin: spun afresh. */
  const spin = (next: Top) => {
    onTop?.(next);
    moveTo(0);
    setRunning(true);
  };

  // A check case's "Set it up": its top, spun afresh.
  useCheckSetting("tippe", (setting) => {
    if (preview || !onTop) return false;
    spin(topFrom(top, setting));
    return true;
  });

  const scene = <TopView top={top} run={r} i={i} />;
  if (preview || !onTop) return scene;

  const p = (key: string) => t(`experiments.tippe.play.${key}`);
  /** Run from the start again where the run has already ended. */
  const play = (on: boolean) => {
    if (on && clock >= end) moveTo(0);
    setRunning(on);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={play} started={clock > 0} />
          <RestartButton onClick={() => moveTo(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <TiltChart top={top} run={r} i={i} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.tippe.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <TippeControls top={top} onTop={spin} shown={shown} r={r} i={i} />
        </div>
      </div>
    </WidgetCard>
  );
}
