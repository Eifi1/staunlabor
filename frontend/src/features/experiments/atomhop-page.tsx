import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { AtomhopRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { AtomhopComputed, AtomhopModel, AtomhopTrick } from "./atomhop-sections";
import { depthReading, timeReading } from "./atomhop-units";
import { LatticeView, RodsView } from "./atomhop-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/atomhop";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  CELSIUS,
  COLUMNS,
  figures,
  MOST_HOPS,
  MOST_SEED,
  picture,
  ROWS,
  YEARS,
  type HopFigures,
  type Picture,
  type Setup,
  type Way,
} from "./simulate/atomhop";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** All the hops take so many seconds, the first ones slowest: their number goes with the square of the time. */
const RUN_S = 60;
/** The preview's seconds of that run: from the six hundredth hop to a well blurred border. */
const PREVIEW = { from: 30, to: 58 } as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The whole hops begun by a clock in seconds, and how far the last of them has come. */
function hopsAt(clock: number): { hops: number; along: number } {
  const exact = MOST_HOPS * (clock / RUN_S) ** 2;
  // A hair past a whole hop is that hop.
  const hops = Math.min(MOST_HOPS, Math.ceil(exact - 1e-9));
  return { hops, along: Math.min(1, exact - hops + 1) };
}

/**
 * Atoms that wander through solid metal (`experiments.atomhop`): lead atoms hop into an empty place of their lattice, gold atoms slip between them,
 * and two rods show how deep either gets, from the browser port (`simulate/atomhop.ts`, held to the engine by `simulate.test.ts`). No route: the
 * start comes with the defaults.
 */
export function AtomhopPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.atomhop as AtomhopRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="atomhop"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.atomhop.at.rod")}</p>
          <p>{t("experiments.atomhop.at.page")}</p>
        </>
      }
      whatHappens={<AtomhopModel />}
      computed={<AtomhopComputed />}
      sweetSpot={<AtomhopTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <AtomhopPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The border between marked and ordinary lead blurs, again and again, for the overview. */
export function AtomhopPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.atomhop as AtomhopRequest | undefined;
  return start ? <AtomhopPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** The page's words, and a whole number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, values?: Record<string, string>) => t(`experiments.atomhop.play.${key}`, values),
    n: (value: number) => formatNumber(value, 0, locale),
  };
}

/** The line beside the picture: what has hopped, and how far it has got. */
function HopLine({ way, hops, shown }: { way: Way; hops: number; shown: Picture }) {
  const { p, n } = useWords();
  const widest = { hops: n(MOST_HOPS), far: n(10) };
  const room: Room = { at: "experiments.atomhop.play.status", widest: { lead: widest, gold: widest } };
  const all = way === "lead" ? (COLUMNS / 2) * ROWS : COLUMNS - 1;
  const text =
    hops === 0 ? p(`status.start_${way}`) : p(`status.${way}`, { hops: n(hops), far: n(shown.far), all: n(all) });
  return <StatusLine room={room}>{text}</StatusLine>;
}

/** The rods' temperature and time. */
function Controls({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { p } = useWords();
  return (
    <>
      <SliderField
        label={p("celsius")}
        unit="°C"
        value={setup.celsius}
        min={CELSIUS[0]}
        max={CELSIUS[1]}
        step={1}
        digits={0}
        marks={[18, 251]}
        hint={p("celsius_hint")}
        onChange={(v) => onChange({ celsius: clamp(v, CELSIUS) })}
      />
      <SliderField
        label={p("years")}
        unit={p("years_unit")}
        value={setup.years}
        min={YEARS[0]}
        max={YEARS[1]}
        step={0.01}
        digits={2}
        log
        hint={p("years_hint")}
        onChange={(v) => onChange({ years: clamp(v, YEARS) })}
      />
    </>
  );
}

/** How deep both metals are, how long gold takes for a millimetre, and how long a lead atom stays in its place. */
function AtomhopTiles({ shown }: { shown: HopFigures }) {
  const { p } = useWords();
  const tile = (key: string) => ({ key, label: p(`tiles.${key}`) });
  return (
    <Figures
      tiles={[
        { ...tile("gold"), ...depthReading(shown.gold_mm) },
        { ...tile("lead"), ...depthReading(shown.lead_mm) },
        { ...tile("millimetre"), ...timeReading(shown.gold_to_mm_s) },
        { ...tile("wait"), ...timeReading(shown.wait_s) },
      ]}
    />
  );
}

function AtomhopPlay({ start, preview = false, paused = false }: { start: Setup } & PreviewMode) {
  const { t } = useTranslation();
  const { p } = useWords();
  // The border is still sharp: whether it stays so is the question.
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  const [clock, setClock] = useState<number>(preview ? PREVIEW.from : 0);
  const { way, seed } = setup;
  const { hops, along } = hopsAt(clock);
  const atoms = useMemo(() => picture(way, seed, hops), [way, seed, hops]);
  const shown = useMemo(() => figures(setup), [setup]);

  useFrameLoop(running, (dt) => {
    const next = clock + dt;
    if (preview) {
      setClock(next > PREVIEW.to ? PREVIEW.from : next);
      return;
    }
    setClock(Math.min(RUN_S, next));
    if (next >= RUN_S) setRunning(false);
  });

  // A check case's "Set it up": its rods, the picture's atoms back at their start.
  useCheckSetting("atomhop", (setting) => {
    if (preview) return false;
    setRunning(false);
    setClock(0);
    setSetup({
      ...setup,
      way: setting.way === "gold" ? "gold" : "lead",
      celsius: settingNumber(setting, "celsius", setup.celsius),
      years: settingNumber(setting, "years", setup.years),
    });
    return true;
  });

  const scene = <LatticeView way={way} shown={atoms} along={along} />;
  if (preview) return scene;

  /** Starts or stops; from the end it begins anew. All the hops at once for a reader who asked for reduced motion. */
  const run = (on: boolean) => {
    if (on && !startsRunning()) {
      setClock(RUN_S);
      return;
    }
    if (on && clock >= RUN_S) setClock(0);
    setRunning(on);
  };
  /** Other atoms, or another draw: from the start. */
  const anew = (next: Partial<Setup>) => {
    setClock(0);
    setSetup({ ...setup, ...next });
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={clock > 0 && clock < RUN_S} onRunningChange={run} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
          <IconAction
            icon={Shuffle}
            label={p("again")}
            variant="secondary"
            onClick={() => anew({ seed: Math.floor(Math.random() * (MOST_SEED + 1)) })}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("way")}
            labelPlacement="above"
            size="sm"
            value={way}
            onChange={(next: Way) => anew({ way: next })}
            options={[
              { value: "lead", label: p("way_lead") },
              { value: "gold", label: p("way_gold") },
            ]}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">
              {t(`experiments.atomhop.scene.caption_${way}`)}
            </figcaption>
          </figure>
          <figure className="space-y-2" data-no-dock>
            <RodsView shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.atomhop.rods.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <HopLine way={way} hops={hops} shown={atoms} />
          <Controls setup={setup} onChange={(next) => setSetup({ ...setup, ...next })} />
          <AtomhopTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
