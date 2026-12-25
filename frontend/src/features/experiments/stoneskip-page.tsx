import { useDeferredValue, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { StoneskipRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/stoneskip";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  FLATTEST_DEG,
  LARGEST_M,
  LEAST_TILT_DEG,
  MOST_SPIN_HZ,
  MOST_TILT_DEG,
  SEARCH_M_S,
  SLOWEST_M_S,
  SMALLEST_M,
  STEEPEST_DEG,
  THICKEST_M,
  THINNEST_M,
  figures,
  follow,
  type StoneskipFigures,
  type Throw,
} from "./simulate/stoneskip";
import { SIDE } from "./stage";
import { filmOf } from "./stoneskip-film";
import { StoneskipComputed, StoneskipModel, StoneskipTrick } from "./stoneskip-sections";
import { ThrowView, TiltChart } from "./stoneskip-views";
import { useExperimentsDefaults } from "./use-experiments";

/** The fastest throw the slider offers, m/s. */
const FASTEST_M_S = 25;
/** The preview begins with most of the throw behind it, and rests at its end, s. */
const PREVIEW_FROM = 0.8;
const PREVIEW_REST_S = 1.5;

/** The buttons' throws: the page's, changed in one thing. */
const THROWS = [
  ["flat", {}],
  ["steep", { down_deg: 60 }],
  ["slow", { speed_m_s: 3 }],
  ["lazy", { spin_hz: 5 }],
] as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * The stone that skips over water (`experiments.stoneskip`): a flat stone thrown low over a pond, touch by touch until
 * it sinks or topples, from the browser port (`simulate/stoneskip.ts`, held to the engine by `simulate.test.ts`). No
 * route: the start comes with the defaults.
 */
export function StoneskipPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.stoneskip as StoneskipRequest | undefined) ?? null;
  const [chosen, setThrown] = useState<Throw | null>(null);
  const thrown = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="stoneskip"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.stoneskip.at.pond")}</p>
          <p>{t("experiments.stoneskip.at.page")}</p>
        </>
      }
      whatHappens={<StoneskipModel />}
      computed={<StoneskipComputed />}
      sweetSpot={<StoneskipTrick thrown={start} />}
    >
      {defaults.isPending || !thrown || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <StoneskipPlay start={start} thrown={thrown} onThrown={setThrown} />
      )}
    </ExhibitFrame>
  );
}

/** The page's throw, again and again, for the overview. */
export function StoneskipPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.stoneskip as StoneskipRequest | undefined;
  return start ? <StoneskipPlay start={start} thrown={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told once the throw is over: how often it skipped, how far, and what ended it. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  thrown: Throw,
  shown: StoneskipFigures,
  locale: string,
) {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const s = (key: string, values?: Record<string, string>) => t(`experiments.stoneskip.play.status.${key}`, values);
  const values = { n: n(shown.skips, 0), way: n(shown.way_m, 1), last: n(shown.last_m_s, 1) };
  const amount = shown.skips === 0 ? "none" : shown.skips === 1 ? "one" : "many";
  const parts = [s(`${shown.ending}_${amount}`, values)];
  if (shown.ending === "sinks" && shown.skips === 0) {
    if (shown.least_m_s === null) parts.push(s("never", { most: n(SEARCH_M_S, 0) }));
    else if (thrown.speed_m_s < shown.least_m_s) parts.push(s("too_slow", { least: n(shown.least_m_s, 1) }));
  }
  return parts.join(" ");
}

