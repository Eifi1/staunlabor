import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import type { MobiusRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/mobius";
import { ExhibitFrame } from "./exhibit-frame";
import { MobiusComputed, MobiusModel, MobiusTrick } from "./mobius-sections";
import { FlatView, StripView } from "./mobius-views";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { CUTS, TWISTS_MOST, figures, goal, type Cut, type Strip, type StripFigures } from "./simulate/mobius";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The pace: seconds a round, and how long the pieces take to come apart. */
const ROUND_S = 6;
const OPEN_S = 1.6;
/** Where the reader stands at first: the half-twist lies open to the eye. */
const TURN_DEG = 60;
/** The preview: cut down the middle at double pace, the band shown a while, the ring slowly turning. */
const PREVIEW = { faster: 2, rest: 3, turn: 9 } as const;

const TWISTS = Array.from({ length: TWISTS_MOST + 1 }, (_, n) => String(n));
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** `seconds` further: round and round until the walk or the cut closes, then the pieces apart. */
function further(strip: Strip, seconds: number): Strip {
  const rounds = goal(strip.twists, strip.cut);
  if (strip.way < rounds) return { ...strip, way: Math.min(rounds, strip.way + seconds / ROUND_S) };
  if (strip.cut === "none") return strip;
  return { ...strip, apart: Math.min(1, strip.apart + seconds / OPEN_S) };
}

const isDone = (strip: Strip) =>
  strip.way >= goal(strip.twists, strip.cut) && (strip.cut === "none" || strip.apart >= 1);

/** The strip a check case asks for, over the reader's. */
function stripFrom(current: Strip, setting: CheckSetting): Strip {
  const twists = settingNumber(setting, "twists", current.twists);
  const cut = CUTS.find((c) => c === setting.cut) ?? current.cut;
  const way = clamp(settingNumber(setting, "way", 0), 0, goal(twists, cut));
  return { twists, cut, way, apart: settingNumber(setting, "apart", 0) };
}

/** What the pieces of a closed cut are, by the half-twists and where it ran. */
function outcome({ twists, cut }: Strip): string {
  if (twists === 0) return cut === "middle" ? "loose" : "loose_third";
  if (twists === 2) return cut === "middle" ? "linked" : "linked_third";
  if (twists === 1) return cut === "middle" ? "long" : "pair";
  return cut === "middle" ? "knot" : "knot_pair";
}

/** Which piece the figures are of: an even strip's two rings are equally long, and at a third one is wider. */
function pieceLabel({ twists, cut }: Strip): string {
  if (twists % 2 === 1) return "length";
  return cut === "third" ? "wider" : "each";
}

/** Which line the reader is told. */
function statusKey(strip: Strip, shown: StripFigures): string {
  const ant = strip.cut === "none";
  if (shown.closed && !ant) return outcome(strip);
  if (shown.closed) return shown.pieces[0].sides === 1 ? "one_side" : "two_sides";
  if (strip.way === 0) return ant ? "ant" : "scissors";
  if (strip.way >= 1) return ant ? "ant_back" : "other_edge";
  return ant ? "ant_first" : "cutting";
}

/**
 * The strip with one side (`experiments.mobius`): twisted, glued, walked round
 * by an ant and cut lengthwise, from the browser port (`simulate/mobius.ts`,
 * held to the engine by `simulate.test.ts`). No route: the start comes with
 * the defaults.
 */
export function MobiusPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.mobius as MobiusRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="mobius"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.mobius.at.strip")}</p>
          <p>{t("experiments.mobius.at.cut")}</p>
        </>
      }
      whatHappens={<MobiusModel />}
      computed={<MobiusComputed />}
      sweetSpot={<MobiusTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <MobiusPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The scissors down the middle and the band that comes out, again and again, for the overview. */
export function MobiusPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.mobius as MobiusRequest | undefined;
  return start ? <MobiusPlay start={{ ...start, cut: "middle" }} preview paused={paused} /> : <PreviewPending />;
}

