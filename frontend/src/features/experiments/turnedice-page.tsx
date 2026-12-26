import { useMemo, useRef, useState, type KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { TurnediceRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/turnedice";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  armM,
  figures,
  HEIGHT_M,
  liftM,
  NUDGE_DEG,
  step,
  STEP_S,
  UNDER,
  WIDTH_M,
  type Block,
  type TurnediceFigures,
} from "./simulate/turnedice";
import { SIDE } from "./stage";
import { TurnediceComputed, TurnediceModel, TurnediceTrick } from "./turnedice-sections";
import { HillChart, SceneView, tiltDeg, type Hand } from "./turnedice-views";
import { useExperimentsDefaults } from "./use-experiments";

/** What a button puts into the water: ice in fresh water, ice in the sea, something half as dense as water. */
const KINDS = [
  ["fresh", 0.917],
  ["sea", 0.895],
  ["half", 0.5],
] as const;
/** The arrow keys turn the block by so much, and by the second with Shift, degrees. */
const KEY_DEG = [1, 5] as const;
/** The preview lets the block go this far over, again and again; one that does not run stands so. */
const PREVIEW = { fromDeg: 6, everyS: 4.5, stillDeg: 35 } as const;
/** Where nothing moves, a block let go is shown as it stands after so long at most, seconds: near the limit it is that slow. */
const SETTLED_S = 120;
/** And at rest before that: its lever arm and its turning under these, m and rad/s. */
const AT_REST = 1e-9;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
const rad = (deg: number) => (deg * Math.PI) / 180;

/** Where a block let go at a tilt has come to after a long while. */
function settled(block: Block, from: number): number {
  let at: [number, number] = [from, 0];
  for (let k = 0; k < SETTLED_S / STEP_S; k++) {
    at = step(block, ...at);
    if (Math.abs(armM(block, at[0])) < AT_REST && Math.abs(at[1]) < AT_REST) break;
  }
  return at[0];
}

/**
 * Which way up a block floats (`experiments.turnedice`): a block of ice that turns over by itself or stands, tilted by the reader's
 * hand, from the browser port (`simulate/turnedice.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with
 * the defaults.
 */
export function TurnedicePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.turnedice as TurnediceRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="turnedice"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.turnedice.at.block")}</p>
          <p>{t("experiments.turnedice.at.you")}</p>
        </>
      }
      whatHappens={<TurnediceModel />}
      computed={<TurnediceComputed />}
      sweetSpot={<TurnediceTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <TurnedicePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The tall block turning over again and again, for the overview. */
export function TurnedicePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.turnedice as TurnediceRequest | undefined;
  return start ? <TurnedicePlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What becomes of the block put in upright: it stands, always comes back, leans or lies down. */
function statusOf(shown: TurnediceFigures): "stands" | "wide" | "leans" | "lies" {
  if (shown.rest_deg === 0) return shown.tip_deg === null ? "wide" : "stands";
  return shown.rest_deg === 90 ? "lies" : "leans";
}

function TurnediceStatus({ shown }: { shown: TurnediceFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {t(`experiments.turnedice.play.status.${statusOf(shown)}`, {
        width: formatNumber(100 * HEIGHT_M * shown.critical_ratio, 2, locale),
        tip: formatNumber(shown.tip_deg ?? 0, 1, locale),
        rest: formatNumber(shown.rest_deg, 1, locale),
      })}
    </p>
  );
}

function TurnediceTiles({ block, shown, tilt }: { block: Block; shown: TurnediceFigures; tilt: number }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.turnedice.play.${key}`);
  const arm = 1000 * armM(block, tilt);
  return (
    <Figures
      tiles={[
        { key: "tilt", label: p("tilt"), value: tiltDeg(tilt), digits: 0, unit: "°" },
        { key: "lift", label: p("lift"), value: 1000 * liftM(block, tilt), digits: 2, unit: "mm" },
        // An arm that is rounding only is none, and not "−0".
        { key: "arm", label: p("arm"), value: Math.abs(arm) < 0.005 ? 0 : arm, digits: 2, unit: "mm" },
        { key: "needed", label: p("needed"), value: 100 * HEIGHT_M * shown.critical_ratio, digits: 2, unit: "cm" },
        { key: "gm", label: p("gm"), value: 1000 * shown.gm_m, digits: 1, unit: "mm" },
        { key: "tip", label: p("tip"), value: shown.tip_deg, digits: 1, unit: "°" },
        { key: "turn_time", label: p("turn_time"), value: shown.turn_s, digits: 1, unit: "s" },
        { key: "sunk", label: p("sunk"), value: 100 * shown.sunk_m, digits: 1, unit: "cm" },
      ]}
    />
  );
}

function TurnediceSliders({ block, onChange }: { block: Block; onChange: (next: Partial<Block>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.turnedice.play.${key}`);
  return (
    <>
      <SliderField
        label={p("width")}
        unit="cm"
        value={100 * block.width_m}
        min={100 * WIDTH_M[0]}
        max={100 * WIDTH_M[1]}
        step={0.1}
        digits={2}
        hint={p("width_hint")}
        onChange={(v) => onChange({ width_m: clamp(Math.round(100 * v) / 10_000, WIDTH_M) })}
      />
      <SliderField
        label={p("under")}
        unit="%"
        value={100 * block.under}
        min={100 * UNDER[0]}
        max={100 * UNDER[1]}
        step={0.5}
        digits={1}
        hint={p("under_hint")}
        onChange={(v) => onChange({ under: clamp(Math.round(10 * v) / 1000, UNDER) })}
      />
    </>
  );
}

