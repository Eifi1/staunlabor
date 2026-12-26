import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, prefersReducedMotion, useFrameLoop } from "@eifi1/ui-kit";
import type { RobotarmRequest } from "@/shared/types/experiments";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/robotarm";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { RobotarmComputed, RobotarmModel, RobotarmTrick } from "./robotarm-sections";
import { TableView } from "./robotarm-views";
import {
  LINK_CM,
  SIDES,
  TABLE_CM,
  TURN_DEG,
  WHOS,
  figures,
  type ArmFigures,
  type Pose,
  type Setup,
  type Side,
  type Who,
} from "./simulate/robotarm";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** So close to the cup's middle the fork can close round it, cm: the page's own measure. */
const HIT_CM = 2;
/** How long the arm takes to turn to an answer, s. */
const TURN_S = 1.2;
/** The cup is set to half centimetres, whose squares the rims are told by. */
const HALF_CM = 0.5;
/** The preview's cup: a flat round in the middle of the arm's reach, cm, and how long one takes, s. */
const PREVIEW = { across_cm: 45, up_cm: 38, high_cm: 14, round_s: 9 } as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.robotarm.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/**
 * The arm that reckons backwards (`experiments.robotarm`): two links on a table and a cup, whose angles the reader looks for or lets
 * the arm work out, from the browser port (`simulate/robotarm.ts`, held to the engine by `simulate.test.ts`). No route: the start
 * comes with the defaults.
 */
export function RobotarmPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.robotarm as RobotarmRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="robotarm"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.robotarm.at.arm")}</p>
          <p>{t("experiments.robotarm.at.you")}</p>
        </>
      }
      whatHappens={<RobotarmModel />}
      computed={<RobotarmComputed />}
      sweetSpot={<RobotarmTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <RobotarmPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The arm following a cup that wanders over the table, its other answer dashed, for the overview. */
export function RobotarmPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.robotarm as RobotarmRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(1);
  useFrameLoop(running, (dt) => setClock((was) => (was + dt) % PREVIEW.round_s));
  const turn = (2 * Math.PI * clock) / PREVIEW.round_s;
  const setup: Setup = {
    ...start,
    who: "arm",
    x_cm: PREVIEW.across_cm * Math.cos(turn),
    y_cm: PREVIEW.up_cm + PREVIEW.high_cm * Math.sin(turn),
  };
  const shown = figures(setup);
  return <TableView setup={setup} shown={shown} pose={shown.pose} />;
}

/** On the way from one pose to another, both joints evenly, slow at the ends; the shoulder the shorter way round. */
function between(from: Pose, to: Pose, share: number): Pose {
  const eased = share * share * (3 - 2 * share);
  const turn = to.shoulder_deg - from.shoulder_deg;
  const shorter = turn - 360 * Math.round(turn / 360);
  return {
    shoulder_deg: from.shoulder_deg + eased * shorter,
    elbow_deg: from.elbow_deg + eased * (to.elbow_deg - from.elbow_deg),
  };
}

/** Which sentence is true of this arm and cup. */
function statusOf(setup: Setup, shown: ArmFigures): string {
  if (setup.who === "arm") return `arm.${shown.place}`;
  // By the figure as it is shown: "2.0 cm" is a hit.
  const close = (cm: number) => Math.round(10 * cm) / 10 <= HIT_CM;
  if (close(shown.miss_cm)) return "you.hit";
  // A cup a little outside the ring can still be held: no turning helps only where the fork cannot come close enough.
  return (shown.place === "far" || shown.place === "near") && !close(shown.gap_cm) ? `you.${shown.place}` : "you.miss";
}

function StatusLine({ setup, shown }: { setup: Setup; shown: ArmFigures }) {
  const { p, n } = useWords();
  const other = setup.side === "left" ? shown.right : shown.left;
  const deg = (value: number) => n(Math.round(10 * value) / 10 + 0, 1);
  const values = {
    miss: n(shown.miss_cm, 1),
    // A hair past the rim is not naught.
    gap: n(shown.gap_cm, shown.gap_cm < 0.1 ? 3 : 1),
    shoulder: deg(shown.pose.shoulder_deg),
    elbow: deg(shown.pose.elbow_deg),
    other_shoulder: deg(other.shoulder_deg),
    other_elbow: deg(other.elbow_deg),
  };
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {p(`status.${statusOf(setup, shown)}`, values)}
    </p>
  );
}

