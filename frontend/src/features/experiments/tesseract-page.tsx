import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { TesseractRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/tesseract";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  LAMP,
  POSES,
  TILT_DEG,
  TURN_DEG,
  figures,
  type Light,
  type Pose,
  type Setup,
  type TesseractFigures,
} from "./simulate/tesseract";
import { SIDE } from "./stage";
import { TesseractComputed, TesseractModel, TesseractTrick } from "./tesseract-sections";
import { SheetView, ShadowView } from "./tesseract-views";
import { useExperimentsDefaults } from "./use-experiments";

/** The body turns so many degrees a second: once round in a quarter of a minute. */
const PACE_DEG_S = 24;
/** From where the shadow is seen at first, degrees round it, and how far one can walk round. */
const YAW = { start: 28, range: [0, 360] } as const;
/** The preview begins a little turned, so that a card at rest shows more than a cube in a cube. */
const PREVIEW_TURN = 24;
const FULL = 360;
/** A shadow smaller than this is told as flat: it would be written 0.00. */
const FLAT = 0.005;
/** So near to its highest or lowest place A counts as exactly over or under B. */
const UPRIGHT = 1e-9;
/** Two turns are the same if they differ by less, degrees. */
const SAME_DEG = 1e-6;
const POSE_NAMES = ["cell", "face", "edge", "corner"] as const satisfies readonly Pose[];

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));

/**
 * The shadow of a four-dimensional cube (`experiments.tesseract`): a cube with one direction more than ours turns under a lamp, and
 * its shadow, a solid of our space, turns inside out; from the browser port (`simulate/tesseract.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function TesseractPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.tesseract as TesseractRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="tesseract"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.tesseract.at.shadow")}</p>
          <p>{t("experiments.tesseract.at.here")}</p>
        </>
      }
      whatHappens={<TesseractModel />}
      computed={<TesseractComputed />}
      sweetSpot={<TesseractTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <TesseractCard start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The shadow turning inside out again and again, for the overview. */
export function TesseractPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.tesseract as TesseractRequest | undefined;
  return start ? <PreviewShadow start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewShadow({ start, paused }: { start: Setup; paused: boolean }) {
  const { running } = useRunning({ preview: true, paused });
  const [turn, setTurn] = useState(PREVIEW_TURN);
  useFrameLoop(running, (dt) => setTurn((before) => (before + dt * PACE_DEG_S) % FULL));
  return <ShadowView setup={{ ...start, turn_deg: turn }} yaw={YAW.start} />;
}

/** Which line tells how A and B stand to the light; its words are `experiments.tesseract.play.status.<key>`. */
function statusKey(setup: Setup, shown: TesseractFigures): string {
  const upright = 1 - Math.abs(shown.height_a) < UPRIGHT;
  if (setup.light === "sun") {
    if (Math.abs(shown.cell_a) < FLAT) return "sun_flat";
    return upright ? "sun_same" : "sun_apart";
  }
  if (Math.abs(shown.cell_a) < FLAT) return "flat_a";
  if (Math.abs(shown.cell_b) < FLAT) return "flat_b";
  if (upright) return shown.height_a > 0 ? "a_outside" : "b_outside";
  if (shown.cell_a > 0) return "a_front";
  return shown.cell_b > 0 ? "b_front" : "aside";
}

/** The pose the three turns are in, if they are in one. */
function poseOf(setup: Setup): Pose | null {
  const turns = [setup.turn_deg, setup.second_deg, setup.third_deg];
  return POSE_NAMES.find((name) => POSES[name].every((deg, i) => Math.abs(deg - turns[i]) < SAME_DEG)) ?? null;
}

