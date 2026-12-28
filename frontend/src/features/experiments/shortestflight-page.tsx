import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Select, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ShortestflightRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/shortestflight";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { ShortestflightComputed, ShortestflightModel, ShortestflightTrick } from "./shortestflight-sections";
import { FlightView, townAt, useTownNames } from "./shortestflight-views";
import { figures, FINGER_DEG, PLACES, type Flight, type FlightFigures, type Town } from "./simulate/shortestflight";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const TOWNS = Object.keys(PLACES) as Town[];
/** How long the string takes to its new place, s. */
const PULL_S = 1.4;
/** The preview's round: on the map's line, pulled tight, a rest, and back, s. */
const PREVIEW = { from: 0.6, pull: 1.8, back: 5, round: 7.4 } as const;
/** Less than this over the shortest way, km, and the string counts as tight. */
const TIGHT_KM = 0.5;

/** The finger on its way from one latitude to another, and for how long already, s. */
interface Pull {
  from: number;
  to: number;
  t: number;
}

/** A latitude the slider can show: within its ends, to a tenth of a degree. */
const tenth = (deg: number) => Math.round(Math.max(-FINGER_DEG, Math.min(FINGER_DEG, deg)) * 10) / 10;

/** A share of the way from one latitude to another, slow at both ends. */
const between = (from: number, to: number, share: number) =>
  from + ((1 - Math.cos(Math.PI * Math.max(0, Math.min(1, share)))) / 2) * (to - from);

/** The way between two places, the finger where the map's straight line crosses its meridian. */
function flightOf([start_lat, start_lon]: readonly [number, number], [goal_lat, goal_lon]: readonly [number, number]) {
  const flight = { start_lat, start_lon, goal_lat, goal_lon, finger_deg: 0 };
  return { ...flight, finger_deg: tenth(figures(flight).line_deg) };
}

/** The flight a check case asks for, over the reader's. */
function flightFrom(current: Flight, setting: CheckSetting): Flight {
  const n = (key: keyof Flight) => settingNumber(setting, key, current[key]);
  return {
    start_lat: n("start_lat"),
    start_lon: n("start_lon"),
    goal_lat: n("goal_lat"),
    goal_lon: n("goal_lon"),
    finger_deg: n("finger_deg"),
  };
}

/**
 * To Tokyo by way of Greenland? (`experiments.shortestflight`): a string between two towns, held by a finger, on Mercator's map and on
 * the globe, from the browser port (`simulate/shortestflight.ts`, held to the engine by `simulate.test.ts`). No route: the start
 * comes with the defaults.
 */
export function ShortestflightPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.shortestflight as ShortestflightRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="shortestflight"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.shortestflight.at.globe")}</p>
          <p>{t("experiments.shortestflight.at.you")}</p>
        </>
      }
      whatHappens={<ShortestflightModel />}
      computed={<ShortestflightComputed />}
      sweetSpot={<ShortestflightTrick flight={start} />}
    >
      {start ? (
        <ShortestflightPlay start={start} />
      ) : (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      )}
    </ExhibitFrame>
  );
}

/** The string pulled tight and let go again, for the overview. */
export function ShortestflightPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.shortestflight as ShortestflightRequest | undefined;
  return start ? <ShortestflightRound start={start} paused={paused} /> : <PreviewPending />;
}

function ShortestflightRound({ start, paused = false }: { start: Flight; paused?: boolean }) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((now) => (now + dt) % PREVIEW.round));
  const { best_deg } = useMemo(() => figures(start), [start]);
  const { from, pull, back } = PREVIEW;
  const share = clock < back ? (clock - from) / pull : 1 - (clock - back) / pull;
  return <FlightView flight={{ ...start, finger_deg: between(start.finger_deg, best_deg, share) }} />;
}

/** What the string and the map's straight line come to, in words. */
function useStatus(flight: Flight, shown: FlightFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const [start, goal] = useTownNames(flight);
  const s = (key: string, values: Record<string, string>) => t(`experiments.shortestflight.play.status.${key}`, values);
  const n = (v: number) => formatNumber(v, 0, locale);
  const more = shown.string_km - shown.great_km;
  const extra = shown.line_km - shown.great_km;
  return [
    more < TIGHT_KM
      ? s("tight", { start, goal, km: n(shown.great_km) })
      : s("slack", { start, goal, km: n(shown.string_km), more: n(more) }),
    extra < TIGHT_KM ? s("line_same", {}) : s("line", { extra: n(extra) }),
  ].join(" ");
}