type Change = (change: Partial<Setup>) => void;

/** The reader's two joints. */
function Joints({ setup, onChange }: { setup: Setup; onChange: Change }) {
  const { p } = useWords();
  const joints: [string, number, (deg: number) => void][] = [
    ["shoulder", setup.shoulder_deg, (deg) => onChange({ shoulder_deg: deg })],
    ["elbow", setup.elbow_deg, (deg) => onChange({ elbow_deg: deg })],
  ];
  return joints.map(([joint, value, set]) => (
    <SliderField
      key={joint}
      label={p(joint)}
      unit="°"
      value={value}
      min={TURN_DEG[0]}
      max={TURN_DEG[1]}
      step={1}
      digits={1}
      hint={p(`${joint}_hint`)}
      onChange={(v) => set(clamp(v, TURN_DEG))}
    />
  ));
}

/** The cup's place and the links' lengths. */
function Table({ setup, onChange }: { setup: Setup; onChange: Change }) {
  const { p } = useWords();
  return (
    <>
      <SliderField
        label={p("x")}
        unit="cm"
        value={setup.x_cm}
        min={TABLE_CM[0]}
        max={TABLE_CM[1]}
        step={HALF_CM}
        digits={1}
        hint={p("x_hint")}
        onChange={(v) => onChange({ x_cm: clamp(v, TABLE_CM) })}
      />
      <SliderField
        label={p("y")}
        unit="cm"
        value={setup.y_cm}
        min={TABLE_CM[0]}
        max={TABLE_CM[1]}
        step={HALF_CM}
        digits={1}
        hint={p("y_hint")}
        onChange={(v) => onChange({ y_cm: clamp(v, TABLE_CM) })}
      />
      <SliderField
        label={p("upper")}
        unit="cm"
        value={setup.upper_cm}
        min={LINK_CM[0]}
        max={LINK_CM[1]}
        step={1}
        digits={0}
        onChange={(v) => onChange({ upper_cm: Math.round(clamp(v, LINK_CM)) })}
      />
      <SliderField
        label={p("fore")}
        unit="cm"
        value={setup.fore_cm}
        min={LINK_CM[0]}
        max={LINK_CM[1]}
        step={1}
        digits={0}
        onChange={(v) => onChange({ fore_cm: Math.round(clamp(v, LINK_CM)) })}
      />
    </>
  );
}

function Tiles({ shown }: { shown: ArmFigures }) {
  const { p, n } = useWords();
  const inside = shown.place === "inside";
  const outside = shown.place === "far" || shown.place === "near";
  return (
    <Figures
      tiles={[
        { key: "miss", label: p("miss_tile"), value: shown.miss_cm, digits: 1, unit: "cm" },
        {
          key: "hand",
          label: p("hand_tile"),
          value: shown.hand_x_cm,
          digits: 1,
          unit: "cm",
          note: p("hand_note", { y: n(Math.round(10 * shown.hand_y_cm) / 10 + 0, 1) }),
        },
        {
          key: "distance",
          label: p("distance_tile"),
          value: shown.distance_cm,
          digits: 1,
          unit: "cm",
          note: p("distance_note", { inner: n(shown.inner_cm, 0), outer: n(shown.outer_cm, 0) }),
        },
        {
          key: "turn",
          label: p("turn_tile"),
          value: shown.turn_deg_cm,
          digits: 1,
          unit: "°/cm",
          note: inside ? p("turn_note") : p(outside ? "turn_outside" : "turn_rim"),
        },
      ]}
    />
  );
}

