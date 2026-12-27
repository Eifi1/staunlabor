import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { GroverRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/grover";
import { ExhibitFrame } from "./exhibit-frame";
import { GroverComputed, GroverModel, GroverTrick } from "./grover-sections";
import { percent, percentDigits, useRounds } from "./grover-state";
import { ChanceChart, SceneView } from "./grover-views";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  figures,
  fullBoxes,
  LEAST_QUBITS,
  measure,
  MOST_HITS,
  MOST_QUBITS,
  walk,
  type GroverFigures,
  type Setup,
} from "./simulate/grover";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.grover.play.status",
  widest: {
    flipped: { under_way: "00", chance: "00.00" },
    past: { rounds: "00" },
    spoiled: { rounds: "00", chance: "00.0" },
  },
};

const clamp = (v: number, lo: number, hi: number) => Math.round(Math.min(hi, Math.max(lo, v)));

/** The setup within its bounds: a box beyond the last one is the last one. */
const inBounds = ({ qubits, hits, box }: Setup): Setup => {
  const kept = clamp(qubits, LEAST_QUBITS, MOST_QUBITS);
  return { qubits: kept, hits: clamp(hits, 1, MOST_HITS), box: clamp(box, 1, 2 ** kept) };
};

/**
 * Grover's search (`experiments.grover`): boxes as bars, flipped and mirrored round by round, and a measurement when
 * the reader dares, from the browser port (`simulate/grover.ts`, held to the engine by `simulate.test.ts`). No route:
 * the start comes with the defaults. Nothing is held: a button goes to the best round.
 */
export function GroverPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.grover as GroverRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="grover"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.grover.at.boxes")}</p>
          <p>{t("experiments.grover.at.machine")}</p>
          <p>{t("experiments.grover.at.you")}</p>
        </>
      }
      whatHappens={<GroverModel />}
      computed={<GroverComputed />}
      sweetSpot={<GroverTrick />}
    >
      {start ? <GroverPlay start={start} /> : <BuildPending pending={defaults.isPending} error={defaults.error} />}
    </ExhibitFrame>
  );
}

/** Sixteen boxes, flipped and mirrored to the best round, again and again, for the overview. */
export function GroverPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.grover as GroverRequest | undefined;
  return start ? <GroverPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** Which line says how the search stands after `half` half rounds. */
function statusKey(shown: GroverFigures, half: number): string {
  const { best, best_chance, chance } = shown;
  if (half % 2 === 1) return "flipped";
  if (best === 0) return "useless";
  const round = half / 2;
  if (round === 0) return "start";
  if (round < best) return "climb";
  if (round === best) return "best";
  if (chance >= best_chance - 1e-9) return "again";
  return chance < best_chance / 2 ? "spoiled" : "past";
}

/** How many boxes, how many of them full, and where the first full one stands. */
function GroverControls({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.grover.play.${key}`, o);
  const boxes = 2 ** setup.qubits;
  const change = (next: Partial<Setup>) => onSetup(inBounds({ ...setup, ...next }));
  return (
    <>
      <SliderField
        label={p("qubits")}
        unit=""
        value={setup.qubits}
        min={LEAST_QUBITS}
        max={MOST_QUBITS}
        step={1}
        digits={0}
        marks={[4, 6, 20]}
        hint={p("qubits_hint", { boxes: formatNumber(boxes, 0, locale) })}
        onChange={(qubits) => change({ qubits })}
      />
      <SliderField
        label={p("hits")}
        unit=""
        value={setup.hits}
        min={1}
        max={MOST_HITS}
        step={1}
        digits={0}
        hint={p("hits_hint")}
        onChange={(hits) => change({ hits })}
      />
      <SliderField
        label={p("box")}
        unit=""
        value={setup.box}
        min={1}
        max={boxes}
        step={1}
        digits={0}
        hint={p("box_hint")}
        onChange={(box) => change({ box })}
      />
    </>
  );
}

/** The figures; once measured there is no chance left to measure with. */
function GroverTiles({ shown, measured }: { shown: GroverFigures; measured: boolean }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.grover.play.${key}`);
  const share = (key: "chance" | "classical" | "best_chance") => ({
    key,
    label: p(key),
    value: 100 * shown[key],
    digits: percentDigits(shown[key]),
    unit: "%",
  });
  return (
    <Figures
      tiles={[
        { key: "boxes", label: p("boxes"), value: shown.boxes, digits: 0 },
        { key: "asked", label: p("asked"), value: shown.asked, digits: 0 },
        { ...share("chance"), value: measured ? null : 100 * shown.chance },
        share("classical"),
        { key: "best", label: p("best"), value: shown.best, digits: 0 },
        share("best_chance"),
        { key: "classical_mean", label: p("classical_mean"), value: shown.classical_mean, digits: 1 },
      ]}
    />
  );
}

