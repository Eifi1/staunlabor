import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { NeptuneRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/neptune";
import { ExhibitFrame } from "./exhibit-frame";
import { NeptuneComputed, NeptuneModel, NeptuneTrick } from "./neptune-sections";
import { ErrorChart, LeftChart, SceneView } from "./neptune-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  BODE_AU,
  DIRECTION_DEG,
  DISTANCE_AU,
  EPOCH,
  figures,
  MASS_EARTHS,
  NEPTUNE,
  reading,
  search,
  YEARS,
  type Planet,
  type PlanetFigures,
  type Reading,
} from "./simulate/neptune";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The planets one can choose: none, Neptune as it is, and the best one at the distance Bode's rule names. */
const KNOWN = ["none", "neptune", "bode"] as const;
type Known = (typeof KNOWN)[number];

/** The clock: so many years pass in a second, from the first of the errors to the day of the directions. */
const YEARS_A_SECOND = 4;
const FIRST = YEARS[0];
/** The planet counts as found where no more than this is left in the middle, seconds of arc; as Neptune's own place
 *  where it stands no further beside than the other, degrees. */
const FOUND_ARCSEC = 1.5;
const THERE_DEG = 0.05;
/** The preview goes from shortly before Uranus overtakes the planet to the year of its discovery. */
const PREVIEW_FROM = 1808;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** How far a direction lies from where Neptune stood, degrees. */
function besideDeg(direction: number): number {
  const apart = Math.abs(direction - NEPTUNE.direction_deg) % 360;
  return Math.min(apart, 360 - apart);
}

const same = (a: Planet, b: Planet) =>
  a.direction_deg === b.direction_deg && a.distance_au === b.distance_au && a.mass_earths === b.mass_earths;

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.neptune.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/**
 * The planet found by reckoning (`experiments.neptune`): Uranus's errors as Adams had them, and an unseen planet the
 * reader places until they are explained, from the browser port (`simulate/neptune.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function NeptunePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.neptune as NeptuneRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="neptune"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.neptune.at.errors")}</p>
          <p>{t("experiments.neptune.at.task")}</p>
        </>
      }
      whatHappens={<NeptuneModel />}
      computed={<NeptuneComputed />}
      sweetSpot={<NeptuneTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <NeptunePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** Uranus overtaking the planet that explains its errors, over and over, for the overview. */
export function NeptunePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  return defaults.data?.neptune ? <PreviewPlay paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ paused = false }: PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [year, setYear] = useState(PREVIEW_FROM);
  useFrameLoop(running, (dt) => setYear((was) => (was >= EPOCH ? PREVIEW_FROM : was + dt * YEARS_A_SECOND)));
  return <SceneView planet={NEPTUNE} year={Math.min(year, EPOCH)} reveal={false} />;
}

/** What the reader is told: how much of the errors this planet leaves, beside what is left without one. */
function useStatus(planet: Planet, shown: Reading, without: number): string {
  const { p, n } = useWords();
  const [left, none] = [n(shown.rms, 1), n(without, 1)];
  if (planet.mass_earths === 0) return p("status.none", { none });
  if (shown.rms <= FOUND_ARCSEC) return p("status.found", { left, none });
  if (left === none) return p("status.same", { none });
  return p(shown.rms > without ? "status.worse" : "status.better", { left, none });
}

/** When Uranus overtakes the planet, whether any mass helps in this place, and, once found, where Neptune stood. */
function PlaceLine({ planet, shown, overtaken }: { planet: Planet; shown: Reading; overtaken: number }) {
  const { p, n } = useWords();
  if (planet.mass_earths === 0) return null;
  const beside = besideDeg(planet.direction_deg);
  const words = [p("overtaken", { year: String(Math.floor(overtaken)) })];
  if (shown.best_mass === 0) words.push(p("no_mass"));
  if (shown.rms <= FOUND_ARCSEC) {
    words.push(beside < THERE_DEG ? p("there") : p("beside", { deg: n(beside, 1) }));
  }
  return <p className="text-sm">{words.join(" ")}</p>;
}

/** The planet's direction, distance and mass, and the year. */
function NeptuneSliders({
  planet,
  onPlanet,
  year,
  onYear,
}: {
  planet: Planet;
  onPlanet: (change: Partial<Planet>) => void;
  year: number;
  onYear: (year: number) => void;
}) {
  const { p } = useWords();
  return (
    <>
      <SliderField
        label={p("direction")}
        unit="°"
        value={planet.direction_deg}
        min={DIRECTION_DEG[0]}
        max={DIRECTION_DEG[1]}
        step={0.5}
        digits={1}
        hint={p("direction_hint")}
        onChange={(v) => onPlanet({ direction_deg: clamp(v, DIRECTION_DEG) })}
      />
      <SliderField
        label={p("mass")}
        unit=""
        value={planet.mass_earths}
        min={MASS_EARTHS[0]}
        max={MASS_EARTHS[1]}
        step={0.5}
        digits={1}
        hint={p("mass_hint")}
        onChange={(v) => onPlanet({ mass_earths: clamp(v, MASS_EARTHS) })}
      />
      <SliderField
        label={p("distance")}
        unit="au"
        value={planet.distance_au}
        min={DISTANCE_AU[0]}
        max={DISTANCE_AU[1]}
        step={0.1}
        digits={2}
        hint={p("distance_hint")}
        onChange={(v) => onPlanet({ distance_au: clamp(v, DISTANCE_AU) })}
      />
      <SliderField
        label={p("since")}
        unit=""
        value={year - FIRST}
        min={0}
        max={EPOCH - FIRST}
        step={1}
        digits={0}
        onChange={(v) => onYear(FIRST + clamp(v, [0, EPOCH - FIRST]))}
      />
    </>
  );
}

