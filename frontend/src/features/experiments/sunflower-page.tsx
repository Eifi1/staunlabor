import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SunflowerRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/sunflower";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  GOLDEN_DEG,
  HONEYCOMB,
  LEAST_FLORETS,
  LUCAS_DEG,
  MOST_FLORETS,
  figures,
  type Head,
  type HeadFigures,
  type Spirals,
} from "./simulate/sunflower";
import { SIDE } from "./stage";
import { SunflowerComputed, SunflowerModel, SunflowerTrick } from "./sunflower-sections";
import { HeadView, RimView, setsOf, type Shown } from "./sunflower-views";
import { useExperimentsDefaults } from "./use-experiments";

/** The angles a button sets: the golden one, a hair less and more, a third of a turn, the Lucas numbers' own. */
const ANGLES = { golden: GOLDEN_DEG, less: 137.3, more: 137.6, third: 120, lucas: LUCAS_DEG } as const;
type AngleName = keyof typeof ANGLES;
const ANGLE_NAMES = Object.keys(ANGLES) as AngleName[];

/** Florets a second while the head grows. */
const RATE = 60;
/** The preview grows to so many, then starts over. */
const PREVIEW_MOST = 900;

const clamp = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v));

/**
 * The sunflower's spirals (`experiments.sunflower`): a head of florets, each
 * turned by the same angle from the last; the reader turns the angle by
 * hundredths of a degree, lets the head grow and counts the spirals at its rim.
 * From the browser port (`simulate/sunflower.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults. Nothing is
 * held back: the head shows its spirals from the start.
 */
export function SunflowerPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.sunflower as SunflowerRequest | undefined;
  // The angle alone, for the chart below: the head grows in the play, or the whole page would be drawn again with
  // every floret.
  const [angle, setAngle] = useState<number | null>(null);
  return (
    <ExhibitFrame
      exhibit="sunflower"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.sunflower.at.head")}</p>
          <p>{t("experiments.sunflower.at.play")}</p>
          <p>{t("experiments.sunflower.at.plant")}</p>
        </>
      }
      whatHappens={<SunflowerModel />}
      computed={<SunflowerComputed />}
      sweetSpot={<SunflowerTrick angle={angle ?? start?.angle_deg ?? GOLDEN_DEG} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SunflowerPlay start={start} onAngle={setAngle} />
      )}
    </ExhibitFrame>
  );
}

/** The head growing on the golden angle, again and again, for the overview. */
export function SunflowerPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.sunflower as SunflowerRequest | undefined;
  return start ? <SunflowerPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

