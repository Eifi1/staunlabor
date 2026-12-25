import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import type { HanoiRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/hanoi";
import { ExhibitFrame } from "./exhibit-frame";
import { HanoiComputed, HanoiModel, HanoiTrick } from "./hanoi-sections";
import { CounterView, PEG_NAMES, SceneView, TimeChart } from "./hanoi-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  checkTower,
  count,
  figures,
  leastMoves,
  LEGEND_DISCS,
  LUCAS_DISCS,
  MOST_DISCS,
  MOST_PLAYED,
  moved,
  pegsAfter,
  refusal,
  topOf,
  type HanoiFigures,
} from "./simulate/hanoi";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Everything the reader sets: the tower played (each disc's peg, the smallest
 *  first, and the moves made) and the tower counted. */
interface Setup {
  pegs: number[];
  made: number;
  count: number;
}

/** Why the last tap moved nothing: a peg with no disc, or a disc onto a smaller one. */
type Note = { kind: "empty"; peg: number } | { kind: "larger"; disc: number; under: number } | null;

/** The watch's moves a second: its slider's ends and start. */
const TEMPO = { lowest: 1, highest: 20, start: 2 } as const;
/** The preview: moves a second along the shortest way, then a rest of so many moves' time. */
const PREVIEW = { rate: 3, rest: 6 } as const;

const tower = (discs: number) => Array.from({ length: discs }, () => 0);

function startOf(start: HanoiRequest): Setup {
  checkTower(start);
  return { pegs: tower(start.discs), made: 0, count: start.count };
}

/** The setup a check case asks for, over the reader's: a tower some moves along
 *  the shortest way, or a position by its pegs' letters, the smallest disc first. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const discs = Math.round(settingNumber(setting, "discs", current.pegs.length));
  const moves = Math.round(settingNumber(setting, "moves", 0));
  const word = typeof setting.pegs === "string" ? setting.pegs : null;
  const pegs = word
    ? [...word].map((letter) => PEG_NAMES.findIndex((name) => name === letter))
    : pegsAfter(discs, moves);
  return { pegs, made: word ? 0 : moves, count: Math.round(settingNumber(setting, "count", current.count)) };
}

/** A whole number written out in full, grouped as the reader's language groups
 *  thousands: 2⁶⁴ − 1 has more digits than a float keeps. */
function exact(value: bigint, locale: string): string {
  const group = /\D+/.exec(formatNumber(1_000_000, 0, locale))?.[0] ?? "";
  return value.toString().replace(/\B(?=(\d{3})+(?!\d))/g, group);
}

/**
 * The tower of Hanoi (`experiments.hanoi`): three pegs and a tower of discs to
 * move, one at a time and never a larger on a smaller, with the shortest way
 * to watch and how long a taller tower takes, from the browser port
 * (`simulate/hanoi.ts`, held to the engine by `simulate.test.ts`). No route:
 * the start comes with the defaults.
 */
