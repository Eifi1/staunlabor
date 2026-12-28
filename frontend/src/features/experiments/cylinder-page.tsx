import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { CylinderRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CylinderComputed, CylinderModel, CylinderTrick } from "./cylinder-sections";
import { PlanView, SeenView, seenHalf } from "./cylinder-views";
import { CHECKS } from "./checks/cylinder";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  SHAPES,
  figures,
  view,
  type CylinderFigures,
  type CylinderView,
  type Shape,
  type Wire,
} from "./simulate/cylinder";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.cylinder",
  widest: {
    "play.neither": { front: "00.0", back: "00.0" },
  },
};

/** The sliders' ends: the widths in cm, the eye points in m, how far up in degrees. */
const WIDTH_CM = { lowest: 10, highest: 40 } as const;
const EYE = { lowest: 0.5, highest: 3 } as const;
const MOST_UP_DEG = 45;
/** How fast the reader walks round, degrees a second: once round in 12 s. */
const WALK_DEG_S = 30;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** An angle round brought into −180° to 180°. */
const wrap = (deg: number) => ((((deg + 180) % 360) + 360) % 360) - 180;

type Translate = (key: string, values?: Record<string, string>) => string;

/** The wire alone, without where it is seen from. */
const wireOf = (s: CylinderRequest): Wire => ({
  front: s.front,
  back: s.back,
  front_m: s.front_m,
  back_m: s.back_m,
  eye_m: s.eye_m,
});

/** A shape a check case names, or the reader's. */
const shapeOr = (value: number | string | undefined, current: Shape): Shape =>
  typeof value === "string" && (SHAPES as readonly string[]).includes(value) ? (value as Shape) : current;

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: CylinderRequest, setting: CheckSetting): CylinderRequest {
  const n = (key: keyof CylinderRequest) => settingNumber(setting, key, current[key] as number);
  return {
    front: shapeOr(setting.front, current.front),
    back: shapeOr(setting.back, current.back),
    front_m: n("front_m"),
    back_m: n("back_m"),
    eye_m: n("eye_m"),
    around_deg: n("around_deg"),
    up_deg: n("up_deg"),
  };
}

/** What the status line says: which outline the reader sees, or how far the picture is from each. */
function statusOf(t: Translate, locale: string, seen: CylinderView): string {
  if (seen.looks !== null) return t(`experiments.cylinder.play.seen.${seen.looks}`);
  return t("experiments.cylinder.play.neither", {
    front: formatNumber(100 * seen.front_miss_m, 1, locale),
    back: formatNumber(100 * seen.back_miss_m, 1, locale),
  });
}

/**
 * One wire, two shapes (`experiments.cylinder`): a wire bent where the front
 * eye's lines of sight through one outline meet the back eye's through another,
 * seen from anywhere round it, from the browser port (`simulate/cylinder.ts`,
 * held to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults. Nothing is held back: "Side" shows the wire's depth, the page's
 * answer (the rule of 2026-12-15).
 */
export function CylinderPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.cylinder as CylinderRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<CylinderRequest | null>(null);
  const setup = chosen ?? start;
  const key = setup ? JSON.stringify(wireOf(setup)) : "";
  const wire = useMemo(() => (key ? (JSON.parse(key) as Wire) : null), [key]);
  return (
    <ExhibitFrame
      exhibit="cylinder"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.cylinder.at.wire")}</p>
          <p>{t("experiments.cylinder.at.ends")}</p>
          <p>{t("experiments.cylinder.at.round")}</p>
        </>
      }
      whatHappens={<CylinderModel />}
      computed={<CylinderComputed />}
      sweetSpot={<CylinderTrick wire={wire} />}
    >
      {defaults.isPending || !setup || !wire ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <CylinderPlay setup={setup} wire={wire} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The reader walking round the page's wire, once in twelve seconds, for the overview. */
export function CylinderPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.cylinder as CylinderRequest | undefined;
  const wire = useMemo(() => (start ? wireOf(start) : null), [start]);
  return start && wire ? <CylinderPlay setup={start} wire={wire} preview paused={paused} /> : <PreviewPending />;
}

