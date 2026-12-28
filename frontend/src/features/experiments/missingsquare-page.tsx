import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import type { MissingsquareRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/missingsquare";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld } from "./held";
import { MissingsquareComputed, MissingsquareModel, MissingsquareTrick } from "./missingsquare-sections";
import { EdgeView, PiecesView } from "./missingsquare-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, SIZES, WIDTH_CM, type PuzzleFigures, type Setup } from "./simulate/missingsquare";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How long the pieces take from one layout to the other, s. */
const MOVE_S = 2.5;
/** How long the preview shows each layout before the pieces go back, s. */
const REST_S = 2;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  return {
    size: settingNumber(setting, "size", current.size),
    width_cm: settingNumber(setting, "width_cm", current.width_cm),
    laid: setting.laid === "gap" ? "gap" : "full",
  };
}

/**
 * Four pieces and a hole (`experiments.missingsquare`): Curry's triangle, laid one way and the other, from the browser port
 * (`simulate/missingsquare.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function MissingsquarePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.missingsquare as MissingsquareRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="missingsquare"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.missingsquare.at.task")}</p>
          <p>{t("experiments.missingsquare.at.page")}</p>
        </>
      }
      whatHappens={<MissingsquareModel />}
      computed={<MissingsquareComputed />}
      sweetSpot={<MissingsquareTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <MissingsquarePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The pieces going from one layout to the other and back, for the overview. */
export function MissingsquarePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.missingsquare as MissingsquareRequest | undefined;
  return start ? <MissingsquarePlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** Which of the page's sentences fits: before, on the way, or with the hole. */
function phaseOf(moved: number): string {
  if (moved === 0) return "full";
  return moved === 1 ? "gap" : "moving";
}

/** The areas and the strip: they give the answer away, so they come with it. */
function AreaTiles({ shown }: { shown: PuzzleFigures }) {
  const { t } = useTranslation();
  const tile = (key: string, value: number, digits: number, unit?: string): Tile => ({
    key,
    label: t(`experiments.missingsquare.play.tiles.${key}`),
    value,
    digits,
    unit,
  });
  return (
    <Figures
      tiles={[
        tile("pieces", shown.pieces, 1),
        tile("triangle", shown.triangle, 1),
        tile("outline", shown.outline, 1),
        tile("strip", shown.strip_mm, 2, "mm"),
      ]}
    />
  );
}

interface ControlsProps {
  setup: Setup;
  moved: number;
  onSetup: (next: Partial<Setup>) => void;
  onMoved: (moved: number) => void;
  onHold: () => void;
}

/** How far the pieces are moved, and how wide the figure is on paper. */
function Controls({ setup, moved, onSetup, onMoved, onHold }: ControlsProps) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.missingsquare.play.${key}`);
  return (
    <>
      {/* The clock moves this slider, so a reader who types in its field stops it first. */}
      <div onFocusCapture={onHold}>
        <SliderField
          label={p("moved")}
          unit="%"
          value={100 * moved}
          min={0}
          max={100}
          step={1}
          digits={0}
          onChange={(v) => onMoved(clamp(Math.round(v), 0, 100) / 100)}
        />
      </div>
      <SliderField
        label={p("width")}
        unit="cm"
        value={setup.width_cm}
        min={WIDTH_CM[0]}
        max={WIDTH_CM[1]}
        step={1}
        digits={0}
        hint={p("width_hint")}
        onChange={(v) => onSetup({ width_cm: clamp(Math.round(v), WIDTH_CM[0], WIDTH_CM[1]) })}
      />
    </>
  );
}

/** The six figures to choose from, named by their sides. */
function useSizes() {
  return useMemo(
    () =>
      SIZES.map((size) => {
        const { wide, tall } = figures({ size, width_cm: WIDTH_CM[0], laid: "full" });
        return { value: String(size), label: `${wide} × ${tall}` };
      }),
    [],
  );
}

function MissingsquarePlay({ start, preview = false, paused = false }: { start: MissingsquareRequest } & PreviewMode) {
  const { t } = useTranslation();
  // The pieces wait: where the hole comes from is the question.
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  // The pieces' way from the first layout (0) to the other (1), which way they go, and how long the preview still rests, s.
  const [moved, setMoved] = useState(start.laid === "gap" ? 1 : 0);
  const [towards, setTowards] = useState<1 | -1>(1);
  const [rest, setRest] = useState(0);
  const held = useHeld();
  const sizes = useSizes();
  const shown = useMemo(() => figures({ ...setup, laid: moved === 1 ? "gap" : "full" }), [setup, moved]);

  /** Puts the pieces somewhere on their way; once the hole is seen, the answer is out. */
  const place = (next: number) => {
    setMoved(next);
    if (next === 1) held.show();
  };

  useFrameLoop(running, (dt) => {
    if (rest > 0) {
      setRest(rest - dt);
      return;
    }
    const next = clamp(moved + (towards * dt) / MOVE_S, 0, 1);
    place(next);
    // Only where they were going: a first frame of no length at all leaves them where they set out, and is no arrival.
    if (next !== (towards === 1 ? 1 : 0)) return;
    setTowards(next === 1 ? -1 : 1);
    if (preview) setRest(REST_S);
    else setRunning(false);
  });

  /** Runs on or stops; from either layout the pieces set out for the other. */
  const run = (on: boolean) => {
    if (on && moved === 0) setTowards(1);
    if (on && moved === 1) setTowards(-1);
    setRunning(on);
  };
  /** What the reader sets by hand stops the pieces, or the next frame would overwrite it. */
  const byHand = (next: number) => {
    setRunning(false);
    place(next);
  };
  const restart = () => {
    setTowards(1);
    setMoved(0);
  };

  // A check case's "Set it up": its figure, in its layout.
  useCheckSetting("missingsquare", (setting) => {
    if (preview) return false;
    const next = setupFrom(setup, setting);
    setSetup(next);
    byHand(next.laid === "gap" ? 1 : 0);
    return true;
  });

  const scene = <PiecesView shown={shown} moved={moved} />;
  if (preview) return scene;

  const p = (key: string, values: Record<string, string> = {}) => t(`experiments.missingsquare.play.${key}`, values);
  const counts = { squares: String(shown.squares.length), places: String(shown.places) };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={moved > 0} onRunningChange={run} />
          <RestartButton onClick={restart} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("size")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={String(setup.size)}
            onChange={(size: string) => setSetup({ ...setup, size: Number(size) })}
            options={sizes}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <HeldAnswer held={held}>
            <p className="text-sm">{p("answer")}</p>
            <figure className="space-y-2" data-no-dock>
              <EdgeView shown={shown} />
              <figcaption className="text-center text-caption text-muted">{p("edge_caption")}</figcaption>
            </figure>
          </HeldAnswer>
        </div>
        <div className={SIDE.column}>
          <StatusLine>{p(`status.${phaseOf(moved)}`, counts)}</StatusLine>
          <Controls
            setup={setup}
            moved={moved}
            onSetup={(next) => setSetup({ ...setup, ...next })}
            onMoved={byHand}
            onHold={() => setRunning(false)}
          />
          {held.shown && <AreaTiles shown={shown} />}
        </div>
      </div>
    </WidgetCard>
  );
}
