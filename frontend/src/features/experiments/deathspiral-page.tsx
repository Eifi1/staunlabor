import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { DeathspiralRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/deathspiral";
import { DeathspiralComputed, DeathspiralModel, DeathspiralTrick } from "./deathspiral-sections";
import { CircleView, LeanView } from "./deathspiral-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  APART_M,
  CLOSER,
  figures,
  HE_KG,
  OFFSET_M,
  SHE_KG,
  TURN_RAD_S,
  type Setup,
  type SpiralFigures,
} from "./simulate/deathspiral";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Real time and a quarter of it: pulled in, the fastest pair turns 1.6 times a second. */
const SPEEDS = [1, 0.25] as const;
/** The preview's clock against the pair's: a turn in some seven seconds. */
const PREVIEW_SPEED = 0.25;
/** Nearer to the axis than this he counts as standing on it, m: half of the last digit the page shows. */
const ON_AXIS_M = 0.005;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.deathspiral.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/**
 * One circle for two (`experiments.deathspiral`): a pair of skaters turns hand in hand; what the arms hold and what the ice
 * adds, by where the axis stands, from the browser port (`simulate/deathspiral.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function DeathspiralPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.deathspiral as DeathspiralRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="deathspiral"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.deathspiral.at.pair")}</p>
          <p>{t("experiments.deathspiral.at.guess")}</p>
        </>
      }
      whatHappens={<DeathspiralModel />}
      computed={<DeathspiralComputed />}
      sweetSpot={<DeathspiralTrick start={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SpiralPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The pair turning, slowed down, for the overview. */
export function DeathspiralPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.deathspiral as DeathspiralRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

/** The angle the pair has turned by, radians, while it runs. */
function useTurned(running: boolean, rate: number) {
  const [angle, setAngle] = useState(0);
  useFrameLoop(running, (dt) => setAngle((was) => (was + dt * rate) % (2 * Math.PI)));
  return { angle, setAngle };
}

