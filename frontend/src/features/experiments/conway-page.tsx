import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { Button, Select, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ConwayRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { ConwayComputed, ConwayModel, ConwayTrick } from "./conway-sections";
import { CountChart, FieldView } from "./conway-views";
import { CHECKS } from "./checks/conway";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  FIELD_H,
  FIELD_W,
  Life,
  MOST_CELLS,
  MOST_GENERATIONS,
  PATTERNS,
  SETTLED_DENSITY,
  shown,
  start,
  type Cell,
  type LifeFigures,
  type Pattern,
} from "./simulate/conway";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.conway.play.status",
  widest: {
    changing: { g: "0'000", n: "000" },
  },
};

/** What the reader starts from: the engine's setup, or the cells drawn into the field. */
interface Start {
  setup: ConwayRequest;
  drawn: readonly Cell[] | null;
}

/** Generations a second: slow enough to follow a glider, fast enough for a soup's thousands. */
const SPEEDS = [10, 30, 120] as const;
type Speed = (typeof SPEEDS)[number];
const SPEED_WORDS: Record<Speed, string> = { 10: "slow", 30: "medium", 120: "fast" };
/** The most generations a frame takes: a slow frame catches up over the next ones. */
const MOST_A_FRAME = 8;
/** The density slider's ends, %. */
const DENSITY = { lowest: 5, highest: 95 } as const;
/** The preview's loop: the R-pentomino at thirty generations a second, again after 600. */
const PREVIEW = { rate: 30, loop: 600 } as const;

const inField = ([x, y]: Cell) => x >= 0 && x < FIELD_W && y >= 0 && y < FIELD_H;
const firstCells = (s: Start): Cell[] => (s.drawn ? [...s.drawn] : start(s.setup));
const lifeOf = (s: Start) => new Life(firstCells(s), s.setup.torus);

/** What a frame shows: the cells in the field, every count so far, the figures, whether it may go on. */
interface Shot {
  cells: Cell[];
  counts: number[];
  shown: LifeFigures;
  open: boolean;
}

const shotOf = (life: Life, torus: boolean): Shot => ({
  cells: life.cells().filter(inField),
  counts: life.counts.slice(),
  shown: shown(life, torus),
  open: life.open,
});

/** The setup a check case asks for, over the reader's: its pattern, world, seed and density. */
function setupFrom(current: ConwayRequest, setting: CheckSetting): ConwayRequest {
  const pattern = PATTERNS.find((p) => p === setting.pattern) ?? current.pattern;
  const torus = setting.world === "torus" ? true : setting.world === "plane" ? false : current.torus;
  return {
    pattern,
    torus,
    seed: Math.round(settingNumber(setting, "seed", current.seed)),
    density: settingNumber(setting, "density", current.density),
  };
}

/** The history, stepped as the frames come and as the buttons ask; `reset` starts it again. */
function useLife(first: Start) {
  const life = useRef<Life | null>(null);
  const owed = useRef(0);
  const [shot, setShot] = useState<Shot>(() => shotOf(lifeOf(first), first.setup.torus));
  const reset = (next: Start) => {
    life.current = lifeOf(next);
    owed.current = 0;
    setShot(shotOf(life.current, next.setup.torus));
  };
  /** `generations` more, as far as the engine's bounds allow; whether it may still go on. */
  const take = (generations: number): boolean => {
    const l = (life.current ??= lifeOf(first));
    for (let i = 0; i < generations && l.open; i++) l.advance();
    setShot(shotOf(l, first.setup.torus));
    return l.open;
  };
  /** The cells in the field now, as the latest step or edit left them (two quick edits see each other). */
  const now = (): Cell[] => (life.current ?? lifeOf(first)).cells().filter(inField);
  /** Steps worth `seconds` at `rate` a second, at most a few a frame. */
  const play = (seconds: number, rate: number): boolean => {
    owed.current = Math.min(owed.current + seconds * rate, MOST_A_FRAME);
    const n = Math.floor(owed.current);
    owed.current -= n;
    return n > 0 ? take(n) : true;
  };
  return { shot, reset, take, play, now };
}

/**
 * The Game of Life (`experiments.conway`): a field of cells and Conway's four
 * rules, a pattern or a soup to start from, cells to draw in, the history run
 * on and what it shows. From the browser port (`simulate/conway.ts`, held to the
 * engine by `simulate.test.ts`). No route: the start comes with the defaults.
 * Nothing is held back: the verdicts appear as the generations show them.
 */
