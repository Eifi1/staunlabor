import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { LadderRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/ladder";
import { ExhibitFrame } from "./exhibit-frame";
import { LadderComputed, LadderModel, LadderTrick } from "./ladder-sections";
import { LadderView, NeedChart, RULE_DEG } from "./ladder-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  ANGLE_DEG,
  CLIMBER_KG,
  figures,
  FRICTION,
  LADDER_KG,
  LENGTH_M,
  WALL_FRICTION,
  type LadderFigures,
  type Setup,
} from "./simulate/ladder";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How fast the climber is drawn climbing along the ladder, m/s, and how long the slide is drawn, s. */
const CLIMB_M_S = 0.5;
const SLIDE_S = 0.8;
/** The preview begins with the climber this far up, and lies this many slides long before it begins again. */
const PREVIEW = { from: 0.3, rest: 2.5 } as const;
/** The flat ladder of the buttons: the empty one just stands. */
const FLAT_DEG = 60;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/**
 * The leaning ladder (`experiments.ladder`): someone climbs until the feet need more friction than the floor gives,
 * from the browser port (`simulate/ladder.ts`, held to the engine by `simulate.test.ts`). No route: the start comes
 * with the defaults.
 */
export function LadderPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.ladder as LadderRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="ladder"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.ladder.at.ladder")}</p>
          <p>{t("experiments.ladder.at.you")}</p>
        </>
      }
      whatHappens={<LadderModel />}
      computed={<LadderComputed />}
      sweetSpot={<LadderTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <LadderPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** Someone climbing the ladder until it slips, again and again, for the overview. */
export function LadderPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.ladder as LadderRequest | undefined;
  return start ? <LadderPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** Which of the status lines holds. */
function statusKind(setup: Setup, place: number, at: LadderFigures): string {
  if (setup.climber_kg === 0) return at.holds ? "empty_holds" : "empty_slips";
  if (at.furthest === null) return "at_once";
  if (!at.holds) return "slipped";
  if (at.empty > setup.friction) return "only_with";
  if (place >= 1) return "top";
  if (place < 0.5) return "lower";
  return at.furthest < 1 ? "upper" : "upper_safe";
}

function Status({ setup, place, at }: { setup: Setup; place: number; at: LadderFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  return (
    <StatusLine>
      {t(`experiments.ladder.play.status.${statusKind(setup, place, at)}`, {
        need: n(at.needed, 3),
        floor: n(setup.friction, 3),
        empty: n(at.empty, 3),
        limit: n(100 * (at.furthest ?? 0), 0),
      })}
    </StatusLine>
  );
}

/** Three angles to choose from: flat, one to four, and the flattest that holds the climber at the top. */
function Choices({ at, onAngle }: { at: LadderFigures; onAngle: (deg: number) => void }) {
  const { t } = useTranslation();
  // Rounded up to the slider's step: rounded down, the last rung would slip.
  const enough = clamp(Math.ceil(at.top_deg * 2) / 2, ANGLE_DEG);
  const angles: [string, number, boolean?][] = [
    ["flat", FLAT_DEG],
    ["rule", RULE_DEG],
    // Where even the steepest ladder of this page is too flat, the button would promise too much.
    ["enough", enough, at.top_deg > ANGLE_DEG[1]],
  ];
  return (
    <div className="flex flex-wrap gap-2">
      {angles.map(([key, deg, disabled]) => (
        <Button key={key} variant="secondary" size="sm" disabled={disabled} onClick={() => onAngle(deg)}>
          {t(`experiments.ladder.play.${key}`)}
        </Button>
      ))}
    </div>
  );
}

function Sliders({
  setup,
  place,
  onChange,
  onPlace,
}: {
  setup: Setup;
  place: number;
  onChange: (next: Partial<Setup>) => void;
  onPlace: (place: number) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.ladder.play.${key}`);
  return (
    <>
      <SliderField
        label={p("place")}
        unit="%"
        value={100 * place}
        min={0}
        max={100}
        step={1}
        digits={0}
        marks={[50]}
        hint={p("place_hint")}
        disabled={setup.climber_kg === 0}
        onChange={(v) => onPlace(clamp(v / 100, [0, 1]))}
      />
      <SliderField
        label={p("angle")}
        unit="°"
        value={setup.angle_deg}
        min={ANGLE_DEG[0]}
        max={ANGLE_DEG[1]}
        step={0.5}
        digits={1}
        marks={[65, 75]}
        hint={p("angle_hint")}
        onChange={(v) => onChange({ angle_deg: clamp(v, ANGLE_DEG) })}
      />
      <SliderField
        label={p("friction")}
        unit=""
        value={setup.friction}
        min={FRICTION[0]}
        max={FRICTION[1]}
        step={0.01}
        digits={2}
        marks={[0.3, 0.5]}
        hint={p("friction_hint")}
        onChange={(v) => onChange({ friction: clamp(v, FRICTION) })}
      />
      <SliderField
        label={p("climber")}
        unit="kg"
        value={setup.climber_kg}
        min={CLIMBER_KG[0]}
        max={CLIMBER_KG[1]}
        step={5}
        digits={0}
        marks={[75]}
        hint={p("climber_hint")}
        onChange={(v) => onChange({ climber_kg: clamp(v, CLIMBER_KG) })}
      />
      <SliderField
        label={p("ladder")}
        unit="kg"
        value={setup.ladder_kg}
        min={LADDER_KG[0]}
        max={LADDER_KG[1]}
        step={1}
        digits={0}
        marks={[15]}
        onChange={(v) => onChange({ ladder_kg: clamp(v, LADDER_KG) })}
      />
      <SliderField
        label={p("wall")}
        unit=""
        value={setup.wall_friction}
        min={WALL_FRICTION[0]}
        max={WALL_FRICTION[1]}
        step={0.01}
        digits={2}
        hint={p("wall_hint")}
        onChange={(v) => onChange({ wall_friction: clamp(v, WALL_FRICTION) })}
      />
    </>
  );
}

function Tiles({ setup, at }: { setup: Setup; at: LadderFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.ladder.play.${key}`, o);
  const climbs = setup.climber_kg > 0;
  const limit = at.furthest === null ? undefined : formatNumber(at.furthest * LENGTH_M, 2, locale);
  return (
    <Figures
      tiles={[
        {
          key: "need",
          label: p("need"),
          value: at.needed,
          digits: 3,
          tone: at.holds ? "neutral" : "warning",
          note: p("need_note"),
        },
        { key: "empty", label: p("empty"), value: at.empty, digits: 3, note: p("empty_note") },
        {
          key: "limit",
          label: p("limit"),
          value: climbs && at.furthest !== null ? 100 * at.furthest : null,
          digits: 0,
          unit: "%",
          note: climbs && limit ? p("limit_note", { m: limit }) : undefined,
        },
        { key: "top", label: p("top"), value: climbs ? at.top_deg : null, digits: 1, unit: "°", note: p("top_note") },
        {
          key: "push",
          label: p("push"),
          value: at.push_n,
          digits: 1,
          unit: "N",
          note: setup.wall_friction > 0 ? p("push_rough") : p("push_note"),
        },
      ]}
    />
  );
}

function LadderPlay({ start, preview = false, paused = false }: { start: Setup } & PreviewMode) {
  const { t } = useTranslation();
  // The visitor sends the climber up, so on the page he waits at the foot until the run button is pressed.
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  const [place, setPlace] = useState<number>(preview ? PREVIEW.from : 0);
  // How much of the drawn slide has run, in slides; past 1 only while the preview rests.
  const [slid, setSlid] = useState(0);
  const at = figures(setup, place);
  // Not running, a ladder that does not hold lies on the ground: nobody watches it slide.
  const over = at.holds ? place >= 1 : slid >= 1 || !running;

  useFrameLoop(running && (preview || !over), (dt) => {
    if (at.holds && place < 1) {
      setPlace((was) => Math.min(1, was + (dt * CLIMB_M_S) / LENGTH_M));
    } else if (preview && slid >= PREVIEW.rest) {
      setPlace(PREVIEW.from);
      setSlid(0);
    } else {
      setSlid((was) => was + dt / SLIDE_S);
    }
  });

  const show = (next: Partial<Setup>, to: number) => {
    setSetup((was) => ({ ...was, ...next }));
    setPlace(to);
    setSlid(0);
    setRunning(false);
  };
  /** From the foot; a ladder without anyone on it gets its climber back, or nothing would move. */
  const back = () => {
    setPlace(0);
    setSlid(0);
    if (setup.climber_kg === 0) setSetup({ ...setup, climber_kg: start.climber_kg });
  };
  /** Run: on from here, or once more from the foot where the climber is up, the ladder down or nobody on it. */
  const run = (on: boolean) => {
    if (on && (over || setup.climber_kg === 0)) back();
    setRunning(on);
  };

  // A check case's "Set it up": its ladder, with the climber where the case has him.
  useCheckSetting("ladder", (setting) => {
    if (preview) return false;
    const next: Setup = {
      angle_deg: settingNumber(setting, "angle_deg", setup.angle_deg),
      friction: settingNumber(setting, "friction", setup.friction),
      wall_friction: settingNumber(setting, "wall_friction", setup.wall_friction),
      climber_kg: settingNumber(setting, "climber_kg", setup.climber_kg),
      ladder_kg: settingNumber(setting, "ladder_kg", setup.ladder_kg),
    };
    show(next, settingNumber(setting, "place", place));
    return true;
  });

  const slide = at.holds ? 0 : running ? Math.min(1, slid) : 1;
  const scene = <LadderView setup={setup} place={place} at={at} slide={slide} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.ladder.${key}`);
  return (
    <WidgetCard
      title={p("play.title")}
      hint={p("play.hint")}
      actions={
        <>
          <RunPauseButton running={running && !over} onRunningChange={run} started={place > 0 && !over} />
          <RestartButton onClick={back} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <Choices at={at} onAngle={(deg) => show({ angle_deg: deg }, place)} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("play.caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <NeedChart setup={setup} place={place} />
            <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Status setup={setup} place={place} at={at} />
          <Sliders
            setup={setup}
            place={place}
            onChange={(next) => show(next, place)}
            onPlace={(next) => show({}, next)}
          />
          <Tiles setup={setup} at={at} />
        </div>
      </div>
    </WidgetCard>
  );
}
