import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SoupraceRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/souprace";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  ANGLE_DEG,
  CONTENTS,
  figures,
  LENGTH_M,
  VISCOSITY_MM2_S,
  type Contents,
  type Setup,
  type SoupraceFigures,
} from "./simulate/souprace";
import { SoupraceComputed, SoupraceModel, SoupraceTrick } from "./souprace-sections";
import { EnergyChart, RaceView } from "./souprace-views";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders of the page alone: the solid bodies' radius, cm, and the can's steel, g. */
const SIZE_CM = [1, 10] as const;
const STEEL_G = [10, 300] as const;
/** Real time and a quarter of it. */
const SPEEDS = [1, 0.25] as const;
/** The preview: the race again and again, begun a moment after the start, with a rest at the foot. */
const PREVIEW = { from: 1.2, rest: 1.2 } as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** When the last one is down. */
const endOf = (shown: SoupraceFigures) => shown.finishes[shown.finishes.length - 1].time_s;

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.souprace.play.${key}`, o),
    name: (who: string) => t(`experiments.souprace.names.${who}`),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/**
 * The race down the ramp (`experiments.souprace`): a ball, a cylinder, a ring and a can of soup start
 * together; the reader sets what is in the can, the ramp and the sizes, from the browser port
 * (`simulate/souprace.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with
 * the defaults.
 */