/** The figures: of the whole strip while it is walked or cut, then of what the cut left. */
function MobiusTiles({ strip, shown }: { strip: Strip; shown: StripFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.mobius.play.${key}`);
  const [first] = shown.pieces;
  const cut = shown.closed && strip.cut !== "none";
  const whole: Tile[] = [
    { key: "sides", label: p("sides"), value: first.sides, digits: 0 },
    { key: "edges", label: p("edges"), value: first.edges, digits: 0 },
    { key: "edge", label: p("edge"), value: first.edge_cm, digits: 0, unit: "cm" },
    {
      key: "painted",
      label: p("painted"),
      value: 100 * shown.painted,
      digits: 0,
      unit: "%",
      held: strip.cut !== "none",
    },
  ];
  const left: Tile[] = [
    { key: "pieces", label: p("pieces"), value: shown.pieces.length, digits: 0 },
    { key: "length", label: p(pieceLabel(strip)), value: first.length_cm, digits: 0, unit: "cm" },
    { key: "width", label: p("width"), value: first.width_cm, digits: 1, unit: "cm" },
    { key: "piece_sides", label: p("piece_sides"), value: first.sides, digits: 0 },
    { key: "twists", label: p("piece_twists"), value: first.twists, digits: 0, held: shown.knotted },
    { key: "links", label: p("links"), value: shown.links, digits: 0, held: shown.pieces.length === 1 },
  ];
  return <Figures tiles={cut ? left : whole} />;
}

/** The way round, the pieces' pull and the view's turn. */
function MobiusSliders({
  strip,
  shown,
  turn,
  onStrip,
  onHold,
  onTurn,
}: {
  strip: Strip;
  shown: StripFigures;
  turn: number;
  onStrip: (next: Strip) => void;
  onHold: () => void;
  onTurn: (turn: number) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.mobius.play.${key}`);
  const cut = strip.cut !== "none";
  return (
    <>
      {/* The clock moves this one: it stands once the reader is in the field, or it would type over him. */}
      <div onFocus={onHold}>
        <SliderField
          label={p("way")}
          unit={p("rounds")}
          value={strip.way}
          min={0}
          max={shown.goal}
          step={0.01}
          digits={2}
          marks={shown.goal > 1 ? [1] : undefined}
          hint={p(cut ? "way_hint_cut" : "way_hint")}
          onChange={(v) => {
            const way = clamp(v, 0, shown.goal);
            onStrip({ ...strip, way, apart: way < shown.goal ? 0 : strip.apart });
          }}
        />
      </div>
      {cut && (
        <SliderField
          label={p("apart")}
          unit="%"
          value={Math.round(100 * strip.apart)}
          min={0}
          max={100}
          step={1}
          digits={0}
          disabled={!shown.closed}
          hint={p("apart_hint")}
          onChange={(v) => onStrip({ ...strip, apart: clamp(v / 100, 0, 1) })}
        />
      )}
      <SliderField
        label={p("turn")}
        unit="°"
        value={turn}
        min={0}
        max={360}
        step={1}
        digits={0}
        onChange={(v) => onTurn(clamp(v, 0, 360))}
      />
    </>
  );
}

/** How many half-twists, and where the scissors go. */
function MobiusChoices({ strip, onChange }: { strip: Strip; onChange: (next: Partial<Strip>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.mobius.play.${key}`);
  return (
    <div className="flex flex-wrap gap-x-6 gap-y-3">
      <ToggleGroup
        label={p("twists")}
        labelPlacement="above"
        size="sm"
        value={String(strip.twists)}
        onChange={(n: string) => onChange({ twists: Number(n) })}
        options={TWISTS.map((value) => ({ value, label: value }))}
      />
      <ToggleGroup
        label={p("cut")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={strip.cut}
        onChange={(cut: Cut) => onChange({ cut })}
        options={CUTS.map((value) => ({ value, label: p(`cuts.${value}`) }))}
      />
    </div>
  );
}

function MobiusPlay({ start, preview = false, paused = false }: { start: MobiusRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [strip, setStrip] = useState<Strip>(start);
  const [turn, setTurn] = useState(TURN_DEG);
  const [rested, setRested] = useState(0);
  const shown = figures(strip);
  const done = isDone(strip);
  const back: Strip = { ...strip, way: 0, apart: 0 };

  useFrameLoop(running, (dt) => {
    if (preview) {
      setTurn((a) => (a + PREVIEW.turn * dt) % 360);
      if (!done) setStrip(further(strip, PREVIEW.faster * dt));
      else if (rested < PREVIEW.rest) setRested(rested + dt);
      else {
        // The band has been seen: whole again, and the scissors once more.
        setRested(0);
        setStrip(back);
      }
    } else if (done) setRunning(false);
    else setStrip(further(strip, dt));
  });

  /** Another strip or another cut starts whole, and the ant or the scissors set off. */
  const choose = (next: Partial<Strip>) => {
    setStrip({ ...back, ...next });
    if (startsRunning()) setRunning(true);
  };
  /** By hand the clock stands. */
  const hold = (next: Strip) => {
    setRunning(false);
    setStrip(next);
  };
  /** Run at the end starts again. */
  const run = (on: boolean) => {
    if (on && done) setStrip(back);
    setRunning(on);
  };

  // A check case's "Set it up": its strip, its cut and how far it has come.
  useCheckSetting("mobius", (setting) => {
    if (preview) return false;
    hold(stripFrom(strip, setting));
    return true;
  });

  if (preview) return <StripView strip={strip} shown={shown} turn={turn} />;

  const p = (key: string) => t(`experiments.mobius.play.${key}`);
  const cut = strip.cut !== "none";
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} />
          <RestartButton onClick={() => setStrip(back)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <MobiusChoices strip={strip} onChange={choose} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <StripView strip={strip} shown={shown} turn={turn} onTurn={setTurn} />
            <figcaption className="text-center text-caption text-muted">
              {p(cut ? "caption_cut" : "caption_ant")}
            </figcaption>
          </figure>
          <figure className="space-y-1" data-no-dock>
            <FlatView strip={strip} label={t("experiments.mobius.view_flat")} />
            <figcaption className="text-center text-caption text-muted">
              {p(cut ? "caption_flat_cut" : "caption_flat")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {p(`status.${statusKey(strip, shown)}`)}
          </p>
          <MobiusSliders
            strip={strip}
            shown={shown}
            turn={turn}
            onStrip={hold}
            onHold={() => setRunning(false)}
            onTurn={setTurn}
          />
          <MobiusTiles strip={strip} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
