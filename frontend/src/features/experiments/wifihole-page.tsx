import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { WifiholeRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/wifihole";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  APART_CM,
  deadShare,
  figures,
  levelLine,
  levelMap,
  LOSS_DB,
  PATCH_CM,
  type Band,
  type Material,
  type Setup,
  type Walls,
  type WifiholeFigures,
} from "./simulate/wifihole";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { WifiholeComputed, WifiholeModel, WifiholeTrick } from "./wifihole-sections";
import { LevelChart, PatchLegend, PatchView, RoomView } from "./wifihole-views";

/** How fast the phone is pushed along the line, cm a second. */
const PUSH_CM_S = 4;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.wifihole.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/** The patch's map, worked out anew only where something else than the phone's place changes. */
function useLevels(setup: Setup): number[][] {
  const { band, walls, material, antennas, apart_cm, loss_db } = setup;
  return useMemo(
    () => levelMap({ band, walls, material, antennas, apart_cm, loss_db, x_cm: 0, y_cm: 0 }),
    [band, walls, material, antennas, apart_cm, loss_db],
  );
}

/**
 * The dead spot in the room (`experiments.wifihole`): a phone pushed over a patch of a room in which a router's wave and its
 * reflections add up or cancel, from the browser port (`simulate/wifihole.ts`, held to the engine by `simulate.test.ts`). No
 * route: the start comes with the defaults.
 */
export function WifiholePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.wifihole as WifiholeRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="wifihole"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.wifihole.at.room")}</p>
          <p>{t("experiments.wifihole.at.push")}</p>
        </>
      }
      whatHappens={<WifiholeModel />}
      computed={<WifiholeComputed />}
      sweetSpot={<WifiholeTrick start={start ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <WifiholePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The phone pushed to and fro over the patch, for the overview. */
export function WifiholePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.wifihole as WifiholeRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((was) => was + dt));
  const levels = useLevels(start);
  const wide = PATCH_CM[0];
  const way = (start.x_cm + clock * PUSH_CM_S) % (2 * wide);
  const setup = { ...start, x_cm: way > wide ? 2 * wide - way : way };
  return <PatchView setup={setup} levels={levels} halfCm={figures(setup).wavelength_cm / 2} />;
}

/** The setup a check case asks for, over the reader's. */
function setupFrom(was: Setup, setting: CheckSetting): Setup {
  const n = (key: "apart_cm" | "loss_db" | "x_cm" | "y_cm") => settingNumber(setting, key, was[key]);
  const { band, walls, material } = setting;
  return {
    band: band === "2.4" || band === "5" ? band : was.band,
    walls: walls === "none" || walls === "one" || walls === "all" ? walls : was.walls,
    material: material === "concrete" || material === "plasterboard" ? material : was.material,
    antennas: settingNumber(setting, "antennas", was.antennas),
    apart_cm: n("apart_cm"),
    loss_db: n("loss_db"),
    x_cm: n("x_cm"),
    y_cm: n("y_cm"),
  };
}

type Change = (change: Partial<Setup>) => void;

/** Which walls send something back and what they are of, the band, and the phone's antennas. */
function WifiholeChoices({ setup, onChange }: { setup: Setup; onChange: Change }) {
  const { p } = useWords();
  const common = { labelPlacement: "above", size: "sm", overflow: "wrap" } as const;
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        {...common}
        label={p("walls")}
        value={setup.walls}
        onChange={(walls: Walls) => onChange({ walls })}
        options={(["none", "one", "all"] as const).map((value) => ({ value, label: p(`walls_${value}`) }))}
      />
      <ToggleGroup
        {...common}
        label={p("material")}
        value={setup.material}
        onChange={(material: Material) => onChange({ material })}
        options={(["concrete", "plasterboard"] as const).map((value) => ({ value, label: p(value) }))}
      />
      <ToggleGroup
        {...common}
        label={p("band")}
        value={setup.band}
        onChange={(band: Band) => onChange({ band })}
        options={(["2.4", "5"] as const).map((value) => ({ value, label: p(value === "5" ? "band_5" : "band_24") }))}
      />
      <ToggleGroup
        {...common}
        label={p("antennas")}
        value={setup.antennas === 2 ? "two" : "one"}
        onChange={(v: string) => onChange({ antennas: v === "two" ? 2 : 1 })}
        options={["one", "two"].map((value) => ({ value, label: p(`antennas_${value}`) }))}
      />
    </div>
  );
}

