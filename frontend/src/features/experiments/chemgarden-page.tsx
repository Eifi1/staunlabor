import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ChemgardenRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/chemgarden";
import { ChemgardenComputed, ChemgardenModel, ChemgardenTrick } from "./chemgarden-sections";
import { GardenView, StepsView } from "./chemgarden-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { COPPER_MOL_L, DEPTH_M, figures, FLOW_ML_H, type GardenFigures, type Setup } from "./simulate/chemgarden";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

type Speed = 1 | 20 | 60;
const SPEEDS: readonly Speed[] = [1, 20, 60];
/** The preview: a stalk that lets go drops, half grown as it opens, and how fast its clock runs. */
const PREVIEW = { copper_mol_l: 0.25, speed: 60, from: 0.5 } as const;
/** The most drops a second the drawing shows: at sixty times the pace they would only flicker. */
const MOST_DROPS_HZ = 1.5;
/** How fast the dashes in the steady jet run; they show the way only. */
const DASHES_HZ = 1;
/** The buttons: a steady jet, drops, and a liquid too thin for a stalk. */
const LIQUIDS = [
  ["jet", 0.05],
  ["drops", 0.25],
  ["thin", 0.01],
] as const;
const WIDEST = { t: "00.0", h: "00" };
const ROOM: Room = {
  at: "experiments.chemgarden.play.status",
  widest: { jet: WIDEST, drops: WIDEST },
};

/** Within the slider's bounds, on its grid: 0.1 is where the drops begin, and 0.09999 is not. */
const settled = (v: number, [lo, hi]: readonly [number, number]) =>
  Math.min(hi, Math.max(lo, Math.round(v * 1000) / 1000));

/** The time since the skin burst, s, and how far the tip is from one drop to the next, 0 to 1. */
interface Play {
  t_s: number;
  phase: number;
}
const AT_START: Play = { t_s: 0, phase: 0 };

/** The play `dt` seconds of the page's later, `speed` times as fast; it ends as the stalk comes to the surface. */
function later(shown: GardenFigures, now: Play, dt: number, speed: number): Play {
  if (!shown.stalk || now.t_s >= shown.stalk.up_s) return now;
  const hz = shown.drop ? Math.min(MOST_DROPS_HZ, speed / shown.drop.every_s) : DASHES_HZ;
  return { t_s: Math.min(shown.stalk.up_s, now.t_s + dt * speed), phase: (now.phase + dt * hz) % 1 };
}

/**
 * The chemical garden (`experiments.chemgarden`): a hollow stalk that grows from a grain of copper sulfate in water glass, from the browser
 * port (`simulate/chemgarden.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function ChemgardenPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.chemgarden as ChemgardenRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="chemgarden"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.chemgarden.at.glass")}</p>
          <p>{t("experiments.chemgarden.at.page")}</p>
        </>
      }
      whatHappens={<ChemgardenModel />}
      computed={<ChemgardenComputed />}
      sweetSpot={<ChemgardenTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ChemgardenPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** A stalk that lets go drops, growing over and over, for the overview. */
export function ChemgardenPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.chemgarden as ChemgardenRequest | undefined;
  if (!start) return <PreviewPending />;
  return <ChemgardenPlay start={{ ...start, copper_mol_l: PREVIEW.copper_mol_l }} preview paused={paused} />;
}

function useStatus(shown: GardenFigures, play: Play): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const { stalk, drop } = shown;
  const say = (key: string, values: Record<string, string> = {}) =>
    t(`experiments.chemgarden.play.status.${key}`, values);
  if (!stalk) return say("none");
  const time = formatNumber(play.t_s / 60, 1, locale);
  if (play.t_s >= stalk.up_s) return say("top", { t: time });
  // Rounded down: 100 mm only once the surface is reached.
  const values = { t: time, h: formatNumber(Math.floor(1000 * stalk.grows_m_s * play.t_s), 0, locale) };
  return drop ? say("drops", { ...values, every: formatNumber(drop.every_s, 1, locale) }) : say("jet", values);
}