export function HanoiPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.hanoi as HanoiRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? (start ? startOf(start) : null);
  return (
    <ExhibitFrame
      exhibit="hanoi"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.hanoi.at.tower")}</p>
          <p>{t("experiments.hanoi.at.least")}</p>
          <p>{t("experiments.hanoi.at.legend")}</p>
        </>
      }
      whatHappens={<HanoiModel />}
      computed={<HanoiComputed />}
      sweetSpot={<HanoiTrick discs={setup?.pegs.length ?? LUCAS_DISCS} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <HanoiPlay setup={setup} onSetup={setSetup} />
          <CountCard discs={setup.count} onDiscs={(n) => setSetup({ ...setup, count: n })} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The shortest way of the page's tower, played again and again, for the overview. */
export function HanoiPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.hanoi as HanoiRequest | undefined;
  return start ? <HanoiPlay setup={startOf(start)} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: a refusal, the disc lifted, the way watched, the
 *  tower standing, or how far it is. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  setup: Setup,
  shown: HanoiFigures,
  state: { lifted: number | null; note: Note; running: boolean; locale: string },
) {
  const n = (v: number) => formatNumber(v, 0, state.locale);
  const s = (key: string, values?: Record<string, string>) => t(`experiments.hanoi.play.status.${key}`, values);
  const goal = PEG_NAMES[shown.goal];
  if (state.note?.kind === "empty") return s("empty", { peg: PEG_NAMES[state.note.peg] });
  if (state.note?.kind === "larger") return s("larger", { disc: n(state.note.disc), under: n(state.note.under) });
  if (state.lifted !== null) return s("lifted", { disc: n(topOf(setup.pegs, state.lifted) ?? 0) });
  if (shown.solved) {
    const key = setup.made === shown.least ? "solved_least" : setup.made > shown.least ? "solved_more" : "solved";
    return s(key, { made: n(setup.made), least: n(shown.least), peg: PEG_NAMES[setup.pegs[0]] });
  }
  if (state.running) return s("watching", { left: n(shown.left), peg: goal });
  if (setup.made === 0 && shown.step === 0) return s("start");
  if (shown.step !== null)
    return s("on_way", { step: n(shown.step), least: n(shown.least), left: n(shown.left), peg: goal });
  return s("off_way", { left: n(shown.left), peg: goal });
}

/** The discs and the watch's tempo, what is happening and the figures, in the column beside the views. */
function HanoiControls({
  setup,
  shown,
  status,
  tempo,
  onDiscs,
  onTempo,
}: {
  setup: Setup;
  shown: HanoiFigures;
  status: string;
  tempo: number;
  onDiscs: (n: number) => void;
  onTempo: (v: number) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.hanoi.play.${key}`, o);
  return (
    <>
      <SliderField
        label={p("discs")}
        unit=""
        value={setup.pegs.length}
        min={1}
        max={MOST_PLAYED}
        step={1}
        digits={0}
        marks={[5, LUCAS_DISCS]}
        hint={p("discs_hint")}
        onChange={(v) => onDiscs(Math.round(Math.min(MOST_PLAYED, Math.max(1, v))))}
      />
      <SliderField
        label={p("tempo")}
        unit={p("tempo_unit")}
        value={tempo}
        min={TEMPO.lowest}
        max={TEMPO.highest}
        step={1}
        digits={0}
        marks={[TEMPO.start]}
        hint={p("tempo_hint")}
        onChange={(v) => onTempo(Math.round(Math.min(TEMPO.highest, Math.max(TEMPO.lowest, v))))}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {status}
      </p>
      <Figures
        tiles={[
          { key: "made", label: p("made_tile"), value: setup.made, digits: 0 },
          { key: "least", label: p("least_tile"), value: shown.least, digits: 0 },
          {
            key: "left",
            label: p("left_tile"),
            value: shown.left,
            digits: 0,
            note: p("left_note", { peg: PEG_NAMES[shown.goal] }),
          },
          { key: "positions", label: p("positions_tile"), value: shown.positions, digits: 0 },
        ]}
      />
    </>
  );
}

function HanoiPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [lifted, setLifted] = useState<number | null>(null);
  const [note, setNote] = useState<Note>(null);
  const [clock, setClock] = useState(0);
  const [tempo, setTempo] = useState<number>(TEMPO.start);
  const n = setup.pegs.length;
  const least = Number(leastMoves(n));
  const shownStep = preview ? Math.min(least, Math.floor(clock * PREVIEW.rate) % (least + PREVIEW.rest)) : null;
  const pegs = shownStep === null ? setup.pegs : pegsAfter(n, shownStep);
  const shown = figures(pegs);

  // The watch: the shortest way's moves at the tempo, from wherever the tower stands.
  useFrameLoop(running, (dt) => {
    if (preview) {
      setClock((c) => c + dt);
      return;
    }
    let left = clock + dt;
    let next = setup.pegs;
    let made = setup.made;
    for (let best = figures(next).best; best && left >= 1 / tempo; best = figures(next).best) {
      next = moved(next, best.source, best.target);
      made += 1;
      left -= 1 / tempo;
    }
    setClock(left);
    if (made !== setup.made) onSetup?.({ ...setup, pegs: next, made });
    if (figures(next).solved) setRunning(false);
  });

  /** Any change but a move: the lifted disc put back, the last refusal forgotten. */
  const settle = () => {
    setLifted(null);
    setNote(null);
    setClock(0);
  };
  const tap = (peg: number) => {
    setRunning(false);
    if (lifted === null) {
      const top = topOf(setup.pegs, peg);
      setNote(top === null ? { kind: "empty", peg } : null);
      if (top !== null) setLifted(peg);
      return;
    }
    setLifted(null);
    if (peg === lifted) return;
    const why = refusal(setup.pegs, lifted, peg);
    const disc = topOf(setup.pegs, lifted) ?? 0;
    setNote(why === "larger" ? { kind: "larger", disc, under: topOf(setup.pegs, peg) ?? 0 } : null);
    if (why === null) onSetup?.({ ...setup, pegs: moved(setup.pegs, lifted, peg), made: setup.made + 1 });
  };
  const step = () => {
    settle();
    if (shown.best)
      onSetup?.({ ...setup, pegs: moved(setup.pegs, shown.best.source, shown.best.target), made: setup.made + 1 });
  };
  const restart = (discs: number) => {
    setRunning(false);
    settle();
    onSetup?.({ ...setup, pegs: tower(discs), made: 0 });
  };

  // A check case's "Set it up": its tower, how far along, and the tower counted.
  useCheckSetting("hanoi", (setting) => {
    if (preview || !onSetup) return false;
    setRunning(false);
    settle();
    onSetup(setupFrom(setup, setting));
    return true;
  });

  const scene = (
    <SceneView
      pegs={pegs}
      lifted={preview ? null : lifted}
      made={shownStep ?? setup.made}
      least={least}
      onTap={preview ? undefined : tap}
    />
  );
  if (preview || !onSetup) return scene;

  const p = (key: string) => t(`experiments.hanoi.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running}
            onRunningChange={(r) => {
              settle();
              setRunning(r);
            }}
            started={setup.made > 0}
            disabled={shown.solved}
          />
          <Button variant="secondary" size="sm" disabled={shown.solved || running} onClick={step}>
            {p("step")}
          </Button>
          <RestartButton onClick={() => restart(n)} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <CounterView shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.hanoi.counter.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <HanoiControls
            setup={setup}
            shown={shown}
            status={statusOf(t, setup, shown, { lifted, note, running, locale })}
            tempo={tempo}
            onDiscs={(d) => restart(d)}
            onTempo={setTempo}
          />
        </div>
      </div>
    </WidgetCard>
  );
}

