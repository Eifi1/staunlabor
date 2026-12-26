import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { PinholeRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/pinhole";
import { ExhibitFrame } from "./exhibit-frame";
import { PinholeComputed, PinholeModel, PinholeTrick } from "./pinhole-sections";
import { SpotView, WidthsChart, lengthText } from "./pinhole-views";
import { startsRunning, useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  COVERED,
  DISTANCE_M,
  HOLE_MM,
  SHAPES,
  figures,
  picture,
  type Picture,
  type PinholeFigures,
  type Setup,
} from "./simulate/pinhole";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

type Ends = readonly [number, number];

/** Where the button takes the screen and back, m, and how long the way takes, seconds. */
const FAR_M = 10;
const NEAR_M = 0.5;
const WAY_S = 5;
/** What the eclipse button covers of the Sun's width. */
const ECLIPSED = 0.6;
/** The preview: a round in seconds, the screen on its way for WAY_S of it. */
const PREVIEW_S = 8;

const clamp = (v: number, [lo, hi]: Ends) => Math.min(hi, Math.max(lo, v));
/** Between two distances, by factors and gently off and to rest. */
function between(from: number, to: number, share: number): number {
  const eased = (1 - Math.cos(Math.PI * Math.min(1, share))) / 2;
  return from * (to / from) ** eased;
}

/** The screen on its way from one distance to another, and for how long already. */
interface Way {
  from: number;
  to: number;
  t: number;
}

/**
 * The spot of light that is a Sun (`experiments.pinhole`): sunlight through a hole of any shape, near it and far from it, from the
 * browser port (`simulate/pinhole.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function PinholePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.pinhole as PinholeRequest | undefined;
  const [chosen, setChosen] = useState<Setup | null>(null);
  const setup = chosen ?? start ?? null;
  return (
    <ExhibitFrame
      exhibit="pinhole"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.pinhole.at.tree")}</p>
          <p>{t("experiments.pinhole.at.card")}</p>
        </>
      }
      whatHappens={<PinholeModel />}
      computed={<PinholeComputed />}
      sweetSpot={<PinholeTrick />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <PinholePlay setup={setup} onSetup={setChosen} />
      )}
    </ExhibitFrame>
  );
}

/** The triangle of light turning into the eclipsed Sun, again and again, for the overview. */
export function PinholePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.pinhole as PinholeRequest | undefined;
  return start ? <PinholeLoop start={start} paused={paused} /> : <PreviewPending />;
}

function PinholeLoop({ start, paused = false }: { start: Setup } & Omit<PreviewMode, "preview">) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const distance_m = between(NEAR_M, FAR_M, (clock % PREVIEW_S) / WAY_S);
  const setup = { ...start, distance_m, covered: ECLIPSED };
  return <SpotView setup={setup} shown={figures(setup)} spot={picture(setup)} />;
}

/** What the spot shows, in words that hold at every setting: the widths, and what they make of hole, Sun and Moon. */
function useStatus(setup: Setup, shown: PinholeFigures, moving: boolean): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.pinhole.play.status.${key}`, values);
  const widths = {
    hole: lengthText(setup.hole_mm, locale),
    sun: lengthText(shown.sun_mm, locale),
    spread: lengthText(shown.spread_mm, locale),
    blur: lengthText(shown.blur_mm, locale),
  };
  if (moving) return s("moving");
  if (shown.shows !== "sun" || setup.covered === 0) return s(shown.shows, widths);
  if (shown.finest_mm > shown.blur_mm) return s("eclipsed", widths);
  return s("faint", { ...widths, finest: lengthText(shown.finest_mm, locale) });
}

function PinholeTiles({ shown, spot }: { shown: PinholeFigures; spot: Picture }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.pinhole.play.${key}`);
  const fainter = 1 / spot.peak;
  return (
    <Figures
      tiles={[
        { key: "sun", label: p("sun"), value: shown.sun_mm, digits: 1, unit: "mm" },
        { key: "blur", label: p("blur"), value: shown.blur_mm, digits: 1, unit: "mm" },
        { key: "details", label: p("details"), value: shown.details, digits: 1 },
        { key: "spot", label: p("spot"), value: shown.spot_mm, digits: 1, unit: "mm" },
        { key: "even", label: p("even"), value: shown.even_m, digits: 2, unit: "m" },
        { key: "best", label: p("best_tile"), value: shown.best_mm, digits: 2, unit: "mm" },
        { key: "fainter", label: p("fainter"), value: fainter, digits: fainter < 10 ? 1 : 0 },
        { key: "shining", label: p("shining"), value: 100 * shown.shining, digits: 0, unit: "%" },
      ]}
    />
  );
}