/** How much liquid comes, and how much copper sulfate is in it. */
function Controls({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.chemgarden.play.${key}`);
  return (
    <>
      <SliderField
        label={p("flow")}
        unit="mL/h"
        value={setup.flow_ml_h}
        min={FLOW_ML_H[0]}
        max={FLOW_ML_H[1]}
        step={0.5}
        digits={1}
        hint={p("flow_hint")}
        onChange={(v) => onChange({ flow_ml_h: settled(v, FLOW_ML_H) })}
      />
      <SliderField
        label={p("copper")}
        unit="mol/L"
        value={setup.copper_mol_l}
        min={COPPER_MOL_L[0]}
        max={COPPER_MOL_L[1]}
        step={0.01}
        digits={2}
        hint={p("copper_hint")}
        onChange={(v) => onChange({ copper_mol_l: settled(v, COPPER_MOL_L) })}
      />
    </>
  );
}

/** The stalk's width and growth, the liquid's haste in it, its lightness, the drops, and the time to the surface. */
function GardenTiles({ shown }: { shown: GardenFigures }) {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.chemgarden.play.${key}`);
  const { stalk, drop } = shown;
  const note = stalk ? undefined : w("no_stalk");
  return (
    <Figures
      tiles={[
        { key: "width", label: w("tiles.width"), value: stalk && 2000 * stalk.radius_m, digits: 2, unit: "mm", note },
        {
          key: "grows",
          label: w("tiles.grows"),
          value: stalk && 60_000 * stalk.grows_m_s,
          digits: 1,
          unit: "mm/min",
          note,
        },
        {
          key: "inside",
          label: w("tiles.inside"),
          value: stalk && 1000 * stalk.inside_m_s,
          digits: 1,
          unit: "mm/s",
          note,
        },
        { key: "up", label: w("tiles.up"), value: stalk && stalk.up_s / 60, digits: 1, unit: "min", note },
        { key: "lighter", label: w("tiles.lighter"), value: shown.lighter_kg_m3, digits: 0, unit: "g/L" },
        {
          key: "every",
          label: w("tiles.every"),
          value: drop && drop.every_s,
          digits: 1,
          unit: "s",
          note: stalk && !drop ? w("no_drops") : note,
        },
      ]}
    />
  );
}

function ChemgardenPlay({ start, preview = false, paused = false }: { start: ChemgardenRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [setup, setSetup] = useState<Setup>(start);
  const shown = useMemo(() => figures(setup), [setup]);
  const [play, setPlay] = useState<Play>(() =>
    preview ? { t_s: PREVIEW.from * (shown.stalk?.up_s ?? 0), phase: 0.6 } : AT_START,
  );
  const [speed, setSpeed] = useState<Speed>(60);
  const status = useStatus(shown, play);
  const up_s = shown.stalk?.up_s ?? 0;

  useFrameLoop(running && (preview || play.t_s < up_s), (dt) => {
    setPlay((now) => (preview && now.t_s >= up_s ? AT_START : later(shown, now, dt, preview ? PREVIEW.speed : speed)));
  });

  /** Another liquid is another grain: its stalk begins anew. */
  const change = (next: Partial<Setup>) => {
    setSetup((now) => ({ ...now, ...next }));
    setPlay(AT_START);
  };

  // A check case's "Set it up": its flow and its liquid, a new grain.
  useCheckSetting("chemgarden", (setting) => {
    if (preview) return false;
    change({
      flow_ml_h: settingNumber(setting, "flow_ml_h", setup.flow_ml_h),
      copper_mol_l: settingNumber(setting, "copper_mol_l", setup.copper_mol_l),
    });
    return true;
  });

  const height_m = shown.stalk ? Math.min(DEPTH_M, shown.stalk.grows_m_s * play.t_s) : 0;
  const scene = <GardenView shown={shown} height_m={height_m} phase={play.phase} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.chemgarden.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton onClick={() => setPlay(AT_START)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} labelOf={(s) => p(`speeds.x${s}`)} />
          <div className="flex flex-wrap gap-2">
            {LIQUIDS.map(([key, copper_mol_l]) => (
              <Button key={key} size="sm" variant="secondary" onClick={() => change({ copper_mol_l })}>
                {p(`liquids.${key}`)}
              </Button>
            ))}
          </div>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2" data-no-dock>
            <StepsView />
            <figcaption className="text-center text-caption text-muted">{p("steps_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine room={ROOM}>{status}</StatusLine>
          <Controls setup={setup} onChange={change} />
          <GardenTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
