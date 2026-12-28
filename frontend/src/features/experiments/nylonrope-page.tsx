import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { NylonropeRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/nylonrope";
import { ExhibitFrame } from "./exhibit-frame";
import { NylonropeComputed, NylonropeModel, NylonropeTrick } from "./nylonrope-sections";
import { ChainView, RopeView, StrengthChart } from "./nylonrope-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  ACID,
  AMINE,
  figures,
  FINENESS,
  KIND_NAMES,
  SPEED,
  STRETCH,
  TAKER_NAMES,
  type Kind,
  type RopeFigures,
  type Setup,
  type Taker,
} from "./simulate/nylonrope";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The whole thread is pulled in so many seconds, however long it is. */
const RUN_S = 12;
/** The preview: pulled, then held a moment, seconds. */
const PREVIEW = { run: 8, again: 10 } as const;
/** The widest numbers of the sentences that run with the clock, from the page's start. */
const WIDEST = { length: "00.0", time: "00" };
const ROOM: Room = {
  at: "experiments.nylonrope.play.status",
  widest: { pulling: WIDEST, paused: { length: "00.0" } },
};

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: "acid_g" | "amine_g" | "fineness_mg_m" | "speed_m_s" | "stretch") =>
    settingNumber(setting, key, current[key]);
  return {
    kind: KIND_NAMES.find((kind) => kind === setting.kind) ?? current.kind,
    acid_g: n("acid_g"),
    amine_g: n("amine_g"),
    taker: TAKER_NAMES.find((taker) => taker === setting.taker) ?? current.taker,
    fineness_mg_m: n("fineness_mg_m"),
    speed_m_s: n("speed_m_s"),
    stretch: n("stretch"),
  };
}

/** The thread so far, with as many digits as the whole one needs, so they do not change on the way. */
function useSoFar(shown: RopeFigures, share: number): { length: string; time: string } {
  const locale = useLocale();
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const total = shown.time_s;
  const seconds = total * share;
  const time = () => {
    if (total < 600) return `${n(seconds, total < 20 ? 1 : 0)}\u00a0s`;
    if (total < 18_000) return `${n(seconds / 60, 0)}\u00a0min`;
    return `${n(seconds / 3600, 1)}\u00a0h`;
  };
  return { length: n(shown.pulled_m, shown.length_m < 100 ? 1 : 0), time: time() };
}

/**
 * The thread from two liquids (`experiments.nylonrope`): nylon forms as a skin where two solutions touch and is pulled out as a thread, from
 * the browser port (`simulate/nylonrope.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function NylonropePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.nylonrope as NylonropeRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="nylonrope"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.nylonrope.at.beaker")}</p>
          <p>{t("experiments.nylonrope.at.page")}</p>
          <p>{t("experiments.nylonrope.at.care")}</p>
        </>
      }
      whatHappens={<NylonropeModel />}
      computed={<NylonropeComputed />}
      sweetSpot={<NylonropeTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <NylonropePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The thread runs out of the beaker onto the reel, again and again, for the overview. */
export function NylonropePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.nylonrope as NylonropeRequest | undefined;
  return start ? <RunningThread start={start} paused={paused} /> : <PreviewPending />;
}

function RunningThread({ start, paused = false }: { start: NylonropeRequest; paused?: boolean }) {
  const [seconds, setSeconds] = useState(0);
  useFrameLoop(!paused, (dt) => setSeconds((seconds + dt) % PREVIEW.again));
  const share = Math.min(1, seconds / PREVIEW.run);
  const shown = figures(start, share);
  return <RopeView setup={start} shown={shown} share={share} length={useSoFar(shown, share).length} />;
}

/** Where the pulling stands: which of the line's sentences. */
function phaseOf(shown: RopeFigures, share: number, running: boolean) {
  if (share >= 1) return shown.ends;
  if (running) return "pulling";
  return share > 0 ? "paused" : "ready";
}

type Change = (next: Partial<Setup>) => void;

