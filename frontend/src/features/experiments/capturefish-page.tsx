import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Dices } from "lucide-react";
import { useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { CapturefishRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { CapturefishComputed, CapturefishModel, CapturefishTrick } from "./capturefish-sections";
import { LakeView, NetsView } from "./capturefish-views";
import { useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/capturefish";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  CAUGHT,
  FISH,
  LOST_PCT,
  MARKED,
  READY,
  corrected,
  estimate,
  figures,
  haul,
  limits,
  type Haul,
} from "./simulate/capturefish";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay. */
const ROOM: Room = {
  at: "experiments.capturefish.status",
  widest: { latest: { number: "000", found: "00", fish: "0'000" } },
};

type Setup = CapturefishRequest;

/** While it runs, nets pass every so many seconds: one at first, later about a tenth of those already drawn. */
const STEP_S = 0.9;
const MOST_NETS = 500;
/** The visitor's own count: so many fish marked or caught at most. */
const OWN: readonly [number, number] = [1, 5000];

const further = (nets: number) => Math.min(MOST_NETS, nets + Math.max(1, Math.floor(nets / 10)));
const whole = (value: number, [low, high]: readonly [number, number]) =>
  Math.min(high, Math.max(low, Math.round(value)));
const within = (value: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, value));

/** The lake as the reader set it, the nets so far, and how often it was begun anew: every beginning has nets of its own. */
interface Play {
  setup: Setup;
  round: number;
  nets: readonly Haul[];
}

/** The same lake with so many nets. */
function drawn(play: Play, nets: number): Play {
  const more = Array.from({ length: nets - play.nets.length }, (_, i) =>
    haul(play.setup, play.round * MOST_NETS + play.nets.length + i),
  );
  return { ...play, nets: [...play.nets, ...more] };
}

const opened = (setup: Setup, round = 0): Play => drawn({ setup, round, nets: [] }, 1);

/** The visitor's own count: how many he marked, how many he caught, and how many of these wore a mark. */
interface Own {
  marked: number;
  caught: number;
  found: number;
}

/**
 * Counting fish without catching them all (`experiments.capturefish`): a lake with marked fish and a second net, again and again, and
 * what each net makes of the lake; the reader changes the lake, the marks, the net, how readily marked fish are caught and how many marks
 * are lost, or puts in a count of his own. From the browser port (`simulate/capturefish.ts`, held to the engine by `simulate.test.ts`).
 * No route; nothing stored or sent.
 */
export function CapturefishPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.capturefish;
  return (
    <ExhibitFrame
      exhibit="capturefish"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.capturefish.at.lake")}</p>
          <p>{t("experiments.capturefish.at.do")}</p>
        </>
      }
      whatHappens={<CapturefishModel />}
      computed={<CapturefishComputed />}
      sweetSpot={<CapturefishTrick start={start} />}
    >
      {start ? <CapturefishPlay start={start} /> : <BuildPending pending={defaults.isPending} error={defaults.error} />}
    </ExhibitFrame>
  );
}

function CapturefishPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.capturefish.play.${key}`);
  const { running, setRunning } = useRunning({ initially: false });
  const [play, setPlay] = useState(() => opened(start));
  const [own, setOwn] = useState<Own>({ marked: 100, caught: 100, found: 10 });
  const waited = useRef(0);
  const { setup, round, nets } = play;
  const done = nets.length >= MOST_NETS;

  useFrameLoop(running && !done, (dt) => {
    waited.current += dt;
    if (waited.current < STEP_S) return;
    waited.current = 0;
    const next = further(nets.length);
    setPlay((was) => drawn(was, next));
    if (next >= MOST_NETS) setRunning(false);
  });

  /** A change of the lake or the net begins the nets again, and stops the run, so that no frame overwrites a number being typed. */
  const open = (some: Partial<Setup>) => {
    setRunning(false);
    setPlay((was) => {
      const next = { ...was.setup, ...some };
      return opened({
        ...next,
        marked: Math.min(next.marked, next.fish),
        caught: Math.min(next.caught, next.fish),
      });
    });
  };

  useCheckSetting("capturefish", (setting) => {
    if ("own_marked" in setting) {
      const { own_marked, own_caught, own_found } = setting;
      setOwn({ marked: Number(own_marked), caught: Number(own_caught), found: Number(own_found) });
      return true;
    }
    const { fish, marked, caught, ready, lost_pct } = setting;
    open({
      fish: Number(fish),
      marked: Number(marked),
      caught: Number(caught),
      ready: Number(ready),
      lost_pct: Number(lost_pct),
    });
    return true;
  });

  return (
    <>
      <WidgetCard
        title={p("title")}
        hint={p("hint")}
        actions={
          <>
            <RunPauseButton
              running={running && !done}
              started={nets.length > 1}
              disabled={done}
              onRunningChange={setRunning}
            />
            <RestartButton
              onClick={() => setPlay((was) => opened(was.setup, was.round + 1))}
              onRunningChange={setRunning}
            />
            <IconAction
              icon={Dices}
              label={p("next")}
              disabled={done}
              onClick={() => {
                setRunning(false);
                setPlay((was) => drawn(was, Math.min(MOST_NETS, was.nets.length + 1)));
              }}
            />
          </>
        }
      >
        <div className={`${SIDE.grid} ${SIDE.cap.md}`}>
          <div className={`${SIDE.views} mx-auto w-full max-w-md`}>
            <figure className="space-y-1">
              <LakeView setup={setup} net={nets[nets.length - 1]} number={round * MOST_NETS + nets.length} />
              <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
            </figure>
            <Status play={play} />
            <figure className="space-y-1">
              <NetsView setup={setup} nets={nets} />
              <figcaption className="text-center text-caption text-muted">
                {t("experiments.capturefish.nets.caption")}
              </figcaption>
            </figure>
          </div>
          {/* A run would overwrite a number being typed. */}
          <div className={SIDE.column} onFocusCapture={() => setRunning(false)}>
            <LakeControls setup={setup} onOpen={open} />
            <ManyTiles setup={setup} />
          </div>
        </div>
      </WidgetCard>
      <OwnCount own={own} onOwn={setOwn} />
    </>
  );
}

/** The line under the drawing: what the latest net makes of the lake, beside what is in it. */
function Status({ play: { setup, nets } }: { play: Play }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values: Record<string, string>) => t(`experiments.capturefish.status.${key}`, values);
  const round = (value: number) => formatNumber(value, 0, locale);
  const found = nets[nets.length - 1].marked;
  const guess = estimate(setup.marked, setup.caught, found);
  const [number, caught] = [round(nets.length), round(setup.caught)];
  const latest =
    guess === null
      ? s("none", { number, caught })
      : s("latest", { number, found: round(found), caught, fish: round(guess) });
  return <StatusLine room={ROOM}>{`${latest} ${s("truth", { fish: round(setup.fish) })}`}</StatusLine>;
}

/** The lake and the net, and the two ways in which marked fish can be unlike the others. */
function LakeControls({ setup, onOpen }: { setup: Setup; onOpen: (some: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.capturefish.play.${key}`);
  const upTo = ([low, high]: readonly [number, number]) => [low, Math.min(high, setup.fish)] as const;
  const [marked, caught] = [upTo(MARKED), upTo(CAUGHT)];
  return (
    <>
      <SliderField
        label={p("fish")}
        unit=""
        value={setup.fish}
        min={FISH[0]}
        max={FISH[1]}
        step={50}
        digits={0}
        hint={p("fish_hint")}
        onChange={(v) => onOpen({ fish: whole(v, FISH) })}
      />
      <SliderField
        label={p("marked")}
        unit=""
        value={setup.marked}
        min={marked[0]}
        max={marked[1]}
        step={10}
        digits={0}
        onChange={(v) => onOpen({ marked: whole(v, marked) })}
      />
      <SliderField
        label={p("caught")}
        unit=""
        value={setup.caught}
        min={caught[0]}
        max={caught[1]}
        step={10}
        digits={0}
        onChange={(v) => onOpen({ caught: whole(v, caught) })}
      />
      <SliderField
        label={p("ready")}
        unit="×"
        value={setup.ready}
        min={READY[0]}
        max={READY[1]}
        step={0.05}
        digits={2}
        hint={p("ready_hint")}
        onChange={(v) => onOpen({ ready: within(v, READY) })}
      />
      <SliderField
        label={p("lost")}
        unit="%"
        value={setup.lost_pct}
        min={LOST_PCT[0]}
        max={LOST_PCT[1]}
        step={1}
        digits={0}
        hint={p("lost_hint")}
        onChange={(v) => onOpen({ lost_pct: whole(v, LOST_PCT) })}
      />
    </>
  );
}

