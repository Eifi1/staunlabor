import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Dices } from "lucide-react";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import type { GombocRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/gomboc";
import { ExhibitFrame } from "./exhibit-frame";
import { GombocComputed, GombocModel, GombocTrick } from "./gomboc-sections";
import { beside, lay, roll, type Stance } from "./gomboc-stance";
import { MapView, RimView, TableView } from "./gomboc-views";
import { useRunning } from "./play";
import { IconAction, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  DEPTH_LEAST,
  DEPTH_MOST,
  EGG_MOST,
  OVAL_MOST,
  RADIUS_MM,
  TURN_LEAST,
  TURN_MOST,
  WEIGHT_MOST,
  centreOff,
  dot,
  figures,
  heightMm,
  place,
  rests,
  type GombocFigures,
  type Rest,
  type Shape,
  type Vec,
} from "./simulate/gomboc";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** A shape with all that follows from it, worked out once. */
interface Made {
  shape: Shape;
  off: number;
  shown: GombocFigures;
  rests: Rest[];
}

/** Where the shape is, and the way its point of contact took over the skin. */
interface Lie {
  stance: Stance;
  way: readonly Vec[];
}

/** How far off the head it is laid, rad and z: on the head itself it would stay. Doubled where that is too flat. */
const NUDGE = { angle: 0.03, z: 0.02, most: 8 } as const;
/**
 * It lies still with the point of contact nearer to the plumb line than this, in mm, or than this share of the
 * height it has to fall. A length alone took a shape that is almost round for resting wherever it was laid.
 */
const STILL = { mm: 0.04, share: 0.012 } as const;
/** Points kept of the way, and the least step between two of them (the cosine of a degree). */
const WAY = { most: 800, step: Math.cos(Math.PI / 180) } as const;
/** The preview lays the solid down anew after so many seconds, on the next of these places. */
const PREVIEW_S = 9;
const PREVIEW_PLACES = [null, [2.0, 0.9], [4.6, -0.7]] as const;

const madeOf = (shape: Shape): Made => ({
  shape,
  off: centreOff(shape),
  shown: figures(shape),
  rests: rests(shape),
});

/** Whether it lies still; a disc without a weight does so anywhere. */
const stillOn = (made: Made, stance: Stance) =>
  made.shown.anywhere || beside(made.shape, stance, made.off) < Math.min(STILL.mm, STILL.share * made.shown.drop_mm);

/** Beside the highest place there is, just far enough for it to roll; a disc without a weight anywhere. */
function headOf(made: Made): Vec {
  const highs = made.rests.filter((r) => r.kind === "high");
  const head = highs.reduce<Rest | null>((best, r) => (best && best.height_mm >= r.height_mm ? best : r), null);
  if (!head) return place(0, 0);
  const off = (k: number) =>
    place(head.angle + k * NUDGE.angle, made.shape.figure === "slice" ? 0 : head.z + k * NUDGE.z);
  let k = 1;
  while (k < NUDGE.most && stillOn(made, lay(made.shape, off(k), made.off))) k *= 2;
  return off(k);
}

const laid = (made: Made, at: Vec): Lie => ({ stance: lay(made.shape, at, made.off), way: [at] });

function rolledOn(made: Made, lie: Lie, seconds: number): Lie {
  const stance = roll(made.shape, lie.stance, made.off, made.shown.drop_mm / RADIUS_MM, seconds);
  const last = lie.way[lie.way.length - 1];
  const way = dot(last, stance.at) < WAY.step ? [...lie.way.slice(-WAY.most), stance.at] : lie.way;
  return { stance, way };
}

const shapeOf = ({ figure, oval, egg, weight, turn, depth }: GombocRequest): Shape => ({
  figure,
  oval,
  egg,
  weight,
  turn,
  depth,
});

/** The shape a check case asks for, over the reader's. */
function shapeFrom(current: Shape, setting: CheckSetting): Shape {
  const n = (key: string, fallback: number) => settingNumber(setting, key, fallback);
  return {
    figure: setting.figure === "slice" ? "slice" : setting.figure === "body" ? "body" : current.figure,
    oval: n("oval", current.oval),
    egg: n("egg", current.egg),
    weight: n("weight", current.weight),
    turn: n("turn", current.turn),
    depth: n("depth", current.depth),
  };
}

/**
 * The body that always gets up (`experiments.gomboc`): a flat slice, which finds two ways
 * to lie at least, and a solid, which finds one, both rolling on a table from the browser
 * port (`simulate/gomboc.ts`, held to the engine by `simulate.test.ts`). No route: the
 * start comes with the defaults.
 */
export function GombocPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.gomboc as GombocRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="gomboc"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.gomboc.at.body")}</p>
          <p>{t("experiments.gomboc.at.toy")}</p>
          <p>{t("experiments.gomboc.at.found")}</p>
        </>
      }
      whatHappens={<GombocModel />}
      computed={<GombocComputed />}
      sweetSpot={<GombocTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <GombocPlay start={shapeOf(start)} />
      )}
    </ExhibitFrame>
  );
}