export function SoupracePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.souprace as SoupraceRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="souprace"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.souprace.at.ramp")}</p>
          <p>{t("experiments.souprace.at.guess")}</p>
        </>
      }
      whatHappens={<SoupraceModel />}
      computed={<SoupraceComputed />}
      sweetSpot={<SoupraceTrick start={start ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SoupracePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The race, again and again, for the overview. */
export function SoupracePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.souprace as SoupraceRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState<number>(PREVIEW.from);
  useFrameLoop(running, (dt) => setClock((was) => was + dt));
  const shown = useMemo(() => figures(start), [start]);
  return <RaceView setup={start} shown={shown} seconds={clock % (endOf(shown) + PREVIEW.rest)} />;
}

/** The setup a check case asks for, over the reader's. */
function setupFrom(was: Setup, setting: CheckSetting): Setup {
  const n = (key: Exclude<keyof Setup, "contents">) => settingNumber(setting, key, was[key]);
  return {
    angle_deg: n("angle_deg"),
    length_m: n("length_m"),
    size_m: n("size_m"),
    can_radius_m: n("can_radius_m"),
    side_kg: n("side_kg"),
    lids_kg: n("lids_kg"),
    soup_kg: n("soup_kg"),
    contents: CONTENTS.find((c) => c === setting.contents) ?? was.contents,
    viscosity_mm2_s: n("viscosity_mm2_s"),
  };
}

/** The soup's thickness, the can's steel, the ramp and the size of the three others. */
function SoupraceSliders({ setup, onChange }: { setup: Setup; onChange: (change: Partial<Setup>) => void }) {
  const { p } = useWords();
  const steel = setup.side_kg + setup.lids_kg;
  return (
    <>
      <SliderField
        label={p("viscosity")}
        unit="mm²/s"
        value={setup.viscosity_mm2_s}
        min={VISCOSITY_MM2_S[0]}
        max={VISCOSITY_MM2_S[1]}
        step={1}
        digits={0}
        log
        disabled={setup.contents !== "liquid"}
        hint={p("viscosity_hint")}
        onChange={(v) => onChange({ viscosity_mm2_s: clamp(v, VISCOSITY_MM2_S) })}
      />
      <SliderField
        label={p("steel")}
        unit="g"
        value={steel * 1000}
        min={STEEL_G[0]}
        max={STEEL_G[1]}
        step={1}
        digits={0}
        hint={p("steel_hint")}
        onChange={(v) => {
          const next = clamp(v, STEEL_G) / 1000;
          onChange({ side_kg: (next * setup.side_kg) / steel, lids_kg: (next * setup.lids_kg) / steel });
        }}
      />
      <SliderField
        label={p("angle")}
        unit="°"
        value={setup.angle_deg}
        min={ANGLE_DEG[0]}
        max={ANGLE_DEG[1]}
        step={1}
        digits={0}
        onChange={(v) => onChange({ angle_deg: clamp(v, ANGLE_DEG) })}
      />
      <SliderField
        label={p("length")}
        unit="m"
        value={setup.length_m}
        min={LENGTH_M[0]}
        max={LENGTH_M[1]}
        step={0.1}
        digits={1}
        onChange={(v) => onChange({ length_m: clamp(v, LENGTH_M) })}
      />
      <SliderField
        label={p("size")}
        unit="cm"
        value={setup.size_m * 100}
        min={SIZE_CM[0]}
        max={SIZE_CM[1]}
        step={0.25}
        digits={2}
        hint={p("size_hint")}
        onChange={(v) => onChange({ size_m: clamp(v, SIZE_CM) / 100 })}
      />
    </>
  );
}

/** The can's pull at the start, at the foot and once its soup keeps up; the grip the ramp needs. */
function SoupraceTiles({ shown, down }: { shown: SoupraceFigures; down: boolean }) {
  const { p } = useWords();
  return (
    <Figures
      tiles={[
        { key: "start", label: p("start_tile"), value: 100 * shown.can_start, digits: 0, unit: "%" },
        { key: "foot", label: p("foot_tile"), value: down ? 100 * shown.can_foot : null, digits: 0, unit: "%" },
        { key: "end", label: p("end_tile"), value: 100 * shown.can_end, digits: 0, unit: "%" },
        { key: "grip", label: p("grip_tile"), value: shown.grip, digits: 2 },
      ]}
    />
  );
}

function SoupracePlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const { p, n, name } = useWords();
  // The four wait at the top, so that the reader can guess.
  const { running, setRunning } = useRunning({ initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  const [seconds, setSeconds] = useState(0);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(1);
  const shown = useMemo(() => figures(setup), [setup]);
  const end = endOf(shown);
  const down = seconds >= end;

  useFrameLoop(running, (dt) => {
    const next = seconds + dt * speed;
    setSeconds(Math.min(next, end));
    if (next >= end) setRunning(false);
  });

  /** Another race begins at the top; a running one starts over. */
  const change = (next: Partial<Setup>) => {
    setSetup((was) => ({ ...was, ...next }));
    setSeconds(0);
  };

  /** Lets them go; for a reader who asked for reduced motion they stand at the foot at once. */
  const go = (next: Setup) => {
    const moves = startsRunning();
    setSetup(next);
    setSeconds(moves ? 0 : endOf(figures(next)));
    setRunning(moves);
  };

  // A check case's "Set it up": its can and its ramp, and they are off.
  useCheckSetting("souprace", (setting) => {
    go(setupFrom(setup, setting));
    return true;
  });

  const run = (on: boolean) => {
    if (on && (down || !startsRunning())) go(setup);
    else setRunning(on);
  };
  const places = shown.finishes.map((f, i) => `${i + 1}. ${name(f.who)} (${n(f.time_s, 2)} s)`).join(", ");
  const status = down ? p("status.down", { places }) : seconds > 0 ? p("status.rolling") : p("status.guess");
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={seconds > 0 && !down} onRunningChange={run} />
          <RestartButton onClick={() => setSeconds(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap items-end gap-3`}>
          <ToggleGroup
            label={p("contents")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={setup.contents}
            onChange={(v: Contents) => change({ contents: v })}
            options={(["liquid", "solid", "free"] as const).map((c) => ({ value: c, label: p(`contents_${c}`) }))}
          />
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <RaceView setup={setup} shown={shown} seconds={seconds} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <EnergyChart shown={shown} run={down} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.souprace.energy.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <SoupraceSliders setup={setup} onChange={change} />
          <SoupraceTiles shown={shown} down={down} />
        </div>
      </div>
    </WidgetCard>
  );
}