/** What many nets of this lake do. */
function ManyTiles({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const f = (key: string) => t(`experiments.capturefish.figures.${key}`);
  const many = useMemo(() => figures(setup), [setup]);
  return (
    <Figures
      title={f("many_title")}
      tiles={[
        { key: "mean", label: f("mean"), value: many.mean_marked, digits: 1 },
        { key: "centre", label: f("centre"), value: many.centre, digits: 0 },
        { key: "low", label: f("low"), value: many.low, digits: 0 },
        {
          key: "high",
          label: f("high"),
          value: many.high,
          digits: 0,
          note: many.high === null ? f("no_end") : undefined,
        },
        { key: "corrected", label: f("corrected_mean"), value: many.corrected_mean, digits: 0 },
        { key: "held", label: f("held"), value: many.held_pct, digits: 0, unit: "%" },
      ]}
    />
  );
}

/** The visitor's own count, of fish or of anything else that can be marked. */
function OwnCount({ own, onOwn }: { own: Own; onOwn: (own: Own) => void }) {
  const { t } = useTranslation();
  const o = (key: string) => t(`experiments.capturefish.own.${key}`);
  const { marked, caught, found } = own;
  const set = (some: Partial<Own>) => {
    const next = { ...own, ...some };
    onOwn({ ...next, found: Math.min(next.found, next.marked, next.caught) });
  };
  const most = Math.min(marked, caught);
  const [low, high] = limits(marked, caught, found);
  const guess = estimate(marked, caught, found);
  return (
    <WidgetCard title={o("title")} hint={o("hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="space-y-4">
          <SliderField
            label={o("marked")}
            unit=""
            value={marked}
            min={OWN[0]}
            max={OWN[1]}
            step={1}
            digits={0}
            log
            onChange={(v) => set({ marked: whole(v, OWN) })}
          />
          <SliderField
            label={o("caught")}
            unit=""
            value={caught}
            min={OWN[0]}
            max={OWN[1]}
            step={1}
            digits={0}
            log
            onChange={(v) => set({ caught: whole(v, OWN) })}
          />
          <SliderField
            label={o("found")}
            unit=""
            value={found}
            min={0}
            max={most}
            step={1}
            digits={0}
            onChange={(v) => set({ found: whole(v, [0, most]) })}
          />
        </div>
        <Figures
          title={o("result")}
          tiles={[
            {
              key: "estimate",
              label: o("estimate"),
              value: guess,
              digits: 0,
              note: guess === null ? o("no_mark") : undefined,
            },
            { key: "corrected", label: o("corrected"), value: corrected(marked, caught, found), digits: 0 },
            { key: "low", label: o("low"), value: low, digits: 0 },
            { key: "high", label: o("high"), value: high, digits: 0 },
          ]}
        />
      </div>
    </WidgetCard>
  );
}

/** Net after net, for the overview. */
export function CapturefishPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.capturefish;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

/** The preview goes through so many nets and begins again. */
const PREVIEW_NETS = 12;

function PreviewPlay({ start, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [number, setNumber] = useState(0);
  const waited = useRef(0);
  const net = useMemo(() => haul(start, number), [start, number]);
  useFrameLoop(running, (dt) => {
    waited.current += dt;
    // Slower than the page's: a reader of the overview sees one net before the next.
    if (waited.current < 2 * STEP_S) return;
    waited.current = 0;
    setNumber((was) => (was + 1) % PREVIEW_NETS);
  });
  return <LakeView setup={start} net={net} number={number + 1} />;
}