/** The throw's sliders, what is seen and the figures, in the column beside the views. */
function StoneskipControls({
  thrown,
  onThrown,
  shown,
  status,
}: {
  thrown: Throw;
  onThrown: (next: Throw) => void;
  shown: StoneskipFigures;
  status: string;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.stoneskip.play.${key}`);
  const sliders = [
    { key: "speed", of: "speed_m_s", unit: "m/s", per: 1, lo: SLOWEST_M_S, hi: FASTEST_M_S, step: 0.5, digits: 1 },
    { key: "down", of: "down_deg", unit: "°", per: 1, lo: FLATTEST_DEG, hi: STEEPEST_DEG, step: 1, digits: 0 },
    { key: "tilt", of: "tilt_deg", unit: "°", per: 1, lo: LEAST_TILT_DEG, hi: MOST_TILT_DEG, step: 1, digits: 0 },
    { key: "spin", of: "spin_hz", unit: p("per_second"), per: 1, lo: 0, hi: MOST_SPIN_HZ, step: 0.5, digits: 1 },
    { key: "across", of: "diameter_m", unit: "cm", per: 100, lo: SMALLEST_M, hi: LARGEST_M, step: 0.5, digits: 1 },
    { key: "thick", of: "thickness_m", unit: "mm", per: 1000, lo: THINNEST_M, hi: THICKEST_M, step: 0.25, digits: 2 },
  ] as const;
  return (
    <>
      {sliders.map(({ key, of, unit, per, lo, hi, step, digits }) => (
        <SliderField
          key={key}
          label={p(key)}
          unit={unit}
          value={thrown[of] * per}
          min={lo * per}
          max={hi * per}
          step={step}
          digits={digits}
          hint={p(`${key}_hint`)}
          onChange={(v) => onThrown({ ...thrown, [of]: clamp(v / per, lo, hi) })}
        />
      ))}
      <p className="text-sm font-medium text-primary" role="status">
        {status}
      </p>
      <Figures
        tiles={[
          { key: "skips", label: p("skips"), value: shown.skips, digits: 0 },
          { key: "way", label: p("way"), value: shown.way_m, digits: 1, unit: "m" },
          { key: "hop", label: p("hop"), value: shown.first_hop_m, digits: 2, unit: "m" },
          {
            key: "touch",
            label: p("touch"),
            value: shown.first_touch_s === null ? null : shown.first_touch_s * 1000,
            digits: 0,
            unit: "ms",
          },
          { key: "load", label: p("load"), value: shown.load, digits: 0, unit: p("weights") },
          { key: "lost", label: p("lost"), value: shown.lost_m_s, digits: 1, unit: "m/s" },
          { key: "last", label: p("last"), value: shown.last_m_s, digits: 1, unit: "m/s" },
          { key: "least", label: p("least"), value: shown.least_m_s, digits: 1, unit: "m/s" },
          { key: "carry", label: p("carry"), value: shown.carry_m_s, digits: 1, unit: "m/s" },
          // Whole touches only, as the engine counts them: 2.5 hold two.
          { key: "held", label: p("held"), value: Math.floor(shown.held_touches), digits: 0 },
          { key: "mass", label: p("mass"), value: shown.mass_kg * 1000, digits: 0, unit: "g" },
        ]}
      />
    </>
  );
}

function StoneskipPlay({
  start,
  thrown,
  onThrown,
  preview = false,
  paused = false,
}: { start: Throw; thrown: Throw; onThrown?: (next: Throw) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const { flight, film, shown } = useMemo(() => {
    const flown = follow(thrown);
    return { flight: flown, film: filmOf(flown), shown: figures(thrown, flown) };
  }, [thrown]);
  // The chart counts the skips at 35 tilts: a slider's hand does not wait for it.
  const charted = useDeferredValue(thrown);
  // For a reader who asked for reduced motion the throw is over at once; its Run button plays it.
  const [clock, setClock] = useState(() =>
    preview ? PREVIEW_FROM * film.length : startsRunning() ? 0 : Number.POSITIVE_INFINITY,
  );
  const over = clock >= film.length;
  useFrameLoop(running && (preview || !over), (dt) =>
    setClock(preview && clock > film.length + PREVIEW_REST_S ? 0 : clock + dt),
  );

  /** A new throw, played from the start. */
  const change = (next: Throw) => {
    onThrown?.(next);
    const plays = startsRunning();
    setClock(plays ? 0 : Number.POSITIVE_INFINITY);
    setRunning(plays);
  };

  // A check case's "Set it up": its throw.
  useCheckSetting("stoneskip", (setting) => {
    if (preview || !onThrown) return false;
    const n = (key: keyof Throw) => settingNumber(setting, key, thrown[key]);
    change({
      speed_m_s: n("speed_m_s"),
      down_deg: n("down_deg"),
      tilt_deg: n("tilt_deg"),
      diameter_m: n("diameter_m"),
      thickness_m: n("thickness_m"),
      spin_hz: n("spin_hz"),
    });
    return true;
  });

  const scene = <ThrowView thrown={thrown} flight={flight} film={film} clock={clock} />;
  if (preview || !onThrown) return scene;

  const p = (key: string) => t(`experiments.stoneskip.play.${key}`);
  const status = over ? statusOf(t, thrown, shown, locale) : p("status.flying");
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running && !over}
            onRunningChange={(on) => {
              if (on && over) setClock(0);
              setRunning(on);
            }}
            started={clock > 0 && !over}
          />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`}>
          {THROWS.map(([key, changed]) => (
            <Button key={key} variant="secondary" size="sm" onClick={() => change({ ...start, ...changed })}>
              {p(key)}
            </Button>
          ))}
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <TiltChart thrown={charted} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.stoneskip.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StoneskipControls thrown={thrown} onThrown={change} shown={shown} status={status} />
        </div>
      </div>
    </WidgetCard>
  );
}