/** The solid laid down again and again, for the overview. */
export function GombocPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.gomboc as GombocRequest | undefined;
  return start ? <GombocPlay start={shapeOf(start)} preview paused={paused} /> : <PreviewPending />;
}

/** How many ways the shape can lie, then what it is doing now. */
function StatusLine({ made, still, stance }: { made: Made; still: boolean; stance: Stance }) {
  const { t } = useTranslation();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.gomboc.play.status.${key}`, o);
  const { shape, shown } = made;
  const counts = { lows: String(shown.lows), highs: String(shown.highs), saddles: String(shown.saddles) };
  const many = shown.lows === 1 ? "one" : "many";
  const weighted = shape.figure === "slice" && shape.weight > 0 ? "_weighted" : "";
  // On a tipping point or a saddle, within eight degrees: a low may lie as near, so the nearest rest decides.
  const close = (r: Rest) => dot(place(r.angle, r.z), stance.at);
  const near = made.rests.reduce<Rest | null>((best, r) => (best && close(best) >= close(r) ? best : r), null);
  const balanced = near && near.kind !== "low" && close(near) > 0.99;
  const now = !near ? null : !still ? "rolling" : balanced ? "balanced" : "lying";
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {shown.anywhere ? s("anywhere") : s(`${shape.figure}${weighted}_${many}`, counts)} {now && s(now)}
    </p>
  );
}

interface ShapeControls {
  shape: Shape;
  onShape: (next: Partial<Shape>) => void;
}

/** What shapes the slice, or the solid. */
function ShapeSliders({ shape, onShape }: ShapeControls) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.gomboc.play.${key}`);
  /** A share as a slider in per cent; the bounds are the engine's, which a rounding must not pass. */
  const share = (
    key: "oval" | "egg" | "weight" | "depth",
    low: number,
    high: number,
    step: number,
    marks?: number[],
  ) => (
    <SliderField
      key={key}
      label={p(key)}
      unit="%"
      value={shape[key] * 100}
      min={low * 100}
      max={high * 100}
      step={step}
      digits={step < 1 ? 1 : 0}
      marks={marks}
      hint={p(`${key}_hint`)}
      onChange={(v) => onShape({ [key]: Math.min(high, Math.max(low, v / 100)) })}
    />
  );
  if (shape.figure === "slice") {
    return (
      <>
        {share("oval", 0, OVAL_MOST, 0.5)}
        {share("egg", 0, EGG_MOST, 0.5)}
        {share("weight", 0, WEIGHT_MOST, 1)}
      </>
    );
  }
  return (
    <>
      <SliderField
        label={p("turn")}
        unit=""
        value={shape.turn}
        min={TURN_LEAST}
        max={TURN_MOST}
        step={0.01}
        digits={2}
        marks={[1]}
        hint={p("turn_hint")}
        onChange={(v) => onShape({ turn: Math.min(TURN_MOST, Math.max(TURN_LEAST, v)) })}
      />
      {share("depth", DEPTH_LEAST, DEPTH_MOST, 1)}
    </>
  );
}