/** A check case's arm and cup. */
function setupFrom(was: Setup, setting: CheckSetting): Setup {
  return {
    upper_cm: clamp(settingNumber(setting, "upper_cm", was.upper_cm), LINK_CM),
    fore_cm: clamp(settingNumber(setting, "fore_cm", was.fore_cm), LINK_CM),
    x_cm: clamp(settingNumber(setting, "x_cm", was.x_cm), TABLE_CM),
    y_cm: clamp(settingNumber(setting, "y_cm", was.y_cm), TABLE_CM),
    who: WHOS.find((who) => who === setting.who) ?? was.who,
    side: SIDES.find((side) => side === setting.side) ?? was.side,
    shoulder_deg: clamp(settingNumber(setting, "shoulder_deg", was.shoulder_deg), TURN_DEG),
    elbow_deg: clamp(settingNumber(setting, "elbow_deg", was.elbow_deg), TURN_DEG),
  };
}

/** The arm, set by the reader or by itself, and its turn from one pose to the next. */
function useArm(start: Setup) {
  const [setup, setSetup] = useState<Setup>(start);
  /** Where the arm turns from, and how much of the way is done; none while it stands. */
  const [move, setMove] = useState<{ from: Pose; share: number } | null>(null);
  const shown = useMemo(() => figures(setup), [setup]);
  const pose = move ? between(move.from, shown.pose, move.share) : shown.pose;
  useFrameLoop(move !== null, (dt) =>
    setMove((was) => (was && was.share + dt / TURN_S < 1 ? { ...was, share: was.share + dt / TURN_S } : null)),
  );
  /** Under the reader's hand: the arm is there at once. */
  const change: Change = (next) => {
    setSetup((was) => ({ ...was, ...next }));
    setMove(null);
  };
  /** Another task: the arm turns to it, or stands there at once for a reader who asked for less motion. */
  const turnTo: Change = (next) => {
    setSetup((was) => ({ ...was, ...next }));
    setMove(prefersReducedMotion(false) ? null : { from: pose, share: 0 });
  };
  return { setup, shown, pose, change, turnTo };
}

/** Cups the arm is set to at a button: just inside the outer rim, on it, and in the table's corner, out of every arm's reach. */
function Scenes({ outer_cm, onPick }: { outer_cm: number; onPick: Change }) {
  const { p } = useWords();
  const scenes: [string, number, number][] = [
    ["before", 0, outer_cm - 1],
    ["rim", 0, outer_cm],
    ["beyond", TABLE_CM[1], TABLE_CM[1]],
  ];
  return (
    <div className="flex flex-wrap gap-2">
      {scenes.map(([key, x_cm, y_cm]) => (
        <Button key={key} variant="secondary" size="sm" onClick={() => onPick({ x_cm, y_cm, who: "arm" })}>
          {p(key)}
        </Button>
      ))}
    </div>
  );
}

function RobotarmPlay({ start }: { start: Setup }) {
  const { p } = useWords();
  const { setup, shown, pose, change, turnTo } = useArm(start);
  const toHalves = (cm: number) => clamp(Math.round(cm / HALF_CM) * HALF_CM, TABLE_CM);

  useCheckSetting("robotarm", (setting) => {
    turnTo(setupFrom(setup, setting));
    return true;
  });

  return (
    <WidgetCard title={p("title")} hint={p("hint")}>
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("who")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={setup.who}
            onChange={(who: Who) => turnTo({ who })}
            options={WHOS.map((who) => ({ value: who, label: p(`whos.${who}`) }))}
          />
          {setup.who === "arm" && (
            <ToggleGroup
              label={p("side")}
              labelPlacement="above"
              size="sm"
              overflow="wrap"
              value={setup.side}
              onChange={(side: Side) => turnTo({ side })}
              options={SIDES.map((side) => ({ value: side, label: p(`sides.${side}`) }))}
            />
          )}
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <TableView
              setup={setup}
              shown={shown}
              pose={pose}
              onCup={(x, y) => change({ x_cm: toHalves(x), y_cm: toHalves(y) })}
            />
            <figcaption className="text-center text-caption text-muted">{p(`caption_${setup.who}`)}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine setup={setup} shown={shown} />
          {setup.who === "you" && <Joints setup={setup} onChange={change} />}
          <Scenes outer_cm={shown.outer_cm} onPick={turnTo} />
          <Table setup={setup} onChange={change} />
          <Tiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