function PinholeSliders({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.pinhole.play.${key}`);
  return (
    <>
      <SliderField
        label={p("distance")}
        unit="m"
        value={setup.distance_m}
        min={DISTANCE_M[0]}
        max={DISTANCE_M[1]}
        step={0.1}
        digits={2}
        log
        hint={p("distance_hint")}
        onChange={(v) => onChange({ distance_m: clamp(v, DISTANCE_M) })}
      />
      <SliderField
        label={p("hole")}
        unit="mm"
        value={setup.hole_mm}
        min={HOLE_MM[0]}
        max={HOLE_MM[1]}
        step={0.1}
        digits={2}
        log
        hint={p("hole_hint")}
        onChange={(v) => onChange({ hole_mm: clamp(v, HOLE_MM) })}
      />
      <SliderField
        label={p("covered")}
        unit="%"
        value={100 * setup.covered}
        min={100 * COVERED[0]}
        max={100 * COVERED[1]}
        step={1}
        digits={0}
        hint={p("covered_hint")}
        onChange={(v) => onChange({ covered: clamp(Math.round(v) / 100, COVERED) })}
      />
    </>
  );
}

function PinholePlay({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.pinhole.play.${key}`, values);
  const [way, setWay] = useState<Way | null>(null);
  const shown = figures(setup);
  const spot = useMemo(() => picture(setup), [setup]);
  const status = useStatus(setup, shown, way !== null);
  const isFar = setup.distance_m >= FAR_M;
  const best = clamp(Math.round(100 * shown.best_mm) / 100, HOLE_MM);

  useFrameLoop(way !== null, (dt) => {
    if (!way) return;
    const next = { ...way, t: way.t + dt };
    const done = next.t >= WAY_S;
    setWay(done ? null : next);
    onSetup({ ...setup, distance_m: done ? way.to : between(way.from, way.to, next.t / WAY_S) });
  });

  /** Any change by hand stops the screen where it is, as does stepping into a field: the next frame would write over it. */
  const change = (next: Partial<Setup>) => {
    setWay(null);
    onSetup({ ...setup, ...next });
  };
  /** Takes the screen away from the hole or back to it, for a reader who asked for reduced motion at once. */
  const move = () => {
    const to = isFar ? NEAR_M : FAR_M;
    if (startsRunning()) setWay({ from: setup.distance_m, to, t: 0 });
    else change({ distance_m: to });
  };

  // A check case's "Set it up": hole, distance and Moon.
  useCheckSetting("pinhole", (setting) => {
    change({
      shape: SHAPES.find((shape) => shape === setting.shape) ?? setup.shape,
      hole_mm: settingNumber(setting, "hole_mm", setup.hole_mm),
      distance_m: settingNumber(setting, "distance_m", setup.distance_m),
      covered: settingNumber(setting, "covered", setup.covered),
    });
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" disabled={way !== null} onClick={move}>
            {isFar ? p("nearer") : p("further")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => change({ covered: setup.covered > 0 ? 0 : ECLIPSED })}>
            {setup.covered > 0 ? p("moon_off") : p("moon_on")}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={way !== null || setup.hole_mm === best}
            onClick={() => change({ hole_mm: best })}
          >
            {p("best")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("shape")}
            labelPlacement="above"
            size="sm"
            value={setup.shape}
            onChange={(shape: Setup["shape"]) => change({ shape })}
            options={SHAPES.map((shape) => ({ value: shape, label: p(shape) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <SpotView setup={setup} shown={shown} spot={spot} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-2">
            <WidthsChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {p("chart_caption", { even: `${formatNumber(shown.even_m, 2, locale)}\u00a0m` })}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column} onFocus={() => setWay(null)}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <PinholeSliders setup={setup} onChange={change} />
          <PinholeTiles shown={shown} spot={spot} />
        </div>
      </div>
    </WidgetCard>
  );
}