/** The three turns, the lamp, the way round the shadow, and what follows from them. */
function Controls({
  setup,
  onSetup,
  yaw,
  onYaw,
  onHold,
  shown,
}: {
  setup: Setup;
  onSetup: (change: Partial<Setup>) => void;
  yaw: number;
  onYaw: (yaw: number) => void;
  /** The reader takes the first turn in hand. */
  onHold: () => void;
  shown: TesseractFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.tesseract.play.${key}`);
  const row = (key: "turn_deg" | "second_deg" | "third_deg", name: string, range: readonly [number, number]) => (
    <SliderField
      label={p(name)}
      unit="°"
      value={setup[key]}
      min={range[0]}
      max={range[1]}
      step={1}
      digits={1}
      hint={p(`${name}_hint`)}
      onChange={(v) => onSetup({ [key]: clamp(v, range) })}
    />
  );
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {t(`experiments.tesseract.play.status.${statusKey(setup, shown)}`, {
          a: formatNumber(Math.abs(shown.cell_a), 2, locale),
          b: formatNumber(Math.abs(shown.cell_b), 2, locale),
        })}
      </p>
      {/* The body stops as soon as its turn is taken in hand, or its next frame would write over a number being typed. */}
      <div onFocus={onHold}>{row("turn_deg", "turn", TURN_DEG)}</div>
      {row("second_deg", "second", TILT_DEG)}
      {row("third_deg", "third", TILT_DEG)}
      <SliderField
        label={p("lamp")}
        unit=""
        value={setup.lamp}
        min={LAMP[0]}
        max={LAMP[1]}
        step={0.1}
        digits={1}
        hint={p("lamp_hint")}
        disabled={setup.light === "sun"}
        onChange={(v) => onSetup({ lamp: clamp(v, LAMP) })}
      />
      <SliderField
        label={p("yaw")}
        unit="°"
        value={yaw}
        min={YAW.range[0]}
        max={YAW.range[1]}
        step={1}
        digits={0}
        hint={p("yaw_hint")}
        onChange={(v) => onYaw(clamp(v, YAW.range))}
      />
      <Figures
        tiles={[
          { key: "a", label: p("a_tile"), value: Math.abs(shown.cell_a), digits: 3, unit: "" },
          { key: "b", label: p("b_tile"), value: Math.abs(shown.cell_b), digits: 3, unit: "" },
          { key: "whole", label: p("whole_tile"), value: shown.whole, digits: 3, unit: "" },
          { key: "facing", label: p("facing_tile"), value: shown.facing, digits: 0, unit: "" },
        ]}
      />
    </>
  );
}

/** What stands under the lamp, and which light it is. */
function Choices({ setup, onSetup }: { setup: Setup; onSetup: (change: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.tesseract.play.${key}`);
  const pose = poseOf(setup);
  return (
    <>
      <ToggleGroup
        label={p("pose")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={pose ?? ""}
        onChange={(v: string) => {
          const name = POSE_NAMES.find((one) => one === v);
          if (!name) return;
          const [turn_deg, second_deg, third_deg] = POSES[name];
          onSetup({ turn_deg, second_deg, third_deg });
        }}
        options={POSE_NAMES.map((name) => ({ value: name, label: p(`poses.${name}`) }))}
      />
      <ToggleGroup
        label={p("light")}
        labelPlacement="above"
        size="sm"
        value={setup.light}
        onChange={(v: string) => onSetup({ light: v === "sun" ? "sun" : "lamp" })}
        options={(["lamp", "sun"] satisfies Light[]).map((light) => ({ value: light, label: p(`lights.${light}`) }))}
      />
    </>
  );
}

function TesseractCard({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.tesseract.play.${key}`);
  const [setup, setSetup] = useState<Setup>(start);
  const [yaw, setYaw] = useState<number>(YAW.start);
  const { running, setRunning } = useRunning({ initially: false });
  const shown = useMemo(() => figures(setup), [setup]);

  useFrameLoop(running, (dt) => setSetup((s) => ({ ...s, turn_deg: (s.turn_deg + dt * PACE_DEG_S) % FULL })));

  /** A change by hand; one of the turns stops the body first, or the next frame would write over it. */
  const change = (part: Partial<Setup>) => {
    if ("turn_deg" in part) setRunning(false);
    setSetup((s) => ({ ...s, ...part }));
  };

  useCheckSetting("tesseract", (setting) => {
    change({
      turn_deg: settingNumber(setting, "turn_deg", setup.turn_deg),
      second_deg: settingNumber(setting, "second_deg", setup.second_deg),
      third_deg: settingNumber(setting, "third_deg", setup.third_deg),
      lamp: settingNumber(setting, "lamp", setup.lamp),
      light: setting.light === "sun" ? "sun" : "lamp",
    });
    return true;
  });

  const flat = shown.flat_deg;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running}
            onRunningChange={setRunning}
            started={setup.turn_deg !== start.turn_deg}
            labels={{ start: p("start") }}
          />
          <Button
            size="sm"
            variant="secondary"
            disabled={flat === null}
            onClick={() => flat !== null && change({ turn_deg: flat })}
          >
            {p("flatten")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <Choices setup={setup} onSetup={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <ShadowView setup={setup} yaw={yaw} />
            <figcaption className="text-center text-caption text-muted">{p("caption_shadow")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <SheetView setup={setup} />
            <figcaption className="text-center text-caption text-muted">{p("caption_sheet")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Controls
            setup={setup}
            onSetup={change}
            yaw={yaw}
            onYaw={setYaw}
            onHold={() => setRunning(false)}
            shown={shown}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