function NeptuneTiles({ shown, way }: { shown: Reading; way: PlanetFigures }) {
  const { p } = useWords();
  const years = p("years");
  return (
    <Figures
      tiles={[
        { key: "rms", label: p("rms_tile"), value: shown.rms, digits: 1, unit: "″" },
        { key: "greatest", label: p("greatest_tile"), value: shown.greatest, digits: 1, unit: "″" },
        { key: "swing", label: p("swing_tile"), value: way.swing_arcsec, digits: 0, unit: "″" },
        { key: "pull", label: p("pull_tile"), value: way.pull_ppm, digits: 0, unit: "ppm" },
        { key: "lap", label: p("lap_tile"), value: way.lap_years, digits: 1, unit: years },
        { key: "meets", label: p("meets_tile"), value: way.meets_years, digits: 0, unit: years },
      ]}
    />
  );
}

/** Which planet, the mass that fits this place, and the search all round. */
function NeptuneChoices({
  planet,
  bode,
  bestMass,
  onPlanet,
}: {
  planet: Planet;
  bode: Planet;
  bestMass: number;
  onPlanet: (change: Partial<Planet>) => void;
}) {
  const { p } = useWords();
  let known: Known | "" = "";
  if (planet.mass_earths === 0) known = "none";
  else if (same(planet, NEPTUNE)) known = "neptune";
  else if (same(planet, bode)) known = "bode";
  const changes: Record<Known, Partial<Planet>> = { none: { mass_earths: 0 }, neptune: NEPTUNE, bode };
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("planet")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={known}
        onChange={(v: string) => {
          const chosen = KNOWN.find((key) => key === v);
          if (chosen) onPlanet(changes[chosen]);
        }}
        options={KNOWN.map((key) => ({ value: key, label: p(`planets.${key}`) }))}
      />
      <Button
        variant="secondary"
        size="sm"
        disabled={bestMass === 0}
        onClick={() => onPlanet({ mass_earths: bestMass })}
      >
        {p("fit")}
      </Button>
      <Button variant="secondary" size="sm" onClick={() => onPlanet(search(planet.distance_au))}>
        {p("search")}
      </Button>
    </div>
  );
}

/** The clock of the drawing: a run from the first of the errors to the day of the directions, which stops there. */
function useYears() {
  const { running: wanted, setRunning } = useRunning({});
  const [year, setYear] = useState(FIRST);
  const over = year >= EPOCH;
  const running = wanted && !over;
  useFrameLoop(running, (dt) => setYear((was) => Math.min(EPOCH, was + dt * YEARS_A_SECOND)));
  return { year, setYear, running, setRunning, over };
}

function NeptunePlay({ start }: { start: Planet }) {
  const { p } = useWords();
  const { year, setYear, running, setRunning, over } = useYears();
  const [planet, setPlanet] = useState<Planet>(start);
  const shown = useMemo(() => reading(planet), [planet]);
  const way = useMemo(() => figures(planet), [planet]);
  const without = useMemo(() => reading({ ...NEPTUNE, mass_earths: 0 }).rms, []);
  const bode = useMemo(() => search(BODE_AU), []);
  const status = useStatus(planet, shown, without);
  const found = planet.mass_earths > 0 && shown.rms <= FOUND_ARCSEC;

  const change = (part: Partial<Planet>) => setPlanet((was) => ({ ...was, ...part }));
  // A check case's "Set it up": its planet, on the day its direction is given for.
  useCheckSetting("neptune", (setting) => {
    setPlanet({
      direction_deg: settingNumber(setting, "direction_deg", planet.direction_deg),
      distance_au: settingNumber(setting, "distance_au", planet.distance_au),
      mass_earths: settingNumber(setting, "mass_earths", planet.mass_earths),
    });
    setRunning(false);
    setYear(EPOCH);
    return true;
  });

  const run = (next: boolean) => {
    if (next && over) setYear(FIRST);
    setRunning(next);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={year > FIRST && !over} onRunningChange={run} />
          <RestartButton onClick={() => setYear(FIRST)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <NeptuneChoices planet={planet} bode={bode} bestMass={shown.best_mass} onPlanet={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <SceneView planet={planet} year={year} reveal={found} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <ErrorChart theory={shown.theory} year={year} />
            <figcaption className="text-center text-caption text-muted">{p("errors_caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <LeftChart left={shown.left} />
            <figcaption className="text-center text-caption text-muted">{p("left_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <NeptuneSliders
            planet={planet}
            onPlanet={change}
            year={year}
            onYear={(next) => {
              setRunning(false);
              setYear(next);
            }}
          />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <PlaceLine planet={planet} shown={shown} overtaken={way.overtaken} />
          <NeptuneTiles shown={shown} way={way} />
        </div>
      </div>
    </WidgetCard>
  );
}
