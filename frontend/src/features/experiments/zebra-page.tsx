import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ZebraRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/zebra";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  CHEETAH_B,
  START_DU,
  START_DV,
  TURING_CELLS,
  ZEBRA_B,
  advance,
  figures,
  pattern,
  peaks,
  ringAdvance,
  ringStart,
  start,
  stepOf,
  type CoatFigures,
  type Field,
  type PatternFigures,
} from "./simulate/zebra";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { ZebraComputed, ZebraModel, ZebraTrick } from "./zebra-sections";
import { RingView, SkinView } from "./zebra-views";

/** How fast the run's time units go: five, twenty and sixty a second. */
const SPEEDS = [5, 20, 60] as const;
type Speed = (typeof SPEEDS)[number];
const SPEED_WORDS: Record<Speed, string> = { 5: "slow", 20: "medium", 60: "fast" };
/** Where a run stops, in time units: long after both coats have settled. */
const END_T = 300;
/** The most steps a frame takes: a slow frame catches up over the next ones. */
const MOST_A_FRAME = 600;
/** The preview's loop: the zebra at thirty time units a second, again after 210. */
const PREVIEW = { rate: 30, loop: 210 } as const;
/** The sliders' ends: the two rates, the inhibitor's supply, the ring's cells. */
const DU = { lowest: 0.05, highest: 1 } as const;
const DV = { lowest: 0.05, highest: 10 } as const;
const SUPPLY = { lowest: 0.9, highest: 2 } as const;
const RING = { lowest: 8, highest: 60 } as const;
/** The page's two coats: the same rates, another supply. */
const COATS = { zebra: ZEBRA_B, cheetah: CHEETAH_B } as const;
type CoatName = keyof typeof COATS;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The setup a check case asks for, over the reader's: its rates, supply and ring. */
function setupFrom(current: ZebraRequest, setting: CheckSetting): ZebraRequest {
  return {
    ...current,
    d_u: settingNumber(setting, "d_u", current.d_u),
    d_v: settingNumber(setting, "d_v", current.d_v),
    supply_b: settingNumber(setting, "supply_b", current.supply_b),
    ring_cells: Math.round(settingNumber(setting, "ring_cells", current.ring_cells)),
  };
}

/**
 * How the zebra gets its stripes (`experiments.zebra`): Schnakenberg's two
 * substances in Turing's cells, a skin with a tapering tail and Turing's ring
 * beside it, the pattern growing from noise. From the browser port
 * (`simulate/zebra.ts`, held to the engine by `simulate.test.ts`). No route:
 * the start comes with the defaults.
 */
export function ZebraPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start0 = (defaults.data?.zebra as ZebraRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<ZebraRequest | null>(null);
  const setup = chosen ?? start0;
  return (
    <ExhibitFrame
      exhibit="zebra"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.zebra.at.skin")}</p>
          <p>{t("experiments.zebra.at.play")}</p>
          <p>{t("experiments.zebra.at.life")}</p>
        </>
      }
      whatHappens={<ZebraModel />}
      computed={<ZebraComputed />}
      sweetSpot={<ZebraTrick coat={setup} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ZebraPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The zebra's stripes growing from the noise, again and again, for the overview. */
export function ZebraPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const coat = defaults.data?.zebra as ZebraRequest | undefined;
  return coat ? <ZebraPlay setup={coat} preview paused={paused} /> : <PreviewPending />;
}

type Say = (key: string, o?: Record<string, string>) => string;

/** What the reader is told: even and waiting, no pattern below the ratio, growing, what the skin shows. */
function statusOf(s: Say, shown: CoatFigures, seen: PatternFigures, time: number, locale: string) {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const ratio = { r: n(shown.ratio, 1), c: n(shown.critical, 2) };
  if (shown.wavelength === null) return s("none", ratio);
  if (time === 0) return s("start", { ...ratio, l: n(shown.wavelength, 1) });
  if (seen.kind === "flat") return s("growing", { t: n(time, 0) });
  const tail = seen.rings > 0 ? s("rings", { n: String(seen.rings) }) : s("no_rings");
  return `${s(seen.kind, { t: n(time, 0), n: String(seen.spots) })} ${tail}`;
}

/** The figures under the controls: the coat's and the run's. */
function ZebraFigureTiles({
  shown,
  seen,
  time,
  ringPeaks,
}: {
  shown: CoatFigures;
  seen: PatternFigures;
  time: number;
  ringPeaks: number;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.zebra.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "time", label: p("time_tile"), value: time, digits: 0 },
        { key: "lambda", label: p("lambda_tile"), value: shown.wavelength, digits: 2 },
        { key: "rate", label: p("rate_tile"), value: shown.rate, digits: 3 },
        { key: "critical", label: p("critical_tile"), value: shown.critical, digits: 2 },
        { key: "rings", label: p("rings_tile"), value: seen.rings, digits: 0 },
        { key: "peaks", label: p("peaks_tile"), value: ringPeaks, digits: 0 },
      ]}
    />
  );
}

