import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Switch, TextLink, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { PagerankRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/pagerank";
import { ExhibitFrame } from "./exhibit-frame";
import { exhibitEntry } from "./exhibits";
import { BarsView } from "./pagerank-charts";
import { PagerankComputed, PagerankModel, PagerankTrick } from "./pagerank-sections";
import { WebView, letter, usePageNames } from "./pagerank-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  CAUGHT_PAGE,
  LEAST_D,
  MOST_CLICKS,
  MOST_D,
  MOST_FARM,
  NOTHING,
  WEBS,
  begin,
  figures,
  surf,
  type PagerankFigures,
  type Walk,
  type Web,
  type WebName,
} from "./simulate/pagerank";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The dice's seed: one whose surfer soon starts over on a page of the farm. */
const SEED = 7;
/** Clicks a second: one to watch, the counts filling up, and the long run in twenty seconds. */
const SPEEDS = [2, 50, 5000] as const;
type Speed = (typeof SPEEDS)[number];
/** The preview: so many clicks a second and clicks, first with every page a start, then from the news alone. */
const PREVIEW = { speed: 40, clicks: 240, homes: [[], [0]] } as const;
/** The farm of the page's start, set again on the way back from the web of four. */
const FARM = 8;

/** The run, how far the surfer is on the way of its last click, 0 to 1, and which of its two stops a preview shows. */
interface Run {
  walk: Walk;
  way: number;
  stop: number;
}

const freshRun = (web: Web, stop = 0): Run => ({ walk: begin(web, SEED), way: 1, stop });

/** The web a check case asks for: its start pages come as letters, "all" for every page. */
function webFrom(current: Web, setting: CheckSetting): Web {
  const name: WebName = setting.web === "four" ? "four" : "town";
  const homes = typeof setting.homes === "string" && setting.homes !== "all" ? [...setting.homes] : [];
  return {
    web: name,
    d: settingNumber(setting, "d", current.d),
    farm: settingNumber(setting, "farm", 0),
    caught: settingNumber(setting, "caught", 0) === 1,
    homes: homes.map((page) => page.charCodeAt(0) - 65),
  };
}

/** The web with `page` made a start page, or no longer one. */
function pressed(web: Web, page: number): Web {
  const homes = web.homes.includes(page) ? web.homes.filter((k) => k !== page) : [...web.homes, page];
  return { ...web, homes: homes.sort((a, b) => a - b) };
}

/**
 * Important, seen from where (`experiments.pagerank`): the surfer who starts
 * over on pages the reader chose, and a link farm that is worth nothing from
 * there. From the browser port (`simulate/pagerank.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults. Nothing is
 * held back: the reader's own presses answer the page's question.
 */
export function PagerankPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.pagerank as PagerankRequest | undefined) ?? null;
  const [chosen, setWeb] = useState<Web | null>(null);
  const web = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="pagerank"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.pagerank.at.web")}</p>
          <p>{t("experiments.pagerank.at.start")}</p>
          <p>
            {t("experiments.pagerank.at.surfer")}{" "}
            <TextLink href={exhibitEntry("surfer").path}>{t("experiments.exhibits.surfer.title")}</TextLink>
          </p>
        </>
      }
      whatHappens={<PagerankModel />}
      computed={<PagerankComputed />}
      sweetSpot={web ? <PagerankTrick web={web} /> : null}
    >
      {defaults.isPending || !web ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <PagerankPlay web={web} onWeb={setWeb} />
      )}
    </ExhibitFrame>
  );
}

/** The page's web, its surfer starting anywhere, then on the news page alone, for the overview. */
export function PagerankPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.pagerank as PagerankRequest | undefined;
  return start ? <PagerankPlay web={start} preview paused={paused} /> : <PreviewPending />;
}

/** The run gone on by the clicks that `speed` gives in `dt` seconds. */
function goOn(run: Run, web: Web, dt: number, speed: number): Run {
  const passed = run.way + dt * speed;
  const clicks = Math.floor(passed);
  const walk = clicks ? surf(web, run.walk, clicks) : run.walk;
  return { ...run, walk, way: walk.clicks >= MOST_CLICKS ? 1 : passed - clicks };
}

