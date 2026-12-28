import { useMemo, useState } from "react";
import { Shuffle } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ChaosgameRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { ChaosgameComputed, ChaosgameModel, ChaosgameTrick } from "./chaosgame-sections";
import { FEW, GameView } from "./chaosgame-views";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/chaosgame";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  DEPTH,
  DRAWS,
  figures,
  jumps,
  POINTS,
  SHARE,
  type ChaosgameFigures,
  type Draw,
  type Setup,
} from "./simulate/chaosgame";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.chaosgame.play.status",
  widest: {
    few: { n: "00", left: "00.00" },
    touch: { n: "00'000" },
  },
};

/** Jumps a second: the first ones one by one, then more and more, all ten thousand after some ten seconds. */
const PACE = { first: 1.5, growth: 0.9 } as const;
const SHAPES = ["3", "4", "5", "6"] as const;
/** What the preview plays in turn, so many seconds each. */
const PREVIEW: readonly Pick<Setup, "sides" | "share" | "draw">[] = [
  { sides: 3, share: 0.5, draw: "free" },
  { sides: 6, share: 2 / 3, draw: "free" },
  { sides: 4, share: 0.5, draw: "no_repeat" },
];
const PREVIEW_ROUND_S = 10.5;

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));
const drawOf = (name: unknown) => DRAWS.find((one) => one === name);

/**
 * The chaos game (`experiments.chaosgame`): a point jumps towards corners drawn by lot, and its places draw a fractal; from the
 * browser port (`simulate/chaosgame.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function ChaosgamePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.chaosgame as ChaosgameRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="chaosgame"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.chaosgame.at.rule")}</p>
          <p>{t("experiments.chaosgame.at.here")}</p>
        </>
      }
      whatHappens={<ChaosgameModel />}
      computed={<ChaosgameComputed />}
      sweetSpot={<ChaosgameTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ChaosgameCard start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The triangle, the hexagon and the square fill one after the other, for the overview. */
export function ChaosgamePreview({ paused }: PreviewProps) {
  const { running } = useRunning({ preview: true, paused });
  const [time, setTime] = useState(0);
  const defaults = useExperimentsDefaults();
  useFrameLoop(running, (dt) => setTime((before) => before + dt));
  const round = Math.floor(time / PREVIEW_ROUND_S);
  const shape = PREVIEW[round % PREVIEW.length];
  const track = useMemo(() => jumps({ ...shape, points: POINTS[1], seed: 1 + round }), [shape, round]);
  if (!defaults.data?.chaosgame) return <PreviewPending />;
  const grown = (PACE.first / PACE.growth) * (Math.exp(PACE.growth * (time - round * PREVIEW_ROUND_S)) - 1);
  return <GameView sides={shape.sides} track={track} count={Math.floor(clamp(grown, POINTS))} turn={false} />;
}

/** Which line tells what the points do; its words are `experiments.chaosgame.play.status.<key>`. */
function statusKey(setup: Setup, shown: ChaosgameFigures): string {
  if (setup.points === 0) return "start";
  if (setup.points <= FEW) return "few";
  if (setup.draw !== "free") return setup.draw;
  if (shown.contact === "touch" && setup.sides === 4) return "full";
  return shown.contact;
}