/** The two coats, the two rates, the inhibitor's supply and the ring's cells. */
function ZebraControls({ setup, onSetup }: { setup: ZebraRequest; onSetup: (next: ZebraRequest) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.zebra.play.${key}`);
  return (
    <>
      <SliderField
        label={p("d_u")}
        unit=""
        value={setup.d_u}
        min={DU.lowest}
        max={DU.highest}
        step={0.01}
        digits={2}
        marks={[START_DU]}
        hint={p("d_u_hint")}
        onChange={(v) => onSetup({ ...setup, d_u: clamp(v, DU.lowest, DU.highest) })}
      />
      <SliderField
        label={p("d_v")}
        unit=""
        value={setup.d_v}
        min={DV.lowest}
        max={DV.highest}
        step={0.01}
        digits={2}
        log
        marks={[START_DV]}
        hint={p("d_v_hint")}
        onChange={(v) => onSetup({ ...setup, d_v: clamp(v, DV.lowest, DV.highest) })}
      />
      <SliderField
        label={p("supply")}
        unit=""
        value={setup.supply_b}
        min={SUPPLY.lowest}
        max={SUPPLY.highest}
        step={0.01}
        digits={2}
        marks={[CHEETAH_B, ZEBRA_B]}
        hint={p("supply_hint")}
        onChange={(v) => onSetup({ ...setup, supply_b: clamp(v, SUPPLY.lowest, SUPPLY.highest) })}
      />
      <SliderField
        label={p("ring_cells")}
        unit=""
        value={setup.ring_cells}
        min={RING.lowest}
        max={RING.highest}
        step={1}
        digits={0}
        marks={[TURING_CELLS]}
        hint={p("ring_cells_hint")}
        onChange={(v) => onSetup({ ...setup, ring_cells: Math.round(clamp(v, RING.lowest, RING.highest)) })}
      />
    </>
  );
}

interface Fields {
  skin: Field;
  ring: Field;
}

/** What a frame shows: the steps taken, copies of both fields, and what the skin and the ring show. */
interface Shot {
  steps: number;
  skin: Float64Array;
  ring: Float64Array;
  seen: PatternFigures;
  peaks: number;
}

const fieldsOf = (coat: ZebraRequest): Fields => ({ skin: start(coat), ring: ringStart(coat) });
const shotOf = (coat: ZebraRequest, f: Fields, steps: number): Shot => ({
  steps,
  skin: f.skin.u.slice(),
  ring: f.ring.u.slice(),
  seen: pattern(coat, f.skin.u),
  peaks: peaks(coat, f.ring.u),
});

/** The skin and the ring, stepped as the frames come; `reset` starts both from the noise again. */
function useRun(coat: ZebraRequest) {
  const fields = useRef<Fields | null>(null);
  const done = useRef(0);
  const owed = useRef(0);
  const [shot, setShot] = useState<Shot>(() => shotOf(coat, fieldsOf(coat), 0));
  const reset = (next: ZebraRequest) => {
    fields.current = fieldsOf(next);
    done.current = 0;
    owed.current = 0;
    setShot(shotOf(next, fields.current, 0));
  };
  /** Steps worth `units` time units more, up to `end`; whether the run has reached it. */
  const take = (units: number, end: number): boolean => {
    const f = (fields.current ??= fieldsOf(coat));
    const dt = stepOf(coat);
    const left = Math.round(end / dt) - done.current;
    owed.current = Math.min(owed.current + units / dt, MOST_A_FRAME);
    const steps = Math.max(0, Math.min(left, Math.floor(owed.current)));
    owed.current -= steps;
    advance(coat, f.skin, steps);
    ringAdvance(coat, f.ring, steps);
    done.current += steps;
    setShot(shotOf(coat, f, done.current));
    return steps >= left;
  };
  return { shot, reset, take };
}

function ZebraPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: ZebraRequest; onSetup?: (next: ZebraRequest) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [speed, setSpeed] = useState<Speed>(20);
  const { shot, reset, take } = useRun(setup);
  const shown = figures(setup);
  const time = shot.steps * shown.step;

  useFrameLoop(running, (dt) => {
    if (preview) {
      if (take(dt * PREVIEW.rate, PREVIEW.loop)) reset(setup);
      return;
    }
    if (take(dt * speed, END_T)) setRunning(false);
  });

  /** A new setup starts again from the noise, its clock as it was. */
  const change = (next: ZebraRequest) => {
    onSetup?.(next);
    reset(next);
  };

  // A check case's "Set it up": its rates, supply and ring, from the noise, running.
  useCheckSetting("zebra", (setting) => {
    if (preview || !onSetup) return false;
    change(setupFrom(setup, setting));
    setRunning(true);
    return true;
  });

  const skinView = <SkinView u={shot.skin} supplyB={setup.supply_b} version={shot.steps} />;
  if (preview || !onSetup) return skinView;

  const p = (key: string) => t(`experiments.zebra.play.${key}`);
  const say: Say = (key, o) => t(`experiments.zebra.play.status.${key}`, o);
  const coatName = (Object.keys(COATS) as CoatName[]).find(
    (name) => COATS[name] === setup.supply_b && setup.d_u === START_DU && setup.d_v === START_DV,
  );
  /** Run from the noise again once the run is over. */
  const go = (on: boolean) => {
    if (on && time >= END_T) reset(setup);
    setRunning(on);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={go} started={shot.steps > 0} />
          <RestartButton onClick={() => reset(setup)} onRunningChange={setRunning} />
          <IconAction
            icon={Shuffle}
            label={p("noise")}
            variant="secondary"
            onClick={() => {
              change({ ...setup, seed: Math.floor(Math.random() * 2 ** 32) });
              setRunning(true);
            }}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label={p("coat")}>
            <span className="text-sm text-muted">{p("coat")}</span>
            {(Object.keys(COATS) as CoatName[]).map((name) => (
              <Button
                key={name}
                variant={coatName === name ? "accent" : "secondary"}
                size="sm"
                aria-pressed={coatName === name}
                onClick={() => change({ ...setup, d_u: START_DU, d_v: START_DV, supply_b: COATS[name] })}
              >
                {p(`coats.${name}`)}
              </Button>
            ))}
          </div>
          <SpeedToggle
            speeds={SPEEDS}
            value={speed}
            onChange={setSpeed}
            labelOf={(s) => t(`experiments.zebra.play.speeds.${SPEED_WORDS[s]}`)}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="mx-auto w-full max-w-2xl space-y-2">
            {skinView}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-[15rem] space-y-1">
            <RingView u={shot.ring} coat={setup} peaks={shot.peaks} version={shot.steps} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.zebra.ring.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <ZebraControls setup={setup} onSetup={change} />
          <p className="text-sm font-medium text-primary" role="status">
            {statusOf(say, shown, shot.seen, time, locale)}
          </p>
          <ZebraFigureTiles shown={shown} seen={shot.seen} time={time} ringPeaks={shot.peaks} />
        </div>
      </div>
    </WidgetCard>
  );
}