/** Which nylon it is to be, and what takes the acid up. */
function Toggles({ setup, onChange }: { setup: Setup; onChange: Change }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.nylonrope.play.${key}`);
  return (
    <>
      <ToggleGroup<Kind>
        label={p("kind")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.kind}
        onChange={(kind) => onChange({ kind })}
        options={KIND_NAMES.map((kind) => ({ value: kind, label: p(`kinds.${kind}`) }))}
      />
      <ToggleGroup<Taker>
        label={p("taker")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.taker}
        onChange={(taker) => onChange({ taker })}
        options={TAKER_NAMES.map((taker) => ({ value: taker, label: p(`takers.${taker}`) }))}
      />
    </>
  );
}

/** What is in the two liquids, how the thread is pulled, and how far it is drawn afterwards. */
function Sliders({ setup, onChange }: { setup: Setup; onChange: Change }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.nylonrope.play.${key}`);
  return (
    <>
      <SliderField
        label={p("stretch")}
        unit="×"
        value={setup.stretch}
        min={STRETCH[0]}
        max={STRETCH[1]}
        step={0.1}
        digits={1}
        hint={p("stretch_hint")}
        onChange={(v) => onChange({ stretch: clamp(v, STRETCH) })}
      />
      <SliderField
        label={p("acid")}
        unit="g"
        value={setup.acid_g}
        min={ACID[0]}
        max={ACID[1]}
        step={0.01}
        digits={2}
        onChange={(v) => onChange({ acid_g: clamp(v, ACID) })}
      />
      <SliderField
        label={p("amine")}
        unit="g"
        value={setup.amine_g}
        min={AMINE[0]}
        max={AMINE[1]}
        step={0.01}
        digits={2}
        onChange={(v) => onChange({ amine_g: clamp(v, AMINE) })}
      />
      <SliderField
        label={p("fineness")}
        unit="mg/m"
        value={setup.fineness_mg_m}
        min={FINENESS[0]}
        max={FINENESS[1]}
        step={0.1}
        digits={setup.fineness_mg_m < 1 ? 3 : 1}
        log
        hint={p("fineness_hint")}
        onChange={(v) => onChange({ fineness_mg_m: clamp(v, FINENESS) })}
      />
      <SliderField
        label={p("speed")}
        unit="m/s"
        value={setup.speed_m_s}
        min={SPEED[0]}
        max={SPEED[1]}
        step={0.01}
        digits={2}
        onChange={(v) => onChange({ speed_m_s: clamp(v, SPEED) })}
      />
    </>
  );
}

/** The whole thread, whatever the clock shows, and what drawing makes of it. */
function ThreadTiles({ shown }: { shown: RopeFigures }) {
  const { t } = useTranslation();
  const tile = (key: string, value: number | null, digits: number, unit: string): Tile => ({
    key,
    label: t(`experiments.nylonrope.play.tiles.${key}`),
    value,
    digits,
    unit,
  });
  const metres = (value: number) => (value < 100 ? 1 : 0);
  return (
    <Figures
      tiles={[
        tile("length", shown.length_m, metres(shown.length_m), "m"),
        tile("nylon", shown.thread_g, 2, "g"),
        tile("hcl", shown.hcl_mg, 0, "mg"),
        tile("drawn", shown.drawn_m, metres(shown.drawn_m), "m"),
        tile("thickness", shown.thickness_mm, 3, "mm"),
        tile("aligned", 100 * shown.aligned, 0, "%"),
        tile("strength", shown.strength_mpa, 0, "MPa"),
        tile("load", shown.load_g, 1, "g"),
      ]}
    />
  );
}

function NylonropePlay({ start }: { start: NylonropeRequest }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  const [share, setShare] = useState(0);
  const shown = useMemo(() => figures(setup, share), [setup, share]);
  const soFar = useSoFar(shown, share);

  useFrameLoop(running, (dt) => {
    const next = share + dt / RUN_S;
    // A hair short of the end is the end.
    const over = next > 1 - 1e-9;
    setShare(over ? 1 : next);
    if (over) setRunning(false);
  });
  /** Pulls or rests; a thread that has ended begins anew. */
  const run = (on: boolean) => {
    if (on && share >= 1) setShare(0);
    setRunning(on);
  };
  /** New liquids or a new thread: shown to its end, so the line says at once what runs out. */
  const change: Change = (next) => {
    setRunning(false);
    setShare(1);
    setSetup({ ...setup, ...next });
  };
  /** Drawing comes after the pulling and leaves it as it stands. */
  const adjust: Change = (next) => ("stretch" in next ? setSetup({ ...setup, ...next }) : change(next));

  // A check case's "Set it up": its liquids and its thread, pulled to the end.
  useCheckSetting("nylonrope", (setting) => {
    change(setupFrom(setup, setting));
    return true;
  });

  const p = (key: string) => t(`experiments.nylonrope.play.${key}`);
  const words: Record<string, string> = { ...soFar, left: formatNumber(shown.left_g, 2, locale) };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={share > 0 && share < 1} onRunningChange={run} />
          <RestartButton onClick={() => setShare(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <Toggles setup={setup} onChange={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <RopeView setup={setup} shown={shown} share={share} length={soFar.length} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2">
            <ChainView shown={shown} stretch={setup.stretch} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.nylonrope.chains.caption")}
            </figcaption>
          </figure>
          <figure className="space-y-2" data-no-dock>
            <StrengthChart shown={shown} stretch={setup.stretch} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.nylonrope.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine room={ROOM}>
            {t(`experiments.nylonrope.play.status.${phaseOf(shown, share, running)}`, words)}
          </StatusLine>
          <Sliders setup={setup} onChange={adjust} />
          <ThreadTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