function PreviewPlay({ start, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const shown = useMemo(() => figures(start), [start]);
  const { angle } = useTurned(running, shown.turn_rad_s * PREVIEW_SPEED);
  return <CircleView setup={start} shown={shown} angle={angle} />;
}

/** The setup a check case asks for, over the reader's. */
function setupFrom(was: Setup, setting: CheckSetting): Setup {
  const n = (key: keyof Setup) => settingNumber(setting, key, was[key]);
  return {
    he_kg: n("he_kg"),
    she_kg: n("she_kg"),
    apart_m: n("apart_m"),
    offset_m: n("offset_m"),
    turn_rad_s: n("turn_rad_s"),
    closer: n("closer"),
  };
}

/** Where the axis stands, how fast they turn, how far they pull in, how far apart they are and what they weigh. */
function SpiralSliders({ setup, onChange }: { setup: Setup; onChange: (change: Partial<Setup>) => void }) {
  const { p } = useWords();
  return (
    <>
      <SliderField
        label={p("offset")}
        unit="m"
        value={setup.offset_m}
        min={OFFSET_M[0]}
        max={OFFSET_M[1]}
        step={0.01}
        digits={2}
        hint={p("offset_hint")}
        onChange={(v) => onChange({ offset_m: clamp(v, OFFSET_M) })}
      />
      <SliderField
        label={p("turn")}
        unit="rad/s"
        value={setup.turn_rad_s}
        min={TURN_RAD_S[0]}
        max={TURN_RAD_S[1]}
        step={0.1}
        digits={1}
        hint={p("turn_hint")}
        onChange={(v) => onChange({ turn_rad_s: clamp(v, TURN_RAD_S) })}
      />
      <SliderField
        label={p("closer")}
        unit="%"
        value={setup.closer * 100}
        min={CLOSER[0] * 100}
        max={CLOSER[1] * 100}
        step={1}
        digits={0}
        hint={p("closer_hint")}
        onChange={(v) => onChange({ closer: clamp(v / 100, CLOSER) })}
      />
      <SliderField
        label={p("apart")}
        unit="m"
        value={setup.apart_m}
        min={APART_M[0]}
        max={APART_M[1]}
        step={0.05}
        digits={2}
        hint={p("apart_hint")}
        onChange={(v) => onChange({ apart_m: clamp(v, APART_M) })}
      />
      <SliderField
        label={p("he_kg")}
        unit="kg"
        value={setup.he_kg}
        min={HE_KG[0]}
        max={HE_KG[1]}
        step={1}
        digits={0}
        onChange={(v) => onChange({ he_kg: clamp(v, HE_KG) })}
      />
      <SliderField
        label={p("she_kg")}
        unit="kg"
        value={setup.she_kg}
        min={SHE_KG[0]}
        max={SHE_KG[1]}
        step={1}
        digits={0}
        onChange={(v) => onChange({ she_kg: clamp(v, SHE_KG) })}
      />
    </>
  );
}

/** What arms and ice hold, the turn, her speed and load, and what pulling in cost. */
function SpiralTiles({ shown }: { shown: SpiralFigures }) {
  const { p } = useWords();
  return (
    <Figures
      tiles={[
        { key: "arms", label: p("arms_tile"), value: shown.arm_n, digits: 0, unit: "N" },
        { key: "arms_kg", label: p("arms_kg_tile"), value: shown.arm_kg, digits: 0, unit: "kg" },
        { key: "ice", label: p("ice_tile"), value: shown.ice_n, digits: 0, unit: "N" },
        { key: "ice_share", label: p("ice_share_tile"), value: shown.ice_share * 100, digits: 0, unit: "%" },
        { key: "turn", label: p("turn_tile"), value: shown.turn_s, digits: 2, unit: "s" },
        { key: "speed", label: p("speed_tile"), value: shown.speed_m_s, digits: 1, unit: "m/s" },
        { key: "work", label: p("work_tile"), value: shown.work_j, digits: 0, unit: "J" },
      ]}
    />
  );
}

/** What the line under the drawing says: what arms and ice hold, and on which side of the axis he is. */
function useStatus(shown: SpiralFigures): string {
  const { p, n } = useWords();
  if (shown.centre_m === 0) return p("status.free", { arms: n(shown.arm_n, 0) });
  const both = p("status.both", { arms: n(shown.arm_n, 0), ice: n(shown.ice_n, 0) });
  if (Math.abs(shown.he_m) < ON_AXIS_M) return `${both} ${p("status.on_axis")}`;
  const side = shown.he_m > 0 ? "status.opposite" : "status.her_side";
  return `${both} ${p(side, { distance: n(Math.abs(shown.he_m), 2) })}`;
}

function SpiralPlay({ start }: { start: Setup }) {
  const { p } = useWords();
  const { running, setRunning } = useRunning({});
  const [setup, setSetup] = useState<Setup>(start);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(1);
  const shown = useMemo(() => figures(setup), [setup]);
  const { angle, setAngle } = useTurned(running, shown.turn_rad_s * speed);
  const says = useStatus(shown);
  const change = (next: Partial<Setup>) => setSetup((was) => ({ ...was, ...next }));

  // A check case's "Set it up": its pair.
  useCheckSetting("deathspiral", (setting) => {
    setSetup((was) => setupFrom(was, setting));
    return true;
  });

  const restart = () => {
    setSetup(start);
    setAngle(0);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={angle > 0} onRunningChange={setRunning} />
          <RestartButton onClick={restart} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={() => change({ offset_m: start.offset_m })}>
              {p("anchored")}
            </Button>
            <Button size="sm" onClick={() => change({ offset_m: 0 })}>
              {p("free")}
            </Button>
          </div>
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <CircleView setup={setup} shown={shown} angle={angle} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2">
            <LeanView shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("lean_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {says}
          </p>
          <SpiralSliders setup={setup} onChange={change} />
          <SpiralTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