function GroverPlay({ start, preview = false, paused = false }: { start: GroverRequest } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [setup, setSetup] = useState<Setup>({ qubits: start.qubits, hits: start.hits, box: start.box });
  /** The box the last measurement gave, and how many there have been: each has a seed of its own. */
  const [opened, setOpened] = useState<number | null>(null);
  const [tries, setTries] = useState(0);

  const { best, last } = useMemo(() => figures(setup, 0), [setup]);
  const states = useMemo(() => walk(setup, 2 * last), [setup, last]);
  const rounds = useRounds({ best, most: 2 * last, preview, paused });
  const { half, from, share, fast, stand } = rounds;
  const shown = useMemo(() => figures(setup, half), [setup, half]);

  const change = (next: Setup, halves = 0) => {
    setSetup(next);
    setOpened(null);
    stand(halves);
  };
  /** After a measurement every other amplitude is gone, so the next step starts anew. */
  const onwards = (act: () => void) => {
    setOpened(null);
    act();
  };
  const look = () => {
    stand(half);
    setOpened(measure(setup, states[half], start.seed + tries));
    setTries(tries + 1);
  };

  // A check case's "Set it up": its boxes, and its rounds done.
  useCheckSetting("grover", (setting) => {
    if (preview) return false;
    const n = (key: string, fallback: number) => settingNumber(setting, key, fallback);
    const next = inBounds({
      qubits: n("qubits", setup.qubits),
      hits: n("hits", setup.hits),
      box: n("box", setup.box),
    });
    change(next, 2 * clamp(n("rounds", 0), 0, figures(next, 0).last));
    return true;
  });

  const scene = (
    <SceneView
      setup={setup}
      from={states[from]}
      to={states[Math.min(from + 1, states.length - 1)]}
      share={share}
      opened={opened}
    />
  );
  if (preview) return scene;

  const p = (key: string, o?: Record<string, string>) => t(`experiments.grover.play.${key}`, o);
  const n = (v: number) => formatNumber(v, 0, locale);
  const words = {
    rounds: n(Math.floor(half / 2)),
    under_way: n(shown.asked),
    chance: percent(shown.chance, locale),
    best: n(best),
    top: percent(shown.best_chance, locale),
    boxes: n(shown.boxes),
    hits: n(setup.hits),
    box: opened === null ? "" : n(opened),
  };
  const line =
    opened !== null ? (fullBoxes(setup).includes(opened) ? "found" : "missed") : fast ? "fast" : statusKey(shown, half);
  const atBest = opened === null && half === 2 * best;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={rounds.running}
            onRunningChange={(on) => {
              setOpened(null);
              rounds.run(on, opened === null ? half : 0);
            }}
            started={half > 0 && opened === null}
          />
          <RestartButton onClick={() => onwards(() => rounds.run(rounds.running, 0))} />
          <Button
            variant="secondary"
            size="sm"
            disabled={opened === null && half >= 2 * last}
            onClick={() => onwards(() => (opened === null ? rounds.goTo(half + 1) : rounds.goTo(1, 0)))}
          >
            {p(opened === null && half % 2 === 1 ? "mirror" : "flip")}
          </Button>
          <Button size="sm" disabled={opened !== null} onClick={look}>
            {p("measure")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <Button
            variant="secondary"
            size="sm"
            disabled={best === 0 || atBest}
            onClick={() => onwards(() => rounds.goTo(2 * best, opened === null && half < 2 * best ? half : 0))}
          >
            {p("to_best")}
          </Button>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <ChanceChart setup={setup} last={last} best={best} round={Math.floor(half / 2)} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.grover.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine room={ROOM}>{p(`status.${line}`, words)}</StatusLine>
          <GroverControls setup={setup} onSetup={(next) => change(next)} />
          <GroverTiles shown={shown} measured={opened !== null} />
        </div>
      </div>
    </WidgetCard>
  );
}
