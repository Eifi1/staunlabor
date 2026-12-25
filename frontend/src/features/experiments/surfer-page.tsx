import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SurferRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/surfer";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  MOST_CLICKS,
  MOST_FARM,
  NETWORKS,
  begin,
  figures,
  surf,
  toggle,
  web,
  type Links,
  type Network,
  type Walk,
  type WebFigures,
} from "./simulate/surfer";
import { SIDE } from "./stage";
import { NearView, SharesView } from "./surfer-charts";
import { SurferComputed, SurferModel, SurferTrick } from "./surfer-sections";
import { WebView, letter } from "./surfer-views";
import { useExperimentsDefaults } from "./use-experiments";

/** Everything the reader sets: the web and its links, the link farm, `d` and the seed of the dice. */
interface Setup {
  network: Network;
  links: Links;
  farm: number;
  d: number;
  seed: number;
}

/** The run, and how far the surfer is on the way of its last click, 0 to 1. */
interface Run {
  walk: Walk;
  way: number;
}

const NETWORK_NAMES = Object.keys(NETWORKS) as Network[];
/** Clicks a second: one to watch, the counts filling up, and the long run in twenty seconds. */
const SPEEDS = [2, 50, 5000] as const;
type Speed = (typeof SPEEDS)[number];
/** The preview runs so fast, so many clicks, then starts over. */
const PREVIEW = { speed: 40, clicks: 600 } as const;
const SEEDS = 2 ** 32;

function startOf(start: SurferRequest): Setup {
  return { ...start, links: NETWORKS[start.network] };
}

const freshRun = (setup: Setup): Run => ({ walk: begin(web(setup.links, setup.farm), setup.seed), way: 1 });

/** The setup a check case asks for, on its web as it was drawn. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const network = NETWORK_NAMES.find((name) => name === setting.network) ?? current.network;
  return {
    network,
    links: NETWORKS[network],
    farm: settingNumber(setting, "farm", 0),
    d: settingNumber(setting, "d", current.d),
    seed: settingNumber(setting, "seed", current.seed),
  };
}

/**
 * The surfer who throws dice (`experiments.surfer`): somebody clicks through a
 * small web at random, now and then jumping anywhere, and is met most often on
 * the pages a search puts first; the reader draws links, sets the boredom and
 * builds a link farm. From the browser port (`simulate/surfer.ts`, held to the
 * engine by `simulate.test.ts`). No route: the start comes with the defaults.
 * Nothing is held back: the run itself answers the page's question.
 */
export function SurferPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.surfer as SurferRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? (start ? startOf(start) : null);
  return (
    <ExhibitFrame
      exhibit="surfer"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.surfer.at.web")}</p>
          <p>{t("experiments.surfer.at.count")}</p>
          <p>{t("experiments.surfer.at.play")}</p>
        </>
      }
      whatHappens={<SurferModel />}
      computed={<SurferComputed />}
      sweetSpot={<SurferTrick links={setup?.links ?? NETWORKS.eleven} d={setup?.d ?? 0.85} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SurferPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The page's web and its surfer over some hundred clicks, again and again, for the overview. */
export function SurferPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.surfer as SurferRequest | undefined;
  return start ? <SurferPlay setup={startOf(start)} preview paused={paused} /> : <PreviewPending />;
}

/** The run gone on by the clicks that `speed` gives in `dt` seconds. */
function goOn(run: Run, whole: Links, d: number, dt: number, speed: number): Run {
  const passed = run.way + dt * speed;
  const clicks = Math.floor(passed);
  const walk = clicks ? surf(whole, d, run.walk, clicks) : run.walk;
  return { walk, way: walk.clicks >= MOST_CLICKS ? 1 : passed - clicks };
}

function SurferPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [run, setRun] = useState(() => freshRun(setup));
  const [speed, setSpeed] = useState<Speed>(2);
  const [page, setPage] = useState<number | null>(null);
  const { network, farm, d } = setup;
  const whole = useMemo(() => web(setup.links, farm), [setup.links, farm]);
  const shown = useMemo(() => figures(whole, d), [whole, d]);
  const { walk } = run;

  useFrameLoop(running, (dt) => {
    if (preview) {
      const next = goOn(run, whole, d, dt, PREVIEW.speed);
      setRun(next.walk.clicks > PREVIEW.clicks ? freshRun(setup) : next);
      return;
    }
    const next = goOn(run, whole, d, dt, speed);
    setRun(next);
    if (next.walk.clicks >= MOST_CLICKS) setRunning(false);
  });

  /** A changed web, `d` or seed: the counts begin again, running on if it ran. */
  const change = (next: Setup) => {
    if (next.network !== network) setPage(null);
    setRun(freshRun(next));
    onSetup?.(next);
  };
  useCheckSetting("surfer", (setting) => {
    if (preview || !onSetup) return false;
    const next = setupFrom(setup, setting);
    const start = freshRun(next);
    onSetup(next);
    setPage(null);
    setRunning(false);
    setRun({
      ...start,
      walk: surf(web(next.links, next.farm), next.d, start.walk, settingNumber(setting, "clicks", 0)),
    });
    return true;
  });

  const target = setup.links.length - 1;
  /** The first press chooses a page, the second puts the link in or takes it out. */
  const press = (at: number) => {
    if (page === null) setPage(at);
    else if (page === at) setPage(null);
    else {
      // With a farm the last page's own links are the farm's.
      if (!(farm > 0 && page === target)) change({ ...setup, links: toggle(setup.links, page, at) });
      setPage(null);
    }
  };

  const view = (
    <WebView
      network={network}
      links={whole}
      shares={shown.shares}
      d={d}
      walk={walk}
      way={speed === 2 && !preview ? run.way : 1}
      chosen={page}
      onPress={preview ? undefined : press}
    />
  );
  if (preview || !onSetup) return view;

  const p = (key: string, o?: Record<string, string>) => t(`experiments.surfer.play.${key}`, o);
  const done = walk.clicks >= MOST_CLICKS;
  const go = (on: boolean) => {
    if (on && done) setRun(freshRun(setup));
    setRunning(on);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={go} started={walk.clicks > 0} />
          <RestartButton onClick={() => setRun(freshRun(setup))} onRunningChange={setRunning} />
          <Button
            variant="secondary"
            size="sm"
            aria-label={p("step")}
            disabled={done}
            onClick={() => {
              setRunning(false);
              setRun({ walk: surf(whole, d, walk, 1), way: 1 });
            }}
          >
            +1
          </Button>
          <IconAction
            icon={Shuffle}
            variant="secondary"
            label={p("again")}
            onClick={() => change({ ...setup, seed: (setup.seed + 1) % SEEDS })}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} flex flex-wrap items-end gap-3`}>
          <ToggleGroup
            label={p("network")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={network}
            onChange={(next: Network) => change({ ...setup, network: next, links: NETWORKS[next] })}
            options={NETWORK_NAMES.map((name) => ({ value: name, label: p(`networks.${name}`) }))}
          />
          <SpeedToggle
            speeds={SPEEDS}
            value={speed}
            onChange={setSpeed}
            label={p("speed")}
            labelOf={(s) => p(`speeds.${s}`)}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            {view}
            <figcaption className="text-center text-caption text-muted">{p("caption_web")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <SharesView shares={shown.shares} walk={walk} own={setup.links.length} />
            <figcaption className="text-center text-caption text-muted">{p("caption_shares")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <NearView links={whole} d={d} walk={walk} />
            <figcaption className="text-center text-caption text-muted">{p("caption_near")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SurferControls setup={setup} onSetup={change} run={run} slow={speed === 2} chosen={page} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}

type Say = (key: string, o?: Record<string, string>) => string;

/** What the reader is told: the chosen page, the last click, or how near a long run is. */
function statusOf(say: Say, walk: Walk, own: number, chosen: number | null, slow: boolean, locale: string): string {
  const name = (page: number) => (page < own ? letter(page) : say("farm_page", { k: String(page - own + 1) }));
  if (chosen !== null) return say("status.chosen", { page: letter(chosen) });
  if (walk.clicks === 0) return say("status.start", { page: name(walk.page) });
  const last = walk.trail[walk.trail.length - 1];
  const n = (v: number, digits = 0) => formatNumber(v, digits, locale);
  if (!last || (slow && walk.clicks < 100)) {
    const values = { n: n(walk.clicks), from: name(walk.came_from), to: name(walk.page) };
    return say(walk.jumped ? "status.jump" : "status.link", values);
  }
  return say("status.run", { n: n(last[0]), wrong: n(100 * last[1], 1) });
}

/** The two sliders, the links as they were, the status and the figures, beside the views. */
function SurferControls({
  setup,
  onSetup,
  run,
  slow,
  chosen,
  shown,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  run: Run;
  slow: boolean;
  chosen: number | null;
  shown: WebFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p: Say = (key, o) => t(`experiments.surfer.play.${key}`, o);
  const drawn = NETWORKS[setup.network];
  const own = setup.links.length;
  return (
    <>
      <SliderField
        label={p("d")}
        unit=""
        value={setup.d}
        min={0}
        max={1}
        step={0.01}
        digits={2}
        marks={[0.85]}
        hint={p("d_hint")}
        onChange={(v) => onSetup({ ...setup, d: Math.min(1, Math.max(0, Math.round(100 * v) / 100)) })}
      />
      <SliderField
        label={p("farm", { page: letter(own - 1) })}
        unit=""
        value={setup.farm}
        min={0}
        max={MOST_FARM}
        step={1}
        digits={0}
        hint={p("farm_hint", { page: letter(own - 1) })}
        onChange={(v) => onSetup({ ...setup, farm: Math.min(MOST_FARM, Math.max(0, Math.round(v))) })}
      />
      <Button
        variant="secondary"
        size="sm"
        disabled={setup.links === drawn}
        onClick={() => onSetup({ ...setup, links: drawn })}
      >
        {p("links_back")}
      </Button>
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(p, run.walk, own, chosen, slow, locale)}
      </p>
      <SurferFigures walk={run.walk} shown={shown} own={own} chosen={chosen} />
    </>
  );
}

/** The clicks and what they still get wrong, the first page, the chosen or last one, and the rounds a reckoning needs. */
function SurferFigures({
  walk,
  shown,
  own,
  chosen,
}: {
  walk: Walk;
  shown: WebFigures;
  own: number;
  chosen: number | null;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const f: Say = (key, o) => t(`experiments.surfer.figures.${key}`, o);
  const first = shown.order[0];
  const looked = chosen ?? own - 1;
  const last = walk.trail[walk.trail.length - 1];
  // Pages alike share the better place.
  const place = 1 + shown.shares.filter((v) => v > shown.shares[looked] + 1e-9).length;
  return (
    <Figures
      tiles={[
        {
          key: "clicks",
          label: f("clicks"),
          value: walk.clicks,
          digits: 0,
          note: f("jumps", { n: formatNumber(walk.jumps, 0, locale) }),
        },
        { key: "wrong", label: f("wrong"), value: last ? 100 * last[1] : null, digits: 1, unit: "%" },
        {
          key: "first",
          label: f("first", { page: first < own ? letter(first) : "·" }),
          value: 100 * shown.shares[first],
          digits: 1,
          unit: "%",
        },
        { key: "back", label: f("back"), value: 1 / shown.shares[first], digits: 1, unit: f("back_unit") },
        {
          key: "looked",
          label: f("looked", { page: letter(looked) }),
          value: 100 * shown.shares[looked],
          digits: 1,
          unit: "%",
          note: f("place", { place: String(place), links: String(shown.links_in[looked]) }),
        },
        {
          key: "rounds",
          label: f("rounds"),
          value: shown.rounds,
          digits: 0,
          note: shown.rounds === null ? f("rounds_never") : undefined,
        },
      ]}
    />
  );
}