/** How long a tower takes at one move a second, from one disc to the legend's sixty-four. */
function CountCard({ discs, onDiscs }: { discs: number; onDiscs: (n: number) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const c = count(discs);
  const q = (key: string, o?: Record<string, string>) => t(`experiments.hanoi.count.${key}`, o);
  const time = `${formatSig(c.span.value, locale)} ${q(`units.${c.span.unit}`)}`;
  const said = q("status", { n: formatNumber(discs, 0, locale), moves: exact(c.moves, locale), time });
  const beyond = c.beyond === null ? "" : ` ${q(`beyond.${c.beyond}`, { times: formatSig(c.universes, locale, 3) })}`;
  return (
    <WidgetCard title={q("title")} hint={q("hint")}>
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <TimeChart counted={c} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.hanoi.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={q("discs")}
            unit=""
            value={discs}
            min={1}
            max={MOST_DISCS}
            step={1}
            digits={0}
            marks={[5, LUCAS_DISCS, LEGEND_DISCS]}
            hint={q("discs_hint")}
            onChange={(v) => onDiscs(Math.round(Math.min(MOST_DISCS, Math.max(1, v))))}
          />
          <p className="text-sm font-medium text-primary" role="status">
            {said + beyond}
          </p>
        </div>
      </div>
    </WidgetCard>
  );
}