/** The two towns, above the view. */
function TownChoices({ flight, onFlight }: { flight: Flight; onFlight: (next: Flight) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.shortestflight.${key}`);
  const start = [flight.start_lat, flight.start_lon] as const;
  const goal = [flight.goal_lat, flight.goal_lon] as const;
  const [from, to] = [townAt(...start), townAt(...goal)];
  /** The other end's town chosen here: the two change places. */
  const choose = (end: "start" | "goal", name: string) => {
    const town = TOWNS.find((n) => n === name);
    if (!town) return;
    if (end === "start") onFlight(flightOf(PLACES[town], town === to ? start : goal));
    else onFlight(flightOf(town === from ? goal : start, PLACES[town]));
  };
  const options = (own: string | null) => (
    <>
      {own && <option value={own}>{p(`towns.${own}`)}</option>}
      {TOWNS.map((name) => (
        <option key={name} value={name}>
          {p(`towns.${name}`)}
        </option>
      ))}
    </>
  );
  return (
    <div className="grid grid-cols-2 gap-3">
      <Select label={p("play.start")} value={from ?? "a"} onChange={(e) => choose("start", e.target.value)}>
        {options(from ? null : "a")}
      </Select>
      <Select label={p("play.goal")} value={to ?? "b"} onChange={(e) => choose("goal", e.target.value)}>
        {options(to ? null : "b")}
      </Select>
    </div>
  );
}

/** What is seen, the finger and the figures, in the column beside the view. */
function FlightControls({
  flight,
  shown,
  onHold,
  onFinger,
}: {
  flight: Flight;
  shown: FlightFigures;
  onHold: () => void;
  onFinger: (latDeg: number) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.shortestflight.play.${key}`);
  const status = useStatus(flight, shown);
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {status}
      </p>
      {/* The finger slides by itself after a button: it stops once the reader is in the field, or it would type over him. */}
      <div onFocusCapture={onHold}>
        <SliderField
          label={p("finger")}
          unit="°"
          value={flight.finger_deg}
          min={-FINGER_DEG}
          max={FINGER_DEG}
          step={0.1}
          digits={1}
          marks={[0]}
          hint={p("finger_hint")}
          onChange={onFinger}
        />
      </div>
      <Figures
        tiles={[
          { key: "string", label: p("string"), value: shown.string_km, digits: 0, unit: "km" },
          { key: "great", label: p("great"), value: shown.great_km, digits: 0, unit: "km" },
          { key: "line", label: p("line"), value: shown.line_km, digits: 0, unit: "km" },
          { key: "furthest", label: p("furthest"), value: shown.furthest_deg, digits: 1, unit: "°" },
          { key: "leave", label: p("leave"), value: shown.start_course_deg, digits: 0, unit: "°" },
          { key: "arrive", label: p("arrive"), value: shown.goal_course_deg, digits: 0, unit: "°" },
          { key: "course", label: p("course"), value: shown.line_course_deg, digits: 0, unit: "°" },
        ]}
      />
    </>
  );
}

function ShortestflightPlay({ start }: { start: Flight }) {
  const { t } = useTranslation();
  const [flight, setFlight] = useState<Flight>(start);
  const [pull, setPull] = useState<Pull | null>(null);
  const shown = useMemo(() => figures(flight), [flight]);

  useFrameLoop(pull !== null, (dt) => {
    if (!pull) return;
    const gone = pull.t + dt;
    const done = gone >= PULL_S;
    setFlight((now) => ({ ...now, finger_deg: done ? pull.to : between(pull.from, pull.to, gone / PULL_S) }));
    setPull(done ? null : { ...pull, t: gone });
  });

  /** Anything the reader sets: a finger on its way stays where the hand or the choice has it. */
  const change = (next: Flight) => {
    setPull(null);
    setFlight(next);
  };
  const lay = (latDeg: number) => change({ ...flight, finger_deg: tenth(latDeg) });
  /** Slides the finger, or for a reader who asked for reduced motion lays it there at once. */
  const slideTo = (latDeg: number) => {
    const to = tenth(latDeg);
    if (startsRunning()) setPull({ from: flight.finger_deg, to, t: 0 });
    else lay(to);
  };

  // A check case's "Set it up": its two places and the finger.
  useCheckSetting("shortestflight", (setting) => {
    change(flightFrom(flight, setting));
    return true;
  });

  const p = (key: string) => t(`experiments.shortestflight.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button
            size="sm"
            disabled={flight.finger_deg === tenth(shown.best_deg)}
            onClick={() => slideTo(shown.best_deg)}
          >
            {p("tighten")}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={flight.finger_deg === tenth(shown.line_deg)}
            onClick={() => slideTo(shown.line_deg)}
          >
            {p("to_line")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <TownChoices flight={flight} onFlight={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <FlightView flight={flight} onFinger={lay} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <FlightControls flight={flight} shown={shown} onHold={() => setPull(null)} onFinger={lay} />
        </div>
      </div>
    </WidgetCard>
  );
}
