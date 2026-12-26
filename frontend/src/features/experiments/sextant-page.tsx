import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SextantRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/sextant";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { SextantComputed, SextantModel, SextantTrick } from "./sextant-sections";
import { ChartView, FIELD_MIN, SextantView, angleText, usePlaceText } from "./sextant-views";
import {
  CLOCK_S,
  DECLINATION_DEG,
  EYE_M,
  LATITUDE_DEG,
  LONGITUDE_DEG,
  PRACTICE_MILES,
  figures,
  type Sight,
  type SightFigures,
} from "./simulate/sextant";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

type Ends = readonly [number, number];

/** The scale in tenths of a minute, as the drum is read: so many in a degree, and the last one the two sliders reach. */
const TENTHS = 600;
const LAST_TENTH = 120 * TENTHS - 1;
/** Nearer to the horizon than this, minutes of arc, the Sun touches it as well as the drum can be set. */
const TOUCH_MIN = 0.1;
/** How long the arm takes to bring the Sun down, seconds. */
const TURN_S = 3;
/** The preview: a round in seconds, and how much of it the arm turns. */
const PREVIEW = { round_s: 8, turning_s: 4.5 } as const;

const clamp = (v: number, [lo, hi]: Ends) => Math.min(hi, Math.max(lo, v));
const tenthsOf = (deg: number) => Math.round(deg * TENTHS);
const readingAt = (tenths: number) => clamp(Math.round(tenths), [0, LAST_TENTH]) / TENTHS;
/** A turn's course from 0 to 1, gently off and gently to rest. */
const eased = (share: number) => (1 - Math.cos(Math.PI * Math.min(1, share))) / 2;

/** The arm on its way from one reading to another, and for how long already. */
interface Turn {
  from: number;
  to: number;
  t: number;
}

/**
 * The Sun brought down to the sea (`experiments.sextant`): a sextant at noon and a clock give a ship its place, from the browser
 * port (`simulate/sextant.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function SextantPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.sextant as SextantRequest | undefined;
  const [chosen, setChosen] = useState<Sight | null>(null);
  const sight = chosen ?? start ?? null;
  return (
    <ExhibitFrame
      exhibit="sextant"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.sextant.at.ship")}</p>
          <p>{t("experiments.sextant.at.arm")}</p>
        </>
      }
      whatHappens={<SextantModel />}
      computed={<SextantComputed />}
      sweetSpot={<SextantTrick sight={sight} />}
    >
      {defaults.isPending || !sight ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SextantPlay sight={sight} onSight={setChosen} />
      )}
    </ExhibitFrame>
  );
}

/** The arm bringing the Sun down to the horizon, again and again, for the overview. */
export function SextantPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.sextant as SextantRequest | undefined;
  return start ? <SextantLoop start={start} paused={paused} /> : <PreviewPending />;
}

function SextantLoop({ start, paused = false }: { start: Sight } & Omit<PreviewMode, "preview">) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const share = eased((clock % PREVIEW.round_s) / PREVIEW.turning_s);
  const sight = { ...start, reading_deg: share * figures(start).drum_deg };
  return <SextantView sight={sight} shown={figures(sight)} />;
}

/** Where the Sun stands in the telescope and what a reading now would give, then what the clock adds. */
function useStatus(sight: Sight, shown: SightFigures, turning: boolean): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const place = usePlaceText();
  const n = (value: number, digits = 1) => formatNumber(Math.abs(value), digits, locale);
  const s = (key: string, values?: Record<string, string>) => t(`experiments.sextant.play.status.${key}`, values);
  if (turning) return s("turning");
  const image = shown.image_min;
  if (Math.abs(image) > FIELD_MIN) return s(image > 0 ? "far_above" : "far_below", { deg: n(image / 60) });
  const parts = [
    Math.abs(image) < TOUCH_MIN
      ? s("touch", {
          reading: angleText(sight.reading_deg, locale),
          latitude: place.latitude(shown.found_latitude_deg),
          longitude: place.longitude(shown.found_longitude_deg),
        })
      : s(image > 0 ? "above" : "below", {
          min: n(image),
          miles: n(shown.north_miles),
          side: s(shown.north_miles > 0 ? "north" : "south"),
        }),
  ];
  if (sight.clock_s !== 0)
    parts.push(s(sight.clock_s > 0 ? "fast" : "slow", { sec: n(sight.clock_s, 0), miles: n(shown.east_miles) }));
  if (shown.as_at_sea) parts.push(s("good", { miles: n(PRACTICE_MILES) }));
  return parts.join(" ");
}