function SunflowerPlay({
  start,
  onAngle,
  preview = false,
  paused = false,
}: { start: Head; onAngle?: (angle: number) => void } & PreviewMode) {
  const { t } = useTranslation();
  const [head, setHead] = useState<Head>(start);
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  // The part of a floret grown since the last whole one.
  const [part, setPart] = useState(0);
  const [shown, setShown] = useState<Shown>("both");
  const shape = useMemo(() => figures(head), [head]);

  useFrameLoop(running, (dt) => {
    const grown = part + dt * RATE;
    const whole = Math.floor(grown);
    setPart(grown - whole);
    if (!whole) return;
    const florets = Math.min(MOST_FLORETS, head.florets + whole);
    const over = preview && florets > PREVIEW_MOST;
    setHead({ ...head, florets: over ? LEAST_FLORETS : florets });
    if (florets >= MOST_FLORETS) setRunning(false);
  });

  const onHead = (next: Head) => {
    setHead(next);
    if (next.angle_deg !== head.angle_deg) onAngle?.(next.angle_deg);
  };

  useCheckSetting("sunflower", (setting) => {
    if (preview) return false;
    setRunning(false);
    onHead({
      angle_deg: settingNumber(setting, "angle_deg", head.angle_deg),
      florets: settingNumber(setting, "florets", head.florets),
    });
    return true;
  });

  const view = <HeadView head={head} shape={shape} shown={shown} />;
  if (preview) return view;

  const p = (key: string, o?: Record<string, string>) => t(`experiments.sunflower.play.${key}`, o);
  const full = head.florets >= MOST_FLORETS;
  const go = (on: boolean) => {
    if (on && full) onHead({ ...head, florets: LEAST_FLORETS });
    setRunning(on);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={go} started={head.florets > LEAST_FLORETS} />
          <RestartButton onClick={() => onHead({ ...head, florets: LEAST_FLORETS })} onRunningChange={setRunning} />
          <Button
            variant="secondary"
            size="sm"
            aria-label={p("step")}
            disabled={full}
            onClick={() => {
              setRunning(false);
              onHead({ ...head, florets: head.florets + 1 });
            }}
          >
            +1
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} flex flex-wrap items-end gap-3`}>
          <SunflowerChoices head={head} onHead={onHead} shape={shape} shown={shown} onShown={setShown} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            {view}
            <figcaption className="text-center text-caption text-muted">{p("caption_head")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <RimView head={head} shape={shape} />
            <figcaption className="text-center text-caption text-muted">{p("caption_rim")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SunflowerControls head={head} onHead={onHead} shape={shape} />
        </div>
      </div>
    </WidgetCard>
  );
}

/** The angles worth a button, and which spirals are drawn: both sets, or one with its numbers. */
function SunflowerChoices({
  head,
  onHead,
  shape,
  shown,
  onShown,
}: {
  head: Head;
  onHead: (next: Head) => void;
  shape: HeadFigures;
  shown: Shown;
  onShown: (next: Shown) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.sunflower.play.${key}`, o);
  const [fewer, more] = setsOf(shape);
  const angle = ANGLE_NAMES.find((name) => Math.abs(ANGLES[name] - head.angle_deg) < 1e-9) ?? "";
  return (
    <>
      <ToggleGroup
        label={p("angles")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={angle}
        onChange={(name: string) => onHead({ ...head, angle_deg: ANGLES[name as AngleName] })}
        options={ANGLE_NAMES.map((name) => ({
          value: name,
          label: t("experiments.sunflower.angle_label", {
            angle: formatNumber(ANGLES[name], name === "third" ? 0 : 1, locale),
          }),
        }))}
      />
      <ToggleGroup
        label={p("shown")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={shown === "more" && !more ? "fewer" : shown}
        onChange={onShown}
        options={[
          { value: "both" as Shown, label: p("both") },
          { value: "fewer" as Shown, label: String(fewer.count) },
          ...(more ? [{ value: "more" as Shown, label: String(more.count) }] : []),
          { value: "none" as Shown, label: p("none") },
        ]}
      />
    </>
  );
}

type Say = (key: string, o?: Record<string, string>) => string;

/** What the eye finds at the rim: two sets of spirals, or arms with gaps between them. */
function statusOf(say: Say, shape: HeadFigures): string {
  const [fewer, more] = setsOf(shape);
  const way = ({ turn }: Spirals) => {
    if (Math.abs(turn) < 1e-9) return say("straight");
    return say(turn > 0 ? "left" : "right");
  };
  const a = String(fewer.count);
  if (!more) return say("arms", { a, way: way(fewer) });
  return say("two", { a, way_a: way(fewer), b: String(more.count), way_b: way(more) });
}

/** The two sliders, the status and the figures, beside the views. */
function SunflowerControls({ head, onHead, shape }: { head: Head; onHead: (next: Head) => void; shape: HeadFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p: Say = (key, o) => t(`experiments.sunflower.play.${key}`, o);
  const g: Say = (key, o) => t(`experiments.sunflower.figures.${key}`, o);
  const status: Say = (key, o) => p(`status.${key}`, o);
  const tight = shape.nearest;
  return (
    <>
      <SliderField
        label={p("angle")}
        unit="°"
        value={head.angle_deg}
        min={90}
        max={180}
        step={0.01}
        digits={2}
        marks={[LUCAS_DEG, 120, GOLDEN_DEG]}
        hint={p("angle_hint")}
        onChange={(v) => onHead({ ...head, angle_deg: clamp(Math.round(100 * v) / 100, 90, 180) })}
      />
      <SliderField
        label={p("florets")}
        unit=""
        value={head.florets}
        min={LEAST_FLORETS}
        max={MOST_FLORETS}
        step={1}
        digits={0}
        hint={p("florets_hint")}
        onChange={(v) => onHead({ ...head, florets: clamp(Math.round(v), LEAST_FLORETS, MOST_FLORETS) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(status, shape)}
      </p>
      <Figures
        tiles={[
          {
            key: "room",
            label: g("room"),
            value: 100 * shape.room,
            digits: 0,
            unit: "%",
            tone: shape.room < 0.7 ? "warning" : "neutral",
            note: g("room_note", { a: String(tight.floret - tight.back), b: String(tight.floret) }),
          },
          {
            key: "rim",
            label: g("rim"),
            value: (100 * shape.first.apart) / HONEYCOMB,
            digits: 0,
            unit: "%",
            note: g("rim_note", { m: String(shape.first.count) }),
          },
          {
            key: "turn",
            label: g("turn"),
            value: head.angle_deg / 360,
            digits: 4,
            note: g("turn_note", { n: formatNumber(360 / head.angle_deg, 3, locale) }),
          },
        ]}
      />
    </>
  );
}