export function ConwayPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const setup = (defaults.data?.conway as ConwayRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="conway"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.conway.at.field")}</p>
          <p>{t("experiments.conway.at.play")}</p>
          <p>{t("experiments.conway.at.conway")}</p>
        </>
      }
      whatHappens={<ConwayModel />}
      computed={<ConwayComputed />}
      sweetSpot={<ConwayTrick />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ConwayPlay first={{ setup, drawn: null }} />
      )}
    </ExhibitFrame>
  );
}

/** The R-pentomino seething, again and again, for the overview. */
export function ConwayPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const setup = defaults.data?.conway as ConwayRequest | undefined;
  return setup ? <ConwayPlay first={{ setup, drawn: null }} preview paused={paused} /> : <PreviewPending />;
}

type Say = (key: string, o?: Record<string, string>) => string;

/** A spaceship's speed as a share of a cell a generation: `c/4`, `c/2`, `2c/5`. */
function speedOf(cells: number, period: number): string {
  const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
  const k = gcd(cells, period);
  return `${cells / k === 1 ? "" : cells / k}c/${period / k}`;
}

/** What the reader is told: empty, how far, what the history shows, or where the page stops. */
function statusOf(say: Say, shot: Shot, locale: string): string {
  const { shown: s } = shot;
  const n = (v: number) => formatNumber(v, 0, locale);
  const v = s.verdict;
  if (s.generation === 0 && s.cells === 0) return say("empty");
  if (!v) {
    if (!shot.open) {
      return s.generation >= MOST_GENERATIONS
        ? say("capped_generations", { max: n(MOST_GENERATIONS) })
        : say("capped_cells", { max: n(MOST_CELLS) });
    }
    return s.generation === 0
      ? say("start", { n: n(s.cells) })
      : say("changing", { g: n(s.generation), n: n(s.cells) });
  }
  const at = n(v.start);
  if (v.kind === "dies") return say("dies", { at });
  if (v.kind === "still") return say("still", { at, n: n(s.cells) });
  if (v.kind === "oscillates") return say("oscillates", { at, p: n(v.period), n: n(s.cells) });
  if (v.kind === "moves")
    return say("moves", { p: n(v.period), v: speedOf(Math.max(Math.abs(v.dx), Math.abs(v.dy)), v.period) });
  if (v.kind === "grows") return say("grows", { p: n(v.period), k: n(v.more) });
  return v.period === 1 ? say("settles_one", { at, n: n(s.cells) }) : say("settles", { at, p: n(v.period) });
}

/** The pattern, the field's edge and the pace, above the views. */
function Choices(props: {
  first: Start;
  onStart: (next: Start) => void;
  speed: Speed;
  onSpeed: (next: Speed) => void;
}) {
  const { t } = useTranslation();
  const { first, onStart } = props;
  const p = (key: string) => t(`experiments.conway.play.${key}`);
  const pattern = first.drawn ? "drawn" : first.setup.pattern;
  return (
    <div className="flex flex-wrap items-end gap-3">
      <Select
        label={p("pattern")}
        value={pattern}
        onChange={(e) => {
          const next = PATTERNS.find((q) => q === e.target.value);
          if (next) onStart({ setup: { ...first.setup, pattern: next as Pattern }, drawn: null });
        }}
      >
        {PATTERNS.map((q) => (
          <option key={q} value={q}>
            {t(`experiments.conway.patterns.${q}`)}
          </option>
        ))}
        {first.drawn && (
          <option value="drawn" disabled>
            {t("experiments.conway.patterns.drawn")}
          </option>
        )}
      </Select>
      <ToggleGroup
        label={p("world")}
        labelPlacement="above"
        size="sm"
        value={first.setup.torus ? "torus" : "plane"}
        onChange={(w: string) => onStart({ ...first, setup: { ...first.setup, torus: w === "torus" } })}
        options={[
          { value: "plane", label: t("experiments.conway.worlds.plane") },
          { value: "torus", label: t("experiments.conway.worlds.torus") },
        ]}
      />
      <SpeedToggle
        speeds={SPEEDS}
        value={props.speed}
        onChange={props.onSpeed}
        labelOf={(s) => p(`speeds.${SPEED_WORDS[s]}`)}
      />
    </div>
  );
}