/** The clock's hours as hours, minutes and seconds. */
function clockText(hours: number): string {
  const seconds = Math.round(hours * 3600) % 86400;
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map((part) => String(part).padStart(2, "0"))
    .join(":");
}

/** The sailor's sum, line by line, from the scale to the place. */
function Reckoning({ sight, shown }: { sight: Sight; shown: SightFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const place = usePlaceText();
  const r = (key: string) => t(`experiments.sextant.reckoning.${key}`);
  const read = Math.abs(shown.image_min) <= FIELD_MIN;
  const minutes = (value: number) => `${value < 0 ? "−" : "+"}\u00a0${formatNumber(Math.abs(value), 1, locale)}′`;
  const angle = (value: number) => `${value < 0 ? "−" : ""}${angleText(value, locale)}`;
  const rows: [string, string][] = [
    ["reading", angleText(sight.reading_deg, locale)],
    ["dip", minutes(-shown.dip_min)],
    ["refraction", minutes(-shown.refraction_min)],
    ["half_sun", minutes(shown.half_sun_min)],
    ["height", read ? angle(shown.observed_deg) : "–"],
    [
      sight.latitude_deg >= sight.declination_deg ? "zenith_north" : "zenith_south",
      read ? angle(shown.zenith_deg) : "–",
    ],
    ["declination", place.latitude(sight.declination_deg)],
    ["latitude", read ? place.latitude(shown.found_latitude_deg) : "–"],
    ["clock", clockText(shown.clock_h)],
    ["longitude", place.longitude(shown.found_longitude_deg)],
  ];
  return (
    <div>
      <p className="mb-1 text-sm font-medium">{r("title")}</p>
      <dl className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1 text-sm">
        {rows.map(([key, value]) => (
          <div key={key} className="contents">
            <dt className="text-muted">{r(key)}</dt>
            <dd className="text-right tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function SextantTiles({ shown }: { shown: SightFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.sextant.play.${key}`);
  const read = Math.abs(shown.image_min) <= FIELD_MIN;
  return (
    <Figures
      tiles={[
        { key: "arm", label: p("arm"), value: shown.arm_deg, digits: 2, unit: "°" },
        { key: "off", label: p("off"), value: read ? shown.off_miles : null, digits: 1, unit: "nmi" },
        { key: "off_km", label: p("off_km"), value: read ? shown.off_km : null, digits: 1, unit: "km" },
        { key: "raw", label: p("raw"), value: read ? shown.uncorrected_miles : null, digits: 1, unit: "nmi" },
      ]}
    />
  );
}

/** The arm and its drum. */
function ArmSliders({ sight, onReading }: { sight: Sight; onReading: (deg: number) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.sextant.play.${key}`);
  const tenths = clamp(tenthsOf(sight.reading_deg), [0, LAST_TENTH]);
  const whole = Math.floor(tenths / TENTHS);
  const rest = tenths % TENTHS;
  return (
    <>
      <SliderField
        label={p("degrees")}
        unit="°"
        value={whole}
        min={0}
        max={119}
        step={1}
        digits={0}
        hint={p("degrees_hint")}
        onChange={(v) => onReading(readingAt(TENTHS * Math.round(clamp(v, [0, 119])) + rest))}
      />
      <SliderField
        label={p("minutes")}
        unit="′"
        value={rest / 10}
        min={0}
        max={59.9}
        step={0.1}
        digits={1}
        hint={p("minutes_hint")}
        onChange={(v) => onReading(readingAt(TENTHS * whole + 10 * clamp(v, [0, 59.9])))}
      />
    </>
  );
}

/** Where the ship is, where the Sun stands overhead, the eye's height and the clock. */
function ShipSliders({ sight, onChange }: { sight: Sight; onChange: (next: Partial<Sight>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.sextant.play.${key}`);
  const sliders: [name: string, key: keyof Sight, ends: Ends, step: number, digits: number, unit: string][] = [
    ["latitude", "latitude_deg", LATITUDE_DEG, 0.1, 1, "°"],
    ["declination", "declination_deg", DECLINATION_DEG, 0.01, 2, "°"],
    ["longitude", "longitude_deg", LONGITUDE_DEG, 0.1, 1, "°"],
    ["clock", "clock_s", CLOCK_S, 1, 0, "s"],
    ["eye", "eye_m", EYE_M, 0.1, 1, "m"],
  ];
  return sliders.map(([name, key, ends, step, digits, unit]) => (
    <SliderField
      key={name}
      label={p(name)}
      unit={unit}
      value={sight[key]}
      min={ends[0]}
      max={ends[1]}
      step={step}
      digits={digits}
      hint={p(`${name}_hint`)}
      onChange={(v) => onChange({ [key]: clamp(v, ends) })}
    />
  ));
}

function SextantPlay({ sight, onSight }: { sight: Sight; onSight: (next: Sight) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.sextant.play.${key}`);
  const [turn, setTurn] = useState<Turn | null>(null);
  const shown = figures(sight);
  const status = useStatus(sight, shown, turn !== null);
  const touches = Math.abs(shown.image_min) < TOUCH_MIN;

  useFrameLoop(turn !== null, (dt) => {
    if (!turn) return;
    const next = { ...turn, t: turn.t + dt };
    const done = next.t >= TURN_S;
    setTurn(done ? null : next);
    onSight({
      ...sight,
      reading_deg: done ? turn.to : turn.from + (turn.to - turn.from) * eased(next.t / TURN_S),
    });
  });

  /** Any change by hand stops the arm where it is, as does stepping into a field: the next frame would write over it. */
  const change = (next: Partial<Sight>) => {
    setTurn(null);
    onSight({ ...sight, ...next });
  };
  /** Brings the Sun to the horizon, for a reader who asked for reduced motion at once. */
  const bringDown = () => {
    if (startsRunning()) setTurn({ from: sight.reading_deg, to: shown.drum_deg, t: 0 });
    else change({ reading_deg: shown.drum_deg });
  };

  // A check case's "Set it up": ship, Sun, eye, reading and clock.
  useCheckSetting("sextant", (setting) => {
    const n = (key: keyof Sight) => settingNumber(setting, key, sight[key]);
    change({
      latitude_deg: n("latitude_deg"),
      longitude_deg: n("longitude_deg"),
      declination_deg: n("declination_deg"),
      eye_m: n("eye_m"),
      reading_deg: n("reading_deg"),
      clock_s: n("clock_s"),
    });
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" disabled={touches || turn !== null} onClick={bringDown}>
            {p("bring")}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={tenthsOf(sight.reading_deg) + 10 > LAST_TENTH}
            onClick={() => change({ reading_deg: readingAt(tenthsOf(sight.reading_deg) + 10) })}
          >
            {p("minute")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <SextantView sight={sight} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2">
            <ChartView shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("chart_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column} onFocus={() => setTurn(null)}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <ArmSliders sight={sight} onReading={(reading_deg) => change({ reading_deg })} />
          <ShipSliders sight={sight} onChange={change} />
          <Reckoning sight={sight} shown={shown} />
          <SextantTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