/** The line itself, how many jumps, how far each goes, and what follows. */
function Controls({
  setup,
  onSetup,
  onHold,
  shown,
}: {
  setup: Setup;
  onSetup: (change: Partial<Setup>) => void;
  /** The reader takes the number of jumps in hand. */
  onHold: () => void;
  shown: ChaosgameFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.chaosgame.play.${key}`);
  const values: Record<string, string> = {
    n: formatNumber(setup.points, 0, locale),
    corners: formatNumber(setup.sides, 0, locale),
    left: formatNumber(100 * shown.memory, 2, locale),
  };
  const tiles: Record<string, string> = {
    all: formatNumber(shown.tiles, 0, locale),
    deep: formatNumber(DEPTH, 0, locale),
  };
  return (
    <>
      <StatusLine room={ROOM}>{t(`experiments.chaosgame.play.status.${statusKey(setup, shown)}`, values)}</StatusLine>
      {/* The jumping stops as soon as their number is taken in hand, or its next frame would write over a number being typed. */}
      <div onFocus={onHold}>
        <SliderField
          label={p("points")}
          unit=""
          value={setup.points}
          min={POINTS[0]}
          max={POINTS[1]}
          step={1}
          digits={0}
          hint={t("experiments.chaosgame.play.points_hint", tiles)}
          onChange={(v) => onSetup({ points: Math.round(clamp(v, POINTS)) })}
        />
      </div>
      <SliderField
        label={p("share")}
        unit=""
        value={setup.share}
        min={SHARE[0]}
        max={SHARE[1]}
        step={0.001}
        digits={3}
        hint={p("share_hint")}
        marks={[shown.touch_share]}
        onChange={(v) => onSetup({ share: clamp(v, SHARE) })}
      />
      <Button
        size="sm"
        variant="secondary"
        disabled={setup.share === shown.touch_share}
        onClick={() => onSetup({ share: shown.touch_share })}
      >
        {p("touch")}
      </Button>
      <Figures
        tiles={[
          { key: "hit", label: t("experiments.chaosgame.play.hit_tile", tiles), value: shown.hit, digits: 0, unit: "" },
          ...(shown.covered === null
            ? []
            : [{ key: "covered", label: p("covered_tile"), value: 100 * shown.covered, digits: 1, unit: "%" }]),
          ...(shown.dimension === null
            ? []
            : [{ key: "dimension", label: p("dimension_tile"), value: shown.dimension, digits: 3, unit: "" }]),
        ]}
      />
    </>
  );
}

function ChaosgameCard({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.chaosgame.play.${key}`);
  const { points, ...rules } = start;
  const [rule, setRule] = useState<Omit<Setup, "points">>(rules);
  // With its fraction, or the slow first jumps would never add up to one.
  const [grown, setGrown] = useState<number>(points);
  const { running, setRunning } = useRunning({ initially: false });
  const full = grown >= POINTS[1];
  const count = Math.floor(grown);
  const track = useMemo(() => jumps({ ...rule, points: POINTS[1] }), [rule]);
  const setup: Setup = { ...rule, points: count };
  const shown = figures(setup);

  useFrameLoop(running && !full, (dt) =>
    setGrown((before) => Math.min(POINTS[1], before + dt * (PACE.first + PACE.growth * before))),
  );

  const change = ({ points: to, ...part }: Partial<Setup>) => {
    if (to !== undefined) {
      // Or the next frame would write over it.
      setRunning(false);
      setGrown(to);
    }
    // The jumps are worked out anew only for another rule, not for another number of them.
    if (Object.keys(part).length > 0) setRule((before) => ({ ...before, ...part }));
  };
  /** Another polygon: if the copies touched, they touch again. */
  const chooseSides = (sides: number) => {
    const { touch_share } = figures({ ...setup, sides, points: 0 });
    change({ sides, share: shown.contact === "touch" ? touch_share : setup.share });
  };

  useCheckSetting("chaosgame", (setting) => {
    change({
      sides: settingNumber(setting, "sides", start.sides),
      share: settingNumber(setting, "share", start.share),
      draw: drawOf(setting.draw) ?? start.draw,
      points: settingNumber(setting, "points", start.points),
      seed: settingNumber(setting, "seed", start.seed),
    });
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running && !full} onRunningChange={setRunning} started={count > 0} disabled={full} />
          <RestartButton onClick={() => setGrown(0)} onRunningChange={setRunning} />
          <IconAction
            icon={Shuffle}
            label={p("other")}
            variant="secondary"
            onClick={() => change({ seed: (setup.seed + 1) >>> 0 })}
          />
          <Button size="sm" variant="secondary" disabled={full} onClick={() => change({ points: count + 1 })}>
            {p("one")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("sides")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={String(setup.sides)}
            onChange={(v: string) => chooseSides(Number(v))}
            options={SHAPES.map((sides) => ({ value: sides, label: p(`shapes.${sides}`) }))}
          />
          <ToggleGroup
            label={p("draw")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={setup.draw}
            onChange={(v: string) => {
              const draw: Draw | undefined = drawOf(v);
              if (draw) change({ draw });
            }}
            options={DRAWS.map((draw) => ({ value: draw, label: p(`draws.${draw}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <GameView sides={setup.sides} track={track} count={count} turn={setup.draw === "in_turn"} />
            <figcaption className="text-center text-caption text-muted">
              {p(count <= FEW ? "caption_few" : "caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Controls setup={setup} onSetup={change} onHold={() => setRunning(false)} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