/** The two outlines, above the views. */
function CylinderChoices({ setup, onSetup }: { setup: CylinderRequest; onSetup: (next: CylinderRequest) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.cylinder.play.${key}`);
  const options = SHAPES.map((v) => ({ value: v, label: p(`shapes.${v}`) }));
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("front_shape")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.front}
        onChange={(v: Shape) => onSetup({ ...setup, front: v })}
        options={options}
      />
      <ToggleGroup
        label={p("back_shape")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.back}
        onChange={(v: Shape) => onSetup({ ...setup, back: v })}
        options={options}
      />
    </div>
  );
}

/** Where the reader looks from, the eye points and the widths; the status and the figures. */
function CylinderControls({
  setup,
  onSetup,
  shape,
  seen,
}: {
  setup: CylinderRequest;
  onSetup: (next: CylinderRequest) => void;
  shape: CylinderFigures;
  seen: CylinderView;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.cylinder.play.${key}`);
  const width = (key: "front_m" | "back_m") => (v: number) =>
    onSetup({ ...setup, [key]: clamp(v, WIDTH_CM.lowest, WIDTH_CM.highest) / 100 });
  return (
    <>
      <SliderField
        label={p("around")}
        unit="°"
        value={setup.around_deg}
        min={-180}
        max={180}
        step={0.5}
        digits={1}
        marks={[-90, 0, 90]}
        hint={p("around_hint")}
        onChange={(v) => onSetup({ ...setup, around_deg: clamp(v, -180, 180) })}
      />
      <SliderField
        label={p("up")}
        unit="°"
        value={setup.up_deg}
        min={-MOST_UP_DEG}
        max={MOST_UP_DEG}
        step={1}
        digits={0}
        marks={[0]}
        hint={p("up_hint")}
        onChange={(v) => onSetup({ ...setup, up_deg: clamp(v, -MOST_UP_DEG, MOST_UP_DEG) })}
      />
      <SliderField
        label={p("eye")}
        unit="m"
        value={setup.eye_m}
        min={EYE.lowest}
        max={EYE.highest}
        step={0.05}
        digits={2}
        marks={[1]}
        hint={p("eye_hint")}
        onChange={(v) => onSetup({ ...setup, eye_m: clamp(v, EYE.lowest, EYE.highest) })}
      />
      <SliderField
        label={p("front_width")}
        unit="cm"
        value={100 * setup.front_m}
        min={WIDTH_CM.lowest}
        max={WIDTH_CM.highest}
        step={1}
        digits={0}
        marks={[30]}
        onChange={width("front_m")}
      />
      <SliderField
        label={p("back_width")}
        unit="cm"
        value={100 * setup.back_m}
        min={WIDTH_CM.lowest}
        max={WIDTH_CM.highest}
        step={1}
        digits={0}
        marks={[30]}
        hint={p("width_hint")}
        onChange={width("back_m")}
      />
      <StatusLine room={ROOM}>{statusOf(t, locale, seen)}</StatusLine>
      <Figures
        tiles={[
          { key: "depth", label: p("depth"), value: 100 * shape.depth_m, digits: 1, unit: "cm" },
          { key: "length", label: p("length"), value: shape.length_m, digits: 2, unit: "m" },
          { key: "front_round", label: p("front_round"), value: shape.front_perimeter_m, digits: 2, unit: "m" },
          { key: "back_round", label: p("back_round"), value: shape.back_perimeter_m, digits: 2, unit: "m" },
          { key: "front_miss", label: p("front_miss"), value: 100 * seen.front_miss_m, digits: 1, unit: "cm" },
          { key: "back_miss", label: p("back_miss"), value: 100 * seen.back_miss_m, digits: 1, unit: "cm" },
          {
            key: "window",
            label: p("window"),
            value: shape.window_deg,
            digits: 2,
            unit: "°",
            note: shape.window_deg === null ? p("never") : undefined,
          },
        ]}
      />
    </>
  );
}

function CylinderPlay({
  setup,
  wire,
  onSetup,
  preview = false,
  paused = false,
}: { setup: CylinderRequest; wire: Wire; onSetup?: (next: CylinderRequest) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [clock, setClock] = useState(0);
  const shape = useMemo(() => figures(wire), [wire]);
  const half = useMemo(() => seenHalf(wire), [wire]);

  useFrameLoop(running, (dt) => {
    if (preview || !onSetup) setClock((c) => (c + dt) % (360 / WALK_DEG_S));
    else onSetup({ ...setup, around_deg: wrap(setup.around_deg + dt * WALK_DEG_S) });
  });

  // A check case's "Set it up": its outlines, eye points and where it is seen from, standing still.
  useCheckSetting("cylinder", (setting) => {
    if (preview || !onSetup) return false;
    onSetup(setupFrom(setup, setting));
    setRunning(false);
    return true;
  });

  const around = preview ? wrap(clock * WALK_DEG_S) : setup.around_deg;
  const scene = (
    <div className="view-group grid grid-cols-1 items-center gap-4 sm:grid-cols-2">
      <SeenView wire={wire} around={around} up={setup.up_deg} half={half} />
      <PlanView wire={wire} around={around} up={setup.up_deg} />
    </div>
  );
  if (preview || !onSetup) return scene;

  const p = (key: string) => t(`experiments.cylinder.play.${key}`);
  /** Stand at a place round the wire, level, and stop walking. */
  const stand = (deg: number) => {
    onSetup({ ...setup, around_deg: deg, up_deg: 0 });
    setRunning(false);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={setup.around_deg !== 0} />
          <RestartButton onClick={() => onSetup({ ...setup, around_deg: 0, up_deg: 0 })} onRunningChange={setRunning} />
          <Button variant="secondary" size="sm" onClick={() => stand(0)}>
            {p("to_front")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => stand(90)}>
            {p("to_side")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => stand(180)}>
            {p("to_back")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <CylinderChoices setup={setup} onSetup={onSetup} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <CylinderControls
            setup={setup}
            onSetup={onSetup}
            shape={shape}
            seen={view(wire, setup.around_deg, setup.up_deg)}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
