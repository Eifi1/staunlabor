import { useDeferredValue, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Dices } from "lucide-react";
import { Button, StaticLegend, ToggleGroup, seriesLegendEntries, useFrameLoop } from "@eifi1/ui-kit";
import { log10Value, logX } from "@eifi1/ui-kit/chart";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import type { SmallworldRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/smallworld";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  FRIENDS,
  PEOPLE,
  curve,
  handshakes,
  measure,
  moves,
  town,
  way,
  type Move,
  type Net,
} from "./simulate/smallworld";
import { SmallworldComputed, SmallworldModel, SmallworldTrick } from "./smallworld-sections";
import { RingView, type Scene } from "./smallworld-views";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

type Setup = SmallworldRequest;

/** While it runs, more links are moved every so many seconds: one at first, later about a seventh of those already moved. */
const STEP_S = 0.5;
/** The preview begins with one moved link and starts again after so many. */
const PREVIEW = { first: 1, last: 30 } as const;

const linksOf = ({ people, friends }: Setup) => (people * friends) / 2;
const further = (moved: number, links: number) => Math.min(links, moved + Math.max(1, Math.floor((3 * moved) / 20)));
const whole = (value: number, low: number, high: number) => Math.min(high, Math.max(low, Math.round(value)));

/** The reader's setting with some of it changed: no more links moved than there are, the other person still on the ring. */
function changed(was: Setup, some: Partial<Setup>): Setup {
  const next = { ...was, ...some };
  if (some.people !== undefined && some.people !== was.people && some.other === undefined) next.other = some.people / 2;
  next.moved = whole(next.moved, 0, linksOf(next));
  next.other = whole(next.other, 1, next.people - 1);
  return next;
}

/** The setup a check case asks for, over the reader's. */
function setupFrom(was: Setup, setting: CheckSetting): Setup {
  const n = (key: "people" | "friends" | "moved" | "seed") => settingNumber(setting, key, was[key]);
  return changed(was, { people: n("people"), friends: n("friends"), moved: n("moved"), seed: n("seed") });
}

/** The town of a setup: every link's move, what the drawing shows and what the town measures. */
function useTown(setup: Setup): { plan: Move[]; scene: Scene; net: Net } {
  const { people, friends, moved, other, seed } = setup;
  const plan = useMemo(() => moves(people, friends, seed), [people, friends, seed]);
  const known = useMemo(() => town(people, plan, moved), [people, plan, moved]);
  const net = useMemo(() => measure(known), [known]);
  const scene = useMemo(
    () => ({
      people,
      plan,
      moved,
      far: handshakes(known, 0),
      // On the ring the one across is farthest: half round, as many places a handshake as one knows to a side.
      most: Math.ceil(people / friends),
      way: way(known, 0, other),
      other,
    }),
    [people, friends, plan, moved, known, other],
  );
  return { plan, scene, net };
}

/**
 * Six handshakes round the world? (`experiments.smallworld`): people on a ring, each acquainted with the nearest; the reader moves
 * some links to anyone, one after the other, and the way between any two collapses while the circles of acquaintances stay. From
 * the browser port (`simulate/smallworld.ts`, held to the engine by `simulate.test.ts`). No route; nothing stored or sent.
 */
export function SmallworldPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.smallworld;
  return (
    <ExhibitFrame
      exhibit="smallworld"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.smallworld.at.ring")}</p>
          <p>{t("experiments.smallworld.at.move")}</p>
        </>
      }
      whatHappens={<SmallworldModel />}
      computed={<SmallworldComputed />}
      sweetSpot={<SmallworldTrick />}
    >
      {start ? <SmallworldPlay start={start} /> : <BuildPending pending={defaults.isPending} error={defaults.error} />}
    </ExhibitFrame>
  );
}

function SmallworldPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.smallworld.play.${key}`);
  const { running, setRunning } = useRunning({ initially: false });
  const [setup, setSetup] = useState(start);
  const waited = useRef(0);
  const links = linksOf(setup);
  const done = setup.moved >= links;
  const { plan, scene, net } = useTown(setup);

  useFrameLoop(running && !done, (dt) => {
    waited.current += dt;
    if (waited.current < STEP_S) return;
    waited.current = 0;
    setSetup((was) => changed(was, { moved: further(was.moved, linksOf(was)) }));
    if (further(setup.moved, links) >= links) setRunning(false);
  });

  /** A change by hand stops the run, so that no frame overwrites it. */
  const change = (some: Partial<Setup>) => {
    setRunning(false);
    setSetup((was) => changed(was, some));
  };

  useCheckSetting("smallworld", (setting) => {
    setRunning(false);
    setSetup((was) => setupFrom(was, setting));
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
              started={setup.moved > 0}
              disabled={done}
              onRunningChange={setRunning}
            />
            <RestartButton onClick={() => setSetup((was) => ({ ...was, moved: 0 }))} onRunningChange={setRunning} />
            <IconAction
              icon={Dices}
              label={p("dice")}
              disabled={setup.moved === 0}
              onClick={() => setSetup((was) => ({ ...was, seed: (was.seed + 1) >>> 0 }))}
            />
          </>
        }
      >
        <div className={`${SIDE.grid} ${SIDE.cap.md}`}>
          <div className={`${SIDE.views} mx-auto w-full max-w-md`}>
            <figure className="space-y-1">
              <RingView scene={scene} onPick={(other) => setSetup((was) => ({ ...was, other }))} />
              <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
            </figure>
            <Status scene={scene} net={net} />
          </div>
          <Controls
            setup={setup}
            net={net}
            onChange={change}
            onOther={(other) => setSetup((was) => changed(was, { other }))}
            onTyping={() => setRunning(false)}
          />
        </div>
      </WidgetCard>
      <CurveCard setup={setup} plan={plan} />
    </>
  );
}

/** The line under the drawing: the handshakes to the other person, and over all pairs. */
function Status({ scene, net }: { scene: Scene; net: Net }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.smallworld.status.${key}`, values);
  const steps = scene.way.length - 1;
  const reach = steps < 0 ? "none" : steps === 1 ? "known" : "way";
  const lines = [
    s(reach, { steps: String(steps) }),
    s("mean", { mean: formatNumber(net.mean, 1, locale) }),
    ...(net.apart > 0 ? [s("apart", { pairs: formatNumber(net.apart, 0, locale) })] : []),
  ];
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {lines.join(" ")}
    </p>
  );
}