function ShapeFigures({ made, stance }: { made: Made; stance: Stance }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.gomboc.play.${key}`);
  const { shape, shown, off } = made;
  const body = shape.figure === "body";
  return (
    <Figures
      tiles={[
        { key: "lows", label: p("lows"), value: shown.anywhere ? null : shown.lows, digits: 0 },
        { key: "highs", label: p("highs"), value: shown.anywhere ? null : shown.highs, digits: 0 },
        ...(body ? [{ key: "saddles", label: p("saddles"), value: shown.saddles, digits: 0 }] : []),
        { key: "height", label: p("height"), value: heightMm(shape, stance.at, off), digits: 1, unit: "mm" },
        { key: "lowest", label: p("lowest"), value: shown.lowest_mm, digits: 1, unit: "mm" },
        { key: "highest", label: p("highest"), value: shown.highest_mm, digits: 1, unit: "mm" },
        // Without the sign: the centre's side is seen, not told. A whole turn leaves a rounding's −0.
        { key: "off", label: p("off"), value: Math.abs(shown.off_mm), digits: 2, unit: "mm" },
        ...(body ? [{ key: "push", label: p("push"), value: shown.push * RADIUS_MM, digits: 2, unit: "mm" }] : []),
      ]}
    />
  );
}

function GombocPlay({ start, preview = false, paused = false }: { start: Shape } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [shape, setShape] = useState(start);
  const made = useMemo(() => madeOf(shape), [shape]);
  const [lie, setLie] = useState<Lie>(() => laid(made, headOf(made)));
  const [round, setRound] = useState({ t: 0, k: 0 });
  const still = stillOn(made, lie.stance);

  useFrameLoop(running && (preview || !still), (dt) => {
    if (preview && round.t + dt > PREVIEW_S) {
      const k = (round.k + 1) % PREVIEW_PLACES.length;
      const next = PREVIEW_PLACES[k];
      setRound({ t: 0, k });
      setLie(laid(made, next ? place(next[0], next[1]) : headOf(made)));
      return;
    }
    if (preview) setRound({ t: round.t + dt, k: round.k });
    if (!still) setLie(rolledOn(made, lie, Math.min(dt, 0.05)));
  });

  const scene = <TableView shape={shape} off={made.off} shown={made.shown} stance={lie.stance} />;
  /** Laid down, it rolls: the reader asked to see it. */
  const put = (next: Made, at: Vec) => {
    setLie(laid(next, at));
    setRunning(true);
  };
  /** Another shape lies on the same point; a slice only on its rim, another figure on its head. */
  const change = (next: Shape, onHead = false) => {
    const now = madeOf(next);
    setShape(next);
    setLie(laid(now, onHead || next.figure !== shape.figure ? headOf(now) : lie.stance.at));
  };

  // A check case's "Set it up": its shape, laid on its head.
  useCheckSetting("gomboc", (setting) => {
    if (preview) return false;
    change(shapeFrom(shape, setting), true);
    return true;
  });
  if (preview) return scene;

  const p = (key: string) => t(`experiments.gomboc.play.${key}`);
  const anyhow = () =>
    place(2 * Math.PI * Math.random(), shape.figure === "slice" ? 0 : Math.min(0.99, 2 * Math.random() - 1));
  const chart = {
    shape,
    off: made.off,
    shown: made.shown,
    rests: made.rests,
    way: [...lie.way, lie.stance.at],
    onLay: (at: Vec) => put(made, at),
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <IconAction icon={Dices} label={p("anyhow")} onClick={() => put(made, anyhow())} />
          <Button variant="secondary" size="sm" onClick={() => put(made, headOf(made))}>
            {p("head")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("figure")}
            labelPlacement="above"
            size="sm"
            value={shape.figure}
            onChange={(v: Shape["figure"]) => change({ ...shape, figure: v })}
            options={[
              { value: "body", label: p("figure_body") },
              { value: "slice", label: p("figure_slice") },
            ]}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p(`caption_${shape.figure}`)}</figcaption>
          </figure>
          <figure className="space-y-2">
            {shape.figure === "body" ? <MapView {...chart} /> : <RimView {...chart} />}
            <figcaption className="text-center text-caption text-muted">
              {t(`experiments.gomboc.chart.caption_${shape.figure}`)}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <ShapeSliders shape={shape} onShape={(next) => change({ ...shape, ...next })} />
          <StatusLine made={made} still={still} stance={lie.stance} />
          <ShapeFigures made={made} stance={lie.stance} />
        </div>
      </div>
    </WidgetCard>
  );
}