/** The block's turning: its tilt now, stepped while it runs, and what takes hold of it and lets it go. */
function useTurning(start: Block, preview: boolean, paused: boolean) {
  const { running, setRunning } = useRunning({ preview, paused });
  const [tilt, setTilt] = useState(() => {
    if (preview) return rad(paused ? PREVIEW.stillDeg : PREVIEW.fromDeg);
    return startsRunning() ? rad(NUDGE_DEG) : settled(start, rad(NUDGE_DEG));
  });
  const sim = useRef({ tilt, rate: 0, owed: 0, clock: 0, held: false, block: start });

  useFrameLoop(running, (dt) => {
    const m = sim.current;
    if (m.held) return;
    m.owed += dt / STEP_S;
    m.clock += dt;
    if (preview && m.clock >= PREVIEW.everyS) Object.assign(m, { tilt: rad(PREVIEW.fromDeg), rate: 0, clock: 0 });
    for (; m.owed >= 1; m.owed -= 1) [m.tilt, m.rate] = step(m.block, m.tilt, m.rate);
    setTilt(m.tilt);
  });

  /** The block held still at a tilt. */
  const hold = (to: number, block = sim.current.block) => {
    sim.current = { tilt: to, rate: 0, owed: 0, clock: 0, held: true, block };
    setTilt(to);
  };
  /** No longer held; from the very top of the hill a degree to one side, where a real block would not stay either. */
  const free = () => {
    const m = sim.current;
    if (m.held && Math.abs(armM(m.block, m.tilt)) < 1e-7) m.tilt += rad(NUDGE_DEG);
    m.held = false;
  };
  /** Let go where it is: it turns, or, for a reader who asked for reduced motion, is shown where it comes to. */
  const letGo = () => {
    free();
    if (running || startsRunning()) {
      setRunning(true);
      return;
    }
    const m = sim.current;
    m.tilt = settled(m.block, m.tilt);
    setTilt(m.tilt);
  };
  /** Put in upright, a degree off, and let go. */
  const release = (block = sim.current.block) => {
    hold(rad(NUDGE_DEG), block);
    letGo();
  };
  /** As the Run button: a block still held is let go. */
  const run = (on: boolean) => {
    free();
    setRunning(on);
  };
  return { tilt, running, hold, letGo, release, run, sim };
}

function TurnedicePlay({ start, preview = false, paused = false }: { start: TurnediceRequest } & PreviewMode) {
  const { t } = useTranslation();
  const [block, setBlock] = useState<Block>(start);
  const shown = useMemo(() => figures(block), [block]);
  const { tilt, running, hold, letGo, release, run, sim } = useTurning(start, preview, paused);

  /** Another block is put in upright and let go. */
  const change = (next: Partial<Block>) => {
    const changed = { ...block, ...next };
    setBlock(changed);
    release(changed);
  };

  // A check case's "Set it up": its block, held at the tilt the case speaks of.
  useCheckSetting("turnedice", (setting) => {
    if (preview) return false;
    const changed = {
      width_m: settingNumber(setting, "width_m", block.width_m),
      under: settingNumber(setting, "under", block.under),
    };
    setBlock(changed);
    run(false);
    hold(rad(settingNumber(setting, "tilt_deg", 0)), changed);
    return true;
  });

  if (preview) return <SceneView block={block} tilt={tilt} />;

  const key = (e: KeyboardEvent<SVGElement>) => {
    const by = rad(KEY_DEG[e.shiftKey ? 1 : 0]);
    if (e.key === "ArrowRight" || e.key === "ArrowUp") hold(sim.current.tilt + by);
    else if (e.key === "ArrowLeft" || e.key === "ArrowDown") hold(sim.current.tilt - by);
    else return;
    e.preventDefault();
  };
  const hand: Hand = { onTilt: (to) => hold(to), onLetGo: letGo, onKey: key };
  const p = (name: string) => t(`experiments.turnedice.${name}`);
  return (
    <WidgetCard
      title={p("play.title")}
      hint={p("play.hint")}
      actions={
        <>
          <Button variant="accent" size="sm" onClick={() => release()}>
            {p("play.upright")}
          </Button>
          <RunPauseButton running={running} onRunningChange={run} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`}>
          {KINDS.map(([kind, under]) => (
            <Button
              key={kind}
              variant="secondary"
              size="sm"
              disabled={block.under === under}
              onClick={() => change({ under })}
            >
              {p(`play.kind.${kind}`)}
            </Button>
          ))}
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <SceneView block={block} tilt={tilt} hand={hand} />
            <figcaption className="text-center text-caption text-muted">{p("play.caption")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <HillChart block={block} hollows={shown.hollows_deg} tilt={tilt} />
            <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <TurnediceSliders block={block} onChange={change} />
          <TurnediceStatus shown={shown} />
          <TurnediceTiles block={block} shown={shown} tilt={tilt} />
        </div>
      </div>
    </WidgetCard>
  );
}
