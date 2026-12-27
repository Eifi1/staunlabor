import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { Button, splitPowerOfTen, superscriptNumber, Switch, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ZeroknowledgeRequest } from "@/shared/types/experiments";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/zeroknowledge";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  borders,
  covered,
  figures,
  MAPS,
  MOST_ROUNDS,
  playOn,
  PROVERS,
  seen,
  type MapName,
  type ProofFigures,
  type Prover,
  type Setup,
} from "./simulate/zeroknowledge";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { ZeroknowledgeComputed, ZeroknowledgeModel, ZeroknowledgeTrick } from "./zeroknowledge-sections";
import { ChanceChart, ChanceKey, MapView, NotesView } from "./zeroknowledge-views";

/** Running, a round takes so many seconds. */
const BEAT_S = 0.9;
/** In the preview it takes longer, with the caps down for the first part of it. */
const PREVIEW = { beat_s: 1.2, covered: 0.3, rounds: 60 };
/** So many rounds at one press. */
const SERIES = 20;
/** Below this many per cent the page only says so. */
const TINY_PERCENT = 0.01;

const MAP_NAMES = Object.keys(MAPS) as MapName[];

function useWords() {
  const { t } = useTranslation();
  return (key: string, o?: Record<string, string>) => t(`experiments.zeroknowledge.play.${key}`, o);
}

/**
 * Proving without telling (`experiments.zeroknowledge`): a map coloured in secret, two caps lifted at a border in every round, by
 * somebody who knows the colouring or by a cheat, from the browser port (`simulate/zeroknowledge.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function ZeroknowledgePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.zeroknowledge as ZeroknowledgeRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="zeroknowledge"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.zeroknowledge.at.game")}</p>
          <p>{t("experiments.zeroknowledge.at.try")}</p>
        </>
      }
      whatHappens={<ZeroknowledgeModel />}
      computed={<ZeroknowledgeComputed />}
      sweetSpot={<ZeroknowledgeTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ProofPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** Round after round, a border's two caps lifted and put back, for the overview. */
export function ZeroknowledgePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.zeroknowledge as ZeroknowledgeRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(PREVIEW.covered * PREVIEW.beat_s);
  useFrameLoop(running, (dt) => setClock((was) => was + dt));
  const asked = useMemo(() => playOn(start, [], PREVIEW.rounds), [start]);
  const beats = clock / PREVIEW.beat_s;
  const turn = Math.floor(beats) % asked.length;
  const open = beats % 1 >= PREVIEW.covered;
  return <MapView map={start.map} colours={covered(start, turn)} asked={open ? asked[turn] : -1} />;
}

/** Which sentence says how far the proof has come. */
function statusKey({ rounds, caught, cheat_percent }: ProofFigures): string {
  if (rounds === 0) return "start";
  if (caught > 0) return "caught";
  return cheat_percent < TINY_PERCENT ? "passed_tiny" : "passed";
}

function useStatus(setup: Setup, shown: ProofFigures, running: boolean): string {
  const p = useWords();
  const locale = useLocale();
  if (running) return p("status.running");
  const { rounds, cheat_percent, known, countries } = shown;
  const said = p(`status.${statusKey(shown)}`, {
    round: String(rounds),
    percent: formatNumber(cheat_percent, cheat_percent < 1 ? 2 : 1, locale),
  });
  if (setup.shuffle || rounds === 0) return said;
  const notes = known === countries ? "known_all" : "known_some";
  return `${said} ${p(`status.${notes}`, { known: String(known), countries: String(countries) })}`;
}

/** A chance as a tile: plain from a hundredth of a percent on, below that with a power of ten. */
function chanceTile(key: string, label: string, percent: number): Tile {
  if (percent >= TINY_PERCENT) return { key, label, value: percent, digits: percent < 1 ? 2 : 1, unit: "%" };
  const { mantissa, exponent } = splitPowerOfTen(percent, { digits: 1 });
  return { key, label, value: mantissa, digits: 1, unit: `· 10${superscriptNumber(exponent)}\u00a0%` };
}

function ProofTiles({ shown }: { shown: ProofFigures }) {
  const p = useWords();
  return (
    <Figures
      tiles={[
        { key: "rounds", label: p("rounds_tile"), value: shown.rounds, digits: 0 },
        chanceTile("cheat", p("cheat_tile"), shown.cheat_percent),
        chanceTile("half", p("half_tile"), shown.half_percent),
        { key: "needed", label: p("needed_tile"), value: shown.needed, digits: 0 },
      ]}
    />
  );
}

