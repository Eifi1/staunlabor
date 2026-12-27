import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { PlaneholesRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/planeholes";
import { ExhibitFrame } from "./exhibit-frame";
import { PlaneholesComputed, PlaneholesModel, PlaneholesTrick } from "./planeholes-sections";
import { perM2, ReckonView, SceneView, waldHoles } from "./planeholes-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  figures,
  fly,
  HITS,
  PARTS,
  PLANES,
  reckon,
  SEED,
  tally,
  WALD_BY_HITS,
  WALD_SEEN,
  WALD_SENT,
  type Armour,
  type Fleet,
  type Hit,
  type Part,
  type Reckoned,
  type Tally,
} from "./simulate/planeholes";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Whose planes are looked at: the reader's fleet, or those of Wald's numerical example. */
type Source = "fleet" | "wald";
type Show = "back" | "all";

const ARMOURS: readonly Armour[] = ["none", ...PARTS];
/** How long the fleet takes to come home on the page, s, and how long the preview then rests. */
const FLIGHT_S = 8;
const REST_S = 3;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.planeholes.play.${key}`, o),
    part: (key: string) => t(`experiments.planeholes.parts.${key}`),
    n: (value: number, digits = 0) => formatNumber(value, digits, locale),
  };
}

/** What a flown fleet comes to: the holes on the planes that came back, the hits of the others, the counts. */
interface Flown {
  count: Tally;
  holes: Hit[];
  lost: Hit[];
}

function flownOf(planes: Hit[][]): Flown {
  const isLost = (hits: Hit[]) => hits.some((hit) => hit.downs);
  return {
    count: tally(planes),
    holes: planes.filter((hits) => !isLost(hits)).flat(),
    lost: planes.filter(isLost).flat(),
  };
}

/** Wald's planes: 400 sent, his counts; nobody knows the hits of the 41 that did not come back. */
const waldFlown = (): Flown => ({
  count: {
    sent: WALD_SENT,
    back: WALD_BY_HITS.reduce((sum, n) => sum + n, 0),
    by_hits: [...WALD_BY_HITS],
    seen: [...WALD_SEEN],
    unseen: [],
  },
  holes: waldHoles(),
  lost: [],
});

/** The first `share` of the fleet drawn from `seed`, and how many of the same planes would be back without armour. */
function useFlown(fleet: Fleet, seed: number, share: number): Flown & { bare: number } {
  const planes = useMemo(() => fly(fleet, seed), [fleet, seed]);
  const bare = useMemo(() => fly({ ...fleet, armour: "none" }, seed), [fleet, seed]);
  const sent = Math.round(share * fleet.planes);
  return useMemo(
    () => ({ ...flownOf(planes.slice(0, sent)), bare: tally(bare.slice(0, sent)).back }),
    [planes, bare, sent],
  );
}

/** The fleet a check case asks for, over the reader's. */
function fleetFrom(fleet: Fleet, setting: CheckSetting): Fleet {
  const n = (key: "planes" | "hits" | "engines" | "fuselage" | "fuel" | "rest") =>
    settingNumber(setting, key, fleet[key]);
  return {
    planes: Math.round(n("planes")),
    hits: n("hits"),
    engines: n("engines"),
    fuselage: n("fuselage"),
    fuel: n("fuel"),
    rest: n("rest"),
    armour: ARMOURS.find((armour) => armour === setting.armour) ?? fleet.armour,
  };
}

/**
 * The holes one does not see (`experiments.planeholes`): planes hit anywhere, the holes of those that come back, and
 * Abraham Wald's way back from them to the place where a hit is deadly, from the browser port
 * (`simulate/planeholes.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function PlaneholesPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.planeholes as PlaneholesRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="planeholes"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.planeholes.at.plane")}</p>
          <p>{t("experiments.planeholes.at.armour")}</p>
        </>
      }
      whatHappens={<PlaneholesModel />}
      computed={<PlaneholesComputed />}
      sweetSpot={<PlaneholesTrick fleet={start ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <PlaneholesPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The fleet coming home plane by plane, for the overview. */
export function PlaneholesPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.planeholes as PlaneholesRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Fleet } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((was) => (was + dt) % (FLIGHT_S + REST_S)));
  const { count, holes } = useFlown(start, SEED, Math.min(1, clock / FLIGHT_S));
  return <SceneView count={count} holes={holes} lost={null} armour="none" />;
}

/** What the reader is told: how many are back and where their holes are, or what Wald's planes say. */
function useStatus(source: Source, armoured: boolean, flown: Flown & { bare?: number }, found: Reckoned | null) {
  const { p, n } = useWords();
  const { count, bare = 0 } = flown;
  if (count.sent === 0) return p("status.start");
  if (source === "wald") {
    const [engines, fuselage] = found?.parts ?? [0, 0];
    return p("status.wald", { engines: n(100 * engines), fuselage: n(100 * fuselage) });
  }
  const [engines, fuselage] = perM2(count.seen);
  const back = p("status.back", {
    back: n(count.back),
    sent: n(count.sent),
    engines: n(engines),
    fuselage: n(fuselage),
  });
  return armoured ? `${back} ${p("status.armoured", { bare: n(bare) })}` : back;
}