function PagerankPlay({
  web: set,
  onWeb,
  preview = false,
  paused = false,
}: { web: Web; onWeb?: (next: Web) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [run, setRun] = useState(() => freshRun(set));
  const [speed, setSpeed] = useState<Speed>(2);
  const web = useMemo(() => (preview ? { ...set, homes: PREVIEW.homes[run.stop] } : set), [preview, set, run.stop]);
  const shown = useMemo(() => figures(web), [web]);
  const { walk } = run;
  const done = walk.clicks >= MOST_CLICKS;

  useFrameLoop(running, (dt) => {
    const next = goOn(run, web, dt, preview ? PREVIEW.speed : speed);
    if (preview && next.walk.clicks >= PREVIEW.clicks) {
      const stop = (run.stop + 1) % PREVIEW.homes.length;
      return setRun(freshRun({ ...set, homes: PREVIEW.homes[stop] }, stop));
    }
    setRun(next);
    if (!preview && next.walk.clicks >= MOST_CLICKS) setRunning(false);
  });

  /** A changed web: the counts begin again, running on if it ran. */
  const change = (next: Web) => {
    setRun(freshRun(next));
    onWeb?.(next);
  };
  useCheckSetting("pagerank", (setting) => {
    if (preview || !onWeb) return false;
    setRunning(false);
    change(webFrom(web, setting));
    return true;
  });

  const view = (
    <WebView
      web={web}
      shares={shown.shares}
      walk={walk}
      way={speed === 2 && !preview ? run.way : 1}
      onPress={preview ? undefined : (page) => change(pressed(web, page))}
    />
  );
  if (preview || !onWeb) return view;

  const p = (key: string) => t(`experiments.pagerank.play.${key}`);
  const go = (on: boolean) => {
    if (on && done) setRun(freshRun(web));
    setRunning(on);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={go} started={walk.clicks > 0} />
          <RestartButton onClick={() => setRun(freshRun(web))} onRunningChange={setRunning} />
          <Button
            variant="secondary"
            size="sm"
            aria-label={p("step")}
            disabled={done}
            onClick={() => {
              setRunning(false);
              setRun({ ...run, walk: surf(web, walk, 1), way: 1 });
            }}
          >
            +1
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} flex flex-wrap items-end gap-3`}>
          <ToggleGroup
            label={p("web")}
            labelPlacement="above"
            size="sm"
            value={web.web}
            onChange={(next: WebName) =>
              change({ web: next, d: web.d, farm: next === "town" ? FARM : 0, caught: false, homes: [] })
            }
            options={[
              { value: "town", label: p("webs.town") },
              { value: "four", label: p("webs.four") },
            ]}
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
          <figure className="space-y-1" data-no-dock>
            <BarsView web={web} shown={shown} walk={walk} />
            <figcaption className="text-center text-caption text-muted">{p("caption_bars")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <PagerankControls web={web} onWeb={change} shown={shown} />
          <PagerankTiles web={web} shown={shown} walk={walk} />
        </div>
      </div>
    </WidgetCard>
  );
}

/** What the reader is told: where the surfer starts, and which page is in front seen from there. */
function useStatus(web: Web, shown: PagerankFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const names = usePageNames(web.web);
  const s = (key: string, o?: Record<string, string>) => t(`experiments.pagerank.play.status.${key}`, o);
  const where =
    web.homes.length === 0
      ? s("every")
      : web.homes.length > 3
        ? s("many", { count: String(web.homes.length) })
        : s("from", { homes: web.homes.map((page) => names[page]).join(", ") });
  const share = formatNumber(100 * shown.shares[shown.first], 1, locale);
  const front =
    shown.level > 1
      ? s("level", { count: String(shown.level), share })
      : s("front", { page: names[shown.first], share });
  return `${where} ${front}`;
}

/** Every page a start again, the farm, the page taken in, the probability of following a link, and the status. */
function PagerankControls({ web, onWeb, shown }: { web: Web; onWeb: (next: Web) => void; shown: PagerankFigures }) {
  const { t } = useTranslation();
  const names = usePageNames(web.web);
  const status = useStatus(web, shown);
  const p = (key: string, o?: Record<string, string>) => t(`experiments.pagerank.play.${key}`, o);
  const shop = names[names.length - 1];
  return (
    <>
      <Button
        variant="secondary"
        size="sm"
        disabled={web.homes.length === 0}
        onClick={() => onWeb({ ...web, homes: [] })}
      >
        {p("everywhere")}
      </Button>
      {web.web === "town" && (
        <>
          <SliderField
            label={p("farm")}
            unit=""
            value={web.farm}
            min={0}
            max={MOST_FARM}
            step={1}
            digits={0}
            hint={p("farm_hint", { shop })}
            onChange={(v) => onWeb({ ...web, farm: Math.min(MOST_FARM, Math.max(0, Math.round(v))) })}
          />
          <Switch
            label={p("caught", { page: names[CAUGHT_PAGE], shop })}
            description={p("caught_hint")}
            checked={web.caught}
            onCheckedChange={(caught) => onWeb({ ...web, caught })}
          />
        </>
      )}
      <SliderField
        label={p("d")}
        unit=""
        value={web.d}
        min={LEAST_D}
        max={MOST_D}
        step={0.01}
        digits={2}
        marks={[0.85]}
        hint={p("d_hint")}
        onChange={(v) => onWeb({ ...web, d: Math.min(MOST_D, Math.max(LEAST_D, Math.round(100 * v) / 100)) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {status}
      </p>
    </>
  );
}

/** The clicks and the last of them, the page in front, the web's last page, what comes in to the shop, the pages never
 *  met and how soon the surfer starts over. */
function PagerankTiles({ web, shown, walk }: { web: Web; shown: PagerankFigures; walk: Walk }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const names = usePageNames(web.web);
  const f = (key: string, o?: Record<string, string>) => t(`experiments.pagerank.figures.${key}`, o);
  const own = WEBS[web.web].length;
  const shop = own - 1;
  const nameOf = (page: number) => (page < own ? names[page] : f("farm_page", { page: String(page - own + 1) }));
  const n = (v: number, digits = 1) => formatNumber(v, digits, locale);
  const last =
    walk.clicks === 0
      ? f("begins", { page: nameOf(walk.page) })
      : f(walk.jumped ? "jumped" : "followed", { page: nameOf(walk.page) });
  const factor = n(shown.boost ?? 1);
  const coming =
    shown.boost === null
      ? f("no_farm")
      : web.homes.length === 0
        ? f("boost_and_votes", { factor })
        : f("boost", { factor });
  return (
    <Figures
      tiles={[
        { key: "clicks", label: f("clicks"), value: walk.clicks, digits: 0, note: last },
        {
          key: "first",
          label: f("first", { page: shown.level > 1 ? f("several") : names[shown.first] }),
          value: 100 * shown.shares[shown.first],
          digits: 1,
          unit: "%",
        },
        {
          key: "last",
          label: web.web === "town" ? names[shop] : f("last", { page: letter(shop) }),
          value: 100 * shown.shares[shop],
          digits: 1,
          unit: "%",
          note:
            shown.shares[shop] < NOTHING
              ? f("unreached", { before: String(shown.place_everywhere) })
              : f("place", { place: String(shown.place), before: String(shown.place_everywhere) }),
        },
        ...(web.web === "town"
          ? [
              {
                key: "entering",
                label: f("entering", { page: names[shop] }),
                value: 100 * shown.entering,
                digits: 1,
                unit: "%",
                note: coming,
              },
            ]
          : []),
        { key: "never", label: f("never"), value: shown.never, digits: 0, note: f("of", { count: String(own) }) },
        { key: "restart", label: f("restart"), value: shown.restart, digits: 1, unit: f("restart_unit") },
      ]}
    />
  );
}