/** The proof on the table: its setup and the borders asked for so far. */
function useProof(start: Setup) {
  const { running: wanted, setRunning } = useRunning({ initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  const [asked, setAsked] = useState<number[]>(() => playOn(start, [], start.rounds));
  const [waited, setWaited] = useState(0);
  const shown = useMemo(() => figures(setup, asked), [setup, asked]);
  const over = shown.caught > 0 || asked.length >= MOST_ROUNDS;
  const running = wanted && !over;
  const more = (rounds: number) => setAsked(playOn(setup, asked, rounds));
  useFrameLoop(running, (dt) => {
    const rounds = Math.floor((waited + dt) / BEAT_S);
    setWaited(waited + dt - rounds * BEAT_S);
    if (rounds > 0) more(rounds);
  });
  /** Another proof: nothing asked for yet, or so many rounds of it. */
  const begin = (next: Setup) => {
    setRunning(false);
    setSetup(next);
    setAsked(playOn(next, [], next.rounds));
  };
  return {
    setup,
    asked,
    shown,
    over,
    running,
    choose: (change: Partial<Setup>) => begin({ ...setup, rounds: 0, ...change }),
    /** The same people and map, but everything drawn anew. */
    restart: () => begin({ ...setup, rounds: 0, seed: Math.floor(Math.random() * 2 ** 32) }),
    ask: (border: number) => {
      setRunning(false);
      if (!over) setAsked([...asked, border]);
    },
    play: (rounds: number) => {
      setRunning(false);
      more(rounds);
    },
    run: (on: boolean) => {
      // The first round comes at once, or nothing would seem to happen.
      if (on && !over) more(1);
      setWaited(0);
      setRunning(on);
    },
  };
}

type Proof = ReturnType<typeof useProof>;

function ProofControls({ proof, peek, onPeek }: { proof: Proof; peek: boolean; onPeek: (on: boolean) => void }) {
  const p = useWords();
  const { setup, choose } = proof;
  const cheats = setup.prover === "cheats";
  return (
    <>
      <ToggleGroup
        label={p("prover")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.prover}
        onChange={(prover: Prover) => choose({ prover, shuffle: true })}
        options={PROVERS.map((value) => ({ value, label: p(`provers.${value}`) }))}
      />
      <ToggleGroup
        label={p("map")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.map}
        onChange={(map: MapName) => choose({ map })}
        options={MAP_NAMES.map((value) => ({
          value,
          label: p("map_borders", { borders: String(borders(value).length) }),
        }))}
      />
      <Switch
        label={p("shuffle")}
        description={p(cheats ? "shuffle_cheat" : "shuffle_hint")}
        checked={setup.shuffle}
        disabled={cheats}
        onCheckedChange={(shuffle) => choose({ shuffle })}
      />
      <Switch label={p("peek")} description={p("peek_hint")} checked={peek} onCheckedChange={onPeek} />
    </>
  );
}

function ProofPlay({ start }: { start: Setup }) {
  const p = useWords();
  const proof = useProof(start);
  const { setup, asked, shown, over, running } = proof;
  const [peek, setPeek] = useState(false);
  const status = useStatus(setup, shown, running);
  const turn = Math.max(0, asked.length - 1);
  const colours = useMemo(() => covered(setup, turn), [setup, turn]);
  const notes = useMemo(() => seen(setup, asked), [setup, asked]);

  useCheckSetting("zeroknowledge", (setting) => {
    setPeek(false);
    proof.choose({
      map: MAP_NAMES.find((map) => map === setting.map) ?? setup.map,
      prover: PROVERS.find((prover) => prover === setting.prover) ?? setup.prover,
      shuffle: settingNumber(setting, "shuffle", 1) === 1,
      seed: settingNumber(setting, "seed", setup.seed),
      rounds: settingNumber(setting, "rounds", 0),
    });
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running}
            started={asked.length > 0 && !over}
            disabled={over}
            onRunningChange={proof.run}
          />
          <RestartButton disabled={asked.length === 0} onClick={proof.restart} />
          <IconAction
            icon={Shuffle}
            label={p("ask")}
            variant="secondary"
            disabled={over}
            onClick={() => proof.play(1)}
          />
          <Button variant="secondary" size="sm" disabled={over} onClick={() => proof.play(SERIES)}>
            {p("series", { rounds: String(SERIES) })}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <MapView
              map={setup.map}
              colours={colours}
              asked={asked.at(-1) ?? -1}
              peek={peek}
              onAsk={over ? undefined : proof.ask}
            />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2">
            <NotesView map={setup.map} seen={notes} known={!setup.shuffle} />
            <figcaption className="text-center text-caption text-muted">
              {p(setup.shuffle ? "notes_caption" : "notes_caption_known")}
            </figcaption>
          </figure>
          <figure className="space-y-2">
            <ChanceChart shown={shown} />
            <figcaption className="space-y-2">
              <ChanceKey />
              <p className="text-center text-caption text-muted">{p("chart_caption")}</p>
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <ProofControls proof={proof} peek={peek} onPeek={setPeek} />
          <ProofTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