function Controls({
  setup,
  net,
  onChange,
  onOther,
  onTyping,
}: {
  setup: Setup;
  net: Net;
  onChange: (some: Partial<Setup>) => void;
  onOther: (other: number) => void;
  onTyping: () => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.smallworld.play.${key}`);
  const links = linksOf(setup);
  return (
    <div className={SIDE.column}>
      {/* A run would overwrite a number being typed. */}
      <div onFocusCapture={onTyping}>
        <SliderField
          label={p("moved")}
          unit=""
          value={setup.moved}
          min={0}
          max={links}
          step={1}
          digits={0}
          hint={p("moved_hint")}
          onChange={(v) => onChange({ moved: whole(v, 0, links) })}
        />
      </div>
      <Button size="sm" disabled={setup.moved >= links} onClick={() => onChange({ moved: setup.moved + 1 })}>
        {p("one_more")}
      </Button>
      <SliderField
        label={p("other")}
        unit=""
        value={setup.other}
        min={1}
        max={setup.people - 1}
        step={1}
        digits={0}
        hint={p("other_hint")}
        onChange={(v) => onOther(v)}
      />
      <ToggleGroup
        label={p("people")}
        labelPlacement="above"
        size="sm"
        value={String(setup.people)}
        onChange={(v: string) => onChange({ people: Number(v) })}
        options={PEOPLE.map((n) => ({ value: String(n), label: String(n) }))}
      />
      <ToggleGroup
        label={p("friends")}
        labelPlacement="above"
        size="sm"
        value={String(setup.friends)}
        onChange={(v: string) => onChange({ friends: Number(v) })}
        options={FRIENDS.map((n) => ({ value: String(n), label: String(n) }))}
      />
      <Figures
        tiles={[
          { key: "mean", label: p("mean"), value: net.mean, digits: 1 },
          { key: "farthest", label: p("farthest"), value: net.farthest, digits: 0 },
          { key: "clique", label: p("clique"), value: 100 * net.clique, digits: 0, unit: "%" },
          { key: "share", label: p("share"), value: (100 * setup.moved) / links, digits: 1, unit: "%" },
        ]}
      />
    </div>
  );
}

/** Both figures over the share of links moved, each against its value on the ring: the paper's figure 2 for the reader's town. */
function CurveCard({ setup, plan }: { setup: Setup; plan: Move[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.smallworld.curve.${key}`);
  // The largest town's curve takes some 0.3 s: the drawing above must not wait for it.
  const { people } = setup;
  const asked = useMemo(() => ({ people, plan }), [people, plan]);
  const shown = useDeferredValue(asked);
  const rows = useMemo(() => {
    const [[, mean, clique], ...rest] = curve(shown.people, shown.plan);
    return rest.map((row) => ({
      share: log10Value((100 * row[0]) / shown.plan.length),
      mean: (100 * row[1]) / mean,
      clique: (100 * row[2]) / clique,
    }));
  }, [shown]);
  const series = [
    { key: "mean", label: c("mean"), color: hue(2) },
    { key: "clique", label: c("clique"), color: hue(0), dashed: true },
  ];
  const now = log10Value((100 * setup.moved) / linksOf(setup));
  return (
    <WidgetCard title={c("title")} hint={c("hint")}>
      <figure className="mx-auto w-full max-w-2xl space-y-1" data-no-dock>
        <SeriesChart
          rows={rows}
          series={series}
          axes={[{ id: "y", title: c("left"), domain: [0, 110], format: (value) => formatNumber(value, 0, locale) }]}
          x={logX({ key: "share", title: c("share"), locale })}
          references={now === undefined ? [] : [{ key: "now", axis: "x", value: now }]}
        />
        <StaticLegend entries={seriesLegendEntries(series)} />
        <figcaption className="text-center text-caption text-muted">{c("caption")}</figcaption>
      </figure>
    </WidgetCard>
  );
}

/** One link after the other moved, again and again, for the overview. */
export function SmallworldPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.smallworld;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [moved, setMoved] = useState<number>(PREVIEW.first);
  const waited = useRef(0);
  const { scene } = useTown({ ...start, moved });
  useFrameLoop(running, (dt) => {
    waited.current += dt;
    if (waited.current < STEP_S) return;
    waited.current = 0;
    setMoved((was) => (was >= PREVIEW.last ? PREVIEW.first : further(was, PREVIEW.last)));
  });
  return <RingView scene={scene} />;
}
