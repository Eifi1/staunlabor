import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/edgedetect";
import { EdgedetectComputed, EdgedetectModel, EdgedetectTrick } from "./edgedetect-sections";
import { GridView, type Scene } from "./edgedetect-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  KERNELS,
  MOST_DIVISOR,
  MOST_NOISE,
  MOST_WEIGHT,
  SIZES,
  drawn,
  figures,
  filtered,
  picture,
  type EdgedetectFigures,
  type KernelName,
  type PictureName,
  type Setup,
} from "./simulate/edgedetect";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** While it runs, the grid moves on by a pixel every so many seconds: slowly enough to read the numbers' change. */
const STEP_S = 0.4;
const PICTURES = Object.keys(SIZES) as PictureName[];
const KERNEL_NAMES = Object.keys(KERNELS) as KernelName[];
/** The pixel looked at first in every picture: one at an edge. */
const PLACES: Readonly<Record<PictureName, readonly [number, number]>> = {
  house: [10, 22],
  disc: [4, 12],
  sharp: [3, 2],
  soft: [3, 2],
};

const whole = (value: number, low: number, high: number) => Math.min(high, Math.max(low, Math.round(value)));
/** The grid as it is chosen by name, or none if its numbers are the reader's own. */
const nameOf = ({ weights, divisor }: Setup) =>
  KERNEL_NAMES.find((name) => KERNELS[name][1] === divisor && KERNELS[name][0].every((w, n) => w === weights[n]));
const withKernel = (setup: Setup, name: KernelName): Setup => ({
  ...setup,
  weights: [...KERNELS[name][0]],
  divisor: KERNELS[name][1],
});

/** The next pixel, row by row, from the last one back to the first. */
function onward(setup: Setup): Setup {
  const [width, height] = SIZES[setup.picture];
  const next = (setup.y * width + setup.x + 1) % (width * height);
  return { ...setup, x: next % width, y: Math.floor(next / width) };
}

/** Everything the drawing needs. The whole picture's answers change with the picture and the grid, not with the pixel looked at. */
function useScene(setup: Setup): Scene {
  const { picture: name, noise, weights, divisor } = setup;
  const image = useMemo(() => picture(name, noise), [name, noise]);
  const answers = useMemo(
    () => ({ ...image, greys: filtered(image, weights, divisor).map((value) => drawn(value, weights)) }),
    [image, weights, divisor],
  );
  return { setup, image, answers, shown: figures(setup, image) };
}

/** Moves the grid on while it runs. */
function useWalk(running: boolean, onStep: () => void) {
  const waited = useRef(0);
  useFrameLoop(running, (dt) => {
    waited.current += dt;
    if (waited.current < STEP_S) return;
    waited.current = 0;
    onStep();
  });
}

/**
 * Nine numbers draw the outlines (`experiments.edgedetect`): a grid of 3 × 3 numbers over a small grey picture, the reckoning at one
 * pixel and the answer at every pixel, from the browser port (`simulate/edgedetect.ts`, held to the engine by `simulate.test.ts`). No
 * route: the start comes with the defaults. Nothing stored or sent.
 */
export function EdgedetectPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.edgedetect;
  return (
    <ExhibitFrame
      exhibit="edgedetect"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.edgedetect.at.pixels")}</p>
          <p>{t("experiments.edgedetect.at.grid")}</p>
        </>
      }
      whatHappens={<EdgedetectModel />}
      computed={<EdgedetectComputed />}
      sweetSpot={<EdgedetectTrick />}
    >
      {start ? <EdgedetectPlay start={start} /> : <BuildPending pending={defaults.isPending} error={defaults.error} />}
    </ExhibitFrame>
  );
}

function EdgedetectPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.edgedetect.play.${key}`);
  const { running, setRunning } = useRunning({ initially: false });
  const [setup, setSetup] = useState(start);
  const [own, setOwn] = useState(false);
  const [moved, setMoved] = useState(false);
  const scene = useScene(setup);
  useWalk(running, () => {
    setMoved(true);
    setSetup(onward);
  });

  /** A pixel chosen by hand stops the walk, or its next step would leave it. */
  const look = (x: number, y: number) => {
    setRunning(false);
    setSetup((was) => ({ ...was, x, y }));
  };
  const open = (name: PictureName) => {
    const [x, y] = PLACES[name];
    setSetup((was) => ({ ...was, picture: name, x, y }));
  };

  useCheckSetting("edgedetect", (setting) => {
    const name = PICTURES.find((one) => one === setting.picture) ?? "house";
    const next: Setup = {
      picture: name,
      noise: 0,
      weights: String(setting.weights).split(" ").map(Number),
      divisor: settingNumber(setting, "divisor", 1),
      x: settingNumber(setting, "x", 0),
      y: settingNumber(setting, "y", 0),
    };
    setRunning(false);
    setOwn(nameOf(next) === undefined);
    setSetup(next);
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={<RunPauseButton running={running} started={moved} onRunningChange={setRunning} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("kernel")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={own ? "own" : (nameOf(setup) ?? "own")}
            onChange={(v: string) => {
              const name = KERNEL_NAMES.find((one) => one === v);
              setOwn(!name);
              if (name) setSetup((was) => withKernel(was, name));
            }}
            options={[...KERNEL_NAMES, "own"].map((name) => ({
              value: name,
              label: t(`experiments.edgedetect.kernels.${name}`),
            }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <GridView scene={scene} onPick={look} />
            <figcaption className="text-center text-caption text-muted">
              {p(scene.shown.balance === 0 ? "caption_change" : "caption_tone")}
            </figcaption>
          </figure>
          <Status setup={setup} shown={scene.shown} />
        </div>
        <div className={SIDE.column}>
          {own && <OwnGrid setup={setup} onChange={(some) => setSetup((was) => ({ ...was, ...some }))} />}
          <PictureControls
            setup={setup}
            onPicture={open}
            onNoise={(noise) => setSetup((was) => ({ ...was, noise }))}
            onLook={look}
            onTouch={() => setRunning(false)}
          />
          <Tiles shown={scene.shown} />
        </div>
      </div>
    </WidgetCard>
  );
}

/** The line under the drawing: what the weights' sum means, and what comes out at the pixel looked at. */
function Status({ setup, shown }: { setup: Setup; shown: EdgedetectFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const values: Record<string, string> = {
    answer: formatNumber(shown.answer, 1, locale),
    sum: formatNumber(shown.balance, 2, locale),
    from: formatNumber(shown.patch[4], 0, locale),
    to: formatNumber(shown.drawn, 0, locale),
  };
  const lone = setup.weights.every((w, n) => n === 4 || w === 0);
  // As small as this an answer is written 0.0.
  const difference = Math.abs(shown.answer) < 0.05 ? "cancel" : "change";
  const tone = shown.balance === 1 ? (lone ? "copy" : "keep") : "alter";
  return (
    <StatusLine>{t(`experiments.edgedetect.status.${shown.balance === 0 ? difference : tone}`, values)}</StatusLine>
  );
}

/** The reader's own nine numbers: one is chosen on the grid and set with the slider. */
function OwnGrid({ setup, onChange }: { setup: Setup; onChange: (some: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.edgedetect.play.${key}`);
  const [cell, setCell] = useState(4);
  return (
    <div className="space-y-4">
      <div className="mx-auto grid w-40 grid-cols-3 gap-1" role="group" aria-label={p("own_grid")}>
        {setup.weights.map((w, n) => {
          const number = formatNumber(w, 0, locale);
          const place: Record<string, string> = {
            row: String(Math.floor(n / 3) + 1),
            column: String((n % 3) + 1),
            weight: number,
          };
          return (
            <Button
              key={n}
              size="sm"
              variant={n === cell ? "accent" : "secondary"}
              aria-pressed={n === cell}
              aria-label={t("experiments.edgedetect.play.cell", place)}
              onClick={() => setCell(n)}
            >
              {number}
            </Button>
          );
        })}
      </div>
      <SliderField
        label={p("weight")}
        unit=""
        value={setup.weights[cell]}
        min={-MOST_WEIGHT}
        max={MOST_WEIGHT}
        step={1}
        digits={0}
        hint={p("weight_hint")}
        onChange={(v) =>
          onChange({ weights: setup.weights.map((w, n) => (n === cell ? whole(v, -MOST_WEIGHT, MOST_WEIGHT) : w)) })
        }
      />
      <SliderField
        label={p("divisor")}
        unit=""
        value={setup.divisor}
        min={1}
        max={MOST_DIVISOR}
        step={1}
        digits={0}
        onChange={(v) => onChange({ divisor: whole(v, 1, MOST_DIVISOR) })}
      />
    </div>
  );
}

/** Which picture, how noisy, and the pixel looked at. */
function PictureControls({
  setup,
  onPicture,
  onNoise,
  onLook,
  onTouch,
}: {
  setup: Setup;
  onPicture: (name: PictureName) => void;
  onNoise: (noise: number) => void;
  onLook: (x: number, y: number) => void;
  onTouch: () => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.edgedetect.play.${key}`);
  const [width, height] = SIZES[setup.picture];
  return (
    <>
      <ToggleGroup
        label={p("picture")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.picture}
        onChange={(v: string) => onPicture(PICTURES.find((name) => name === v) ?? setup.picture)}
        options={PICTURES.map((name) => ({ value: name, label: t(`experiments.edgedetect.pictures.${name}`) }))}
      />
      <SliderField
        label={p("noise")}
        unit=""
        value={setup.noise}
        min={0}
        max={MOST_NOISE}
        step={1}
        digits={0}
        hint={p("noise_hint")}
        onChange={(v) => onNoise(Math.min(MOST_NOISE, Math.max(0, v)))}
      />
      {/* The walk would overwrite a number being typed. */}
      <div className="space-y-4" onFocusCapture={onTouch}>
        <SliderField
          label={p("column")}
          unit=""
          value={setup.x + 1}
          min={1}
          max={width}
          step={1}
          digits={0}
          onChange={(v) => onLook(whole(v, 1, width) - 1, setup.y)}
        />
        <SliderField
          label={p("row")}
          unit=""
          value={setup.y + 1}
          min={1}
          max={height}
          step={1}
          digits={0}
          onChange={(v) => onLook(setup.x, whole(v, 1, height) - 1)}
        />
      </div>
    </>
  );
}

function Tiles({ shown }: { shown: EdgedetectFigures }) {
  const { t } = useTranslation();
  const f = (key: string) => t(`experiments.edgedetect.figures.${key}`);
  return (
    <Figures
      tiles={[
        { key: "answer", label: f("answer"), value: shown.answer, digits: 1 },
        { key: "strength", label: f("strength"), value: shown.edge.strength, digits: 1 },
        { key: "balance", label: f("balance"), value: shown.balance, digits: 2 },
        { key: "gain", label: f("gain"), value: shown.gain, digits: 2 },
      ]}
    />
  );
}

/** The house and its outlines, the grid walking along the roof, for the overview. */
export function EdgedetectPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.edgedetect;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Setup; paused?: boolean }) {
  const { running } = useRunning({ preview: true, paused });
  const [setup, setSetup] = useState(() => withKernel({ ...start, x: 13, y: 10 }, "outline"));
  useWalk(running, () => setSetup(onward));
  return <GridView scene={useScene(setup)} />;
}