/** Where the phone lies, how much is lost on the way, and how far apart two antennas sit. */
function WifiholeSliders({ setup, onChange }: { setup: Setup; onChange: Change }) {
  const { p } = useWords();
  const across = [0, PATCH_CM[0]] as const;
  const up = [0, PATCH_CM[1]] as const;
  return (
    <>
      <SliderField
        label={p("x")}
        unit="cm"
        value={setup.x_cm}
        min={across[0]}
        max={across[1]}
        step={0.5}
        digits={1}
        hint={p("x_hint")}
        onChange={(v) => onChange({ x_cm: clamp(v, across) })}
      />
      <SliderField
        label={p("y")}
        unit="cm"
        value={setup.y_cm}
        min={up[0]}
        max={up[1]}
        step={0.5}
        digits={1}
        onChange={(v) => onChange({ y_cm: clamp(v, up) })}
      />
      <SliderField
        label={p("loss")}
        unit="dB"
        value={setup.loss_db}
        min={LOSS_DB[0]}
        max={LOSS_DB[1]}
        step={1}
        digits={0}
        marks={[45]}
        hint={p("loss_hint")}
        onChange={(v) => onChange({ loss_db: clamp(v, LOSS_DB) })}
      />
      {setup.antennas === 2 && (
        <SliderField
          label={p("apart")}
          unit="cm"
          value={setup.apart_cm}
          min={APART_CM[0]}
          max={APART_CM[1]}
          step={0.5}
          digits={1}
          hint={p("apart_hint")}
          onChange={(v) => onChange({ apart_cm: clamp(v, APART_CM) })}
        />
      )}
    </>
  );
}

/** Which of the status lines holds: connected, back again to the left or right, or nowhere on the line. */
function statusKind(shown: WifiholeFigures): "holds" | "left" | "right" | "nowhere" {
  if (shown.holds) return "holds";
  if (shown.back_cm === null) return "nowhere";
  return shown.back_cm < 0 ? "left" : "right";
}

function WifiholeTiles({ shown, dead }: { shown: WifiholeFigures; dead: number }) {
  const { p } = useWords();
  return (
    <Figures
      tiles={[
        { key: "level", label: p("level_tile"), value: shown.level_dbm, digits: 1, unit: "dBm" },
        { key: "alone", label: p("alone_tile"), value: shown.alone_dbm, digits: 1, unit: "dBm" },
        ...(shown.second_dbm === null
          ? []
          : [
              { key: "first", label: p("first_tile"), value: shown.first_dbm, digits: 1, unit: "dBm" },
              { key: "second", label: p("second_tile"), value: shown.second_dbm, digits: 1, unit: "dBm" },
            ]),
        { key: "dead", label: p("dead_tile"), value: 100 * dead, digits: 0, unit: "%" },
        { key: "dips", label: p("dips_tile"), value: shown.dips_cm, digits: 1, unit: "cm" },
        { key: "wavelength", label: p("wavelength_tile"), value: shown.wavelength_cm, digits: 1, unit: "cm" },
        { key: "wall", label: p("wall_tile"), value: 100 * shown.wall_share, digits: 0, unit: "%" },
      ]}
    />
  );
}

function WifiholePlay({ start }: { start: Setup }) {
  const { p, n } = useWords();
  // The phone lies in the dead spot until the reader moves it.
  const { running, setRunning } = useRunning({ initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  const [moved, setMoved] = useState(false);
  const levels = useLevels(setup);
  const dead = useMemo(() => deadShare(levels), [levels]);
  const line = useMemo(() => levelLine(setup), [setup]);
  const shown = figures(setup);
  const wide = PATCH_CM[0];

  useFrameLoop(running, (dt) => {
    const next = setup.x_cm + dt * PUSH_CM_S;
    setSetup({ ...setup, x_cm: Math.min(next, wide) });
    if (next >= wide) setRunning(false);
  });

  const change: Change = (next) => setSetup((was) => ({ ...was, ...next }));

  // A check case's "Set it up": its walls and band, the phone at its place, lying still.
  useCheckSetting("wifihole", (setting) => {
    setRunning(false);
    setSetup(setupFrom(setup, setting));
    return true;
  });

  /** Pushes the phone to the right; from the right end it starts over on the left. */
  const run = (on: boolean) => {
    if (on && setup.x_cm >= wide) change({ x_cm: 0 });
    if (on) setMoved(true);
    setRunning(on);
  };
  const restart = () => {
    setMoved(false);
    change({ x_cm: start.x_cm, y_cm: start.y_cm });
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={moved && setup.x_cm < wide} onRunningChange={run} />
          <RestartButton onClick={restart} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <WifiholeChoices setup={setup} onChange={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <PatchView
              setup={setup}
              levels={levels}
              halfCm={shown.wavelength_cm / 2}
              onPlace={(x_cm, y_cm) => {
                setRunning(false);
                change({ x_cm, y_cm });
              }}
            />
            <figcaption className="space-y-1 text-center text-caption text-muted">
              <PatchLegend />
              <p>{p("patch_caption")}</p>
            </figcaption>
          </figure>
          <figure className="space-y-1">
            <LevelChart line={line} xCm={setup.x_cm} level={shown.level_dbm} />
            <figcaption className="text-center text-caption text-muted">{p("line_caption")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <RoomView setup={setup} />
            <figcaption className="text-center text-caption text-muted">{p("room_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine>
            {p(`status.${statusKind(shown)}`, {
              level: n(shown.level_dbm, 1),
              way: n(Math.max(0.1, Math.abs(shown.back_cm ?? 0)), 1),
            })}
          </StatusLine>
          <WifiholeSliders setup={setup} onChange={change} />
          <WifiholeTiles shown={shown} dead={dead} />
        </div>
      </div>
    </WidgetCard>
  );
}