/** The soup's density (for a soup), the status and the figures, in the column beside the views. */
function Controls({ first, onStart, shot }: { first: Start; onStart: (next: Start) => void; shot: Shot }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.conway.play.${key}`, o);
  const s = shot.shown;
  const soup = first.setup.pattern === "soup" && !first.drawn;
  return (
    <>
      {soup && (
        <SliderField
          label={p("density")}
          unit="%"
          value={first.setup.density * 100}
          min={DENSITY.lowest}
          max={DENSITY.highest}
          step={5}
          digits={0}
          marks={[30]}
          hint={p("density_hint")}
          onChange={(v) => onStart({ ...first, setup: { ...first.setup, density: Math.round(v) / 100 } })}
        />
      )}
      <StatusLine room={ROOM}>
        {statusOf((key, o) => t(`experiments.conway.play.status.${key}`, o), shot, locale)}
      </StatusLine>
      <Figures
        tiles={[
          { key: "generation", label: p("generation"), value: s.generation, digits: 0 },
          { key: "cells", label: p("cells"), value: s.cells, digits: 0 },
          {
            key: "peak",
            label: p("peak"),
            value: s.peak,
            digits: 0,
            note: p("peak_note", { g: formatNumber(s.peak_at, 0, locale) }),
          },
          ...(s.density === null
            ? []
            : [
                {
                  key: "density",
                  label: p("density_tile"),
                  value: 100 * s.density,
                  digits: 2,
                  unit: "%",
                  note: p("density_note", { rho: formatNumber(100 * SETTLED_DENSITY, 3, locale) }),
                },
              ]),
        ]}
      />
    </>
  );
}

function ConwayPlay({ first: given, preview = false, paused = false }: { first: Start } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [first, setFirst] = useState<Start>(given);
  const [speed, setSpeed] = useState<Speed>(SPEEDS[1]);
  const { shot, reset, take, play, now } = useLife(first);

  useFrameLoop(running, (dt) => {
    if (preview) {
      if (shot.shown.generation >= PREVIEW.loop) reset(first);
      else play(dt, PREVIEW.rate);
      return;
    }
    if (!play(dt, speed)) setRunning(false);
  });

  /** A new start: its first generation, the history from naught. */
  const restart = (next: Start) => {
    setFirst(next);
    reset(next);
  };
  /** A cell toggled (or drawn alive): the field as it stands, with the change, the new start. */
  const edit = (x: number, y: number, alive?: boolean) => {
    const cells = now();
    const here = cells.some(([a, b]) => a === x && b === y);
    if (alive === here) return;
    const drawn = here ? cells.filter(([a, b]) => a !== x || b !== y) : [...cells, [x, y] as const];
    restart({ ...first, drawn });
  };

  // A check case's "Set it up": its pattern, world, seed and density, running.
  useCheckSetting("conway", (setting) => {
    if (preview) return false;
    restart({ setup: setupFrom(first.setup, setting), drawn: null });
    setRunning(true);
    return true;
  });

  if (preview) return <FieldView cells={shot.cells} />;

  const p = (key: string) => t(`experiments.conway.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running}
            onRunningChange={setRunning}
            started={shot.shown.generation > 0}
            disabled={!shot.open}
          />
          <RestartButton labels={{ restart: p("again") }} onClick={() => reset(first)} onRunningChange={setRunning} />
          <IconAction
            icon={Shuffle}
            label={p("new")}
            variant="secondary"
            onClick={() =>
              restart({ setup: { ...first.setup, pattern: "soup", seed: (first.setup.seed + 1) >>> 0 }, drawn: null })
            }
          />
          <Button variant="secondary" size="sm" aria-label={p("step")} disabled={!shot.open} onClick={() => take(1)}>
            +1
          </Button>
          <Button
            variant="secondary"
            size="sm"
            aria-label={p("hundred")}
            disabled={!shot.open}
            onClick={() => take(100)}
          >
            +100
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <Choices first={first} onStart={restart} speed={speed} onSpeed={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <FieldView cells={shot.cells} onToggle={(x, y) => edit(x, y)} onPaint={(x, y) => edit(x, y, true)} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <CountChart counts={shot.counts} verdict={shot.shown.verdict} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.conway.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Controls first={first} onStart={restart} shot={shot} />
        </div>
      </div>
    </WidgetCard>
  );
}