/** Whose planes, which part gets the armour, and whether the lost planes' hits are shown. */
function PlaneholesChoices({
  source,
  onSource,
  armour,
  onArmour,
  show,
  onShow,
}: {
  source: Source;
  onSource: (next: Source) => void;
  armour: Armour;
  onArmour: (next: Armour) => void;
  show: Show;
  onShow: (next: Show) => void;
}) {
  const { p, part } = useWords();
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("source")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={source}
        onChange={(v: Source) => onSource(v)}
        options={[
          { value: "fleet", label: p("source_fleet") },
          { value: "wald", label: p("source_wald") },
        ]}
      />
      {source === "fleet" && (
        <>
          <ToggleGroup
            label={p("armour")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={armour}
            onChange={(v: Armour) => onArmour(v)}
            options={ARMOURS.map((value) => ({ value, label: value === "none" ? p("no_armour") : part(value) }))}
          />
          <ToggleGroup
            label={p("show")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={show}
            onChange={(v: Show) => onShow(v)}
            options={[
              { value: "back", label: p("show_back") },
              { value: "all", label: p("show_all") },
            ]}
          />
        </>
      )}
    </div>
  );
}

/** The change that sets one part's chance. */
function withDown(part: Part, chance: number): Partial<Fleet> {
  const change: Partial<Record<Part, number>> = {};
  change[part] = chance;
  return change;
}

function PlaneholesSliders({ fleet, onFleet }: { fleet: Fleet; onFleet: (change: Partial<Fleet>) => void }) {
  const { p } = useWords();
  return (
    <>
      <SliderField
        label={p("planes")}
        unit=""
        value={fleet.planes}
        min={PLANES[0]}
        max={PLANES[1]}
        step={10}
        digits={0}
        marks={[50, 400]}
        hint={p("planes_hint")}
        onChange={(v) => onFleet({ planes: Math.round(clamp(v, PLANES)) })}
      />
      <SliderField
        label={p("hits")}
        unit=""
        value={fleet.hits}
        min={HITS[0]}
        max={HITS[1]}
        step={0.1}
        digits={1}
        hint={p("hits_hint")}
        onChange={(v) => onFleet({ hits: clamp(v, HITS) })}
      />
      {PARTS.map((part) => (
        <SliderField
          key={part}
          label={p(`down_${part}`)}
          unit="%"
          value={100 * fleet[part]}
          min={0}
          max={100}
          step={1}
          digits={0}
          hint={part === "engines" ? p("down_hint") : undefined}
          onChange={(v) => onFleet(withDown(part, clamp(v, [0, 100]) / 100))}
        />
      ))}
    </>
  );
}

function PlaneholesTiles({ count, fleet }: { count: Tally; fleet: Fleet | null }) {
  const { p } = useWords();
  const holes = count.seen.reduce((sum, n) => sum + n, 0);
  const tiles = [
    { key: "back", label: p("back_tile"), value: count.back, digits: 0 },
    { key: "lost", label: p("lost_tile"), value: count.sent - count.back, digits: 0 },
    { key: "holes", label: p("holes_tile"), value: holes, digits: 0 },
  ];
  if (!fleet) return <Figures tiles={tiles} />;
  const means = figures(fleet);
  return (
    <Figures
      tiles={[
        ...tiles,
        { key: "mean", label: p("mean_tile"), value: means.back, digits: 0 },
        { key: "down", label: p("down_tile"), value: 100 * means.down, digits: 0, unit: "%" },
        { key: "saved", label: p("saved_tile"), value: means.saved, digits: 1 },
      ]}
    />
  );
}

function PlaneholesPlay({ start }: { start: Fleet }) {
  const { t } = useTranslation();
  const { p } = useWords();
  const { running: wanted, setRunning } = useRunning({});
  const [source, setSource] = useState<Source>("fleet");
  const [show, setShow] = useState<Show>("back");
  const [fleet, setFleet] = useState<Fleet>(start);
  const [seed, setSeed] = useState(SEED);
  /** How much of the fleet has flown, 0 to 1: at first all of it, so that there is something to look at. */
  const [share, setShare] = useState(1);
  const own = source === "fleet";
  const over = share >= 1;
  const running = own && wanted && !over;
  const drawn = useFlown(fleet, seed, share);
  const wald = useMemo(() => waldFlown(), []);
  const flown = own ? drawn : wald;
  const { count } = flown;
  const found = reckon(count.sent, count.by_hits, count.seen);
  const status = useStatus(source, fleet.armour !== "none", flown, found);

  useFrameLoop(running, (dt) => setShare((was) => Math.min(1, was + dt / FLIGHT_S)));

  /** Another fleet, none of it flown yet. */
  const restart = () => {
    setSeed((was) => was + 1);
    setShare(0);
  };
  const run = (next: boolean) => {
    if (next && over) restart();
    setRunning(next);
  };
  useCheckSetting("planeholes", (setting) => {
    setSource(setting.source === "wald" ? "wald" : "fleet");
    setFleet(fleetFrom(fleet, setting));
    setShare(1);
    setRunning(false);
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={share > 0 && !over} disabled={!own} onRunningChange={run} />
          <RestartButton onClick={restart} disabled={!own} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <PlaneholesChoices
            source={source}
            onSource={setSource}
            armour={fleet.armour}
            onArmour={(armour) => setFleet({ ...fleet, armour })}
            show={show}
            onShow={setShow}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <SceneView
              count={count}
              holes={flown.holes}
              lost={own && show === "all" ? flown.lost : null}
              armour={own ? fleet.armour : "none"}
            />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1" data-no-dock>
            <ReckonView seen={count.seen} found={found} fleet={own ? fleet : null} />
            <figcaption className="text-center text-caption text-muted">
              {t(`experiments.planeholes.reckon.${own ? "caption" : "caption_wald"}`)}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {running ? p("status.running") : status}
          </p>
          {own ? (
            <PlaneholesSliders fleet={fleet} onFleet={(change) => setFleet((was) => ({ ...was, ...change }))} />
          ) : (
            <p className="text-sm">{p("wald_note")}</p>
          )}
          <PlaneholesTiles count={count} fleet={own ? fleet : null} />
        </div>
      </div>
    </WidgetCard>
  );
}
